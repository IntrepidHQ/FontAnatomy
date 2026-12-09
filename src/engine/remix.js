/* Vector remix layer: load a Google/OFL base, instantiate axes, transform
   outlines, optionally offset weight, and compile a renamed Craydl OTF. */
import * as fontkit from 'fontkit'
import ClipperLib from 'clipper-lib'
import { BASE_BY_ID, getBaseById, getCustomBaseBuffer, restoreCustomBases } from './base-fonts.js'
import { injectKernTable } from './kern.js'
import { applyFontEffects } from './font-effects.js'

const CACHE = new Map()

export const REMIX_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.'

export async function loadBaseFont(baseId) {
  if (CACHE.has(baseId)) return CACHE.get(baseId)
  const base = getBaseById(baseId)
  if (!base) throw new Error(`Unknown base font: ${baseId}`)
  const promise = (async () => {
    // A user-uploaded base has no URL to fetch: compile from its stored bytes.
    if (base.custom) {
      let buffer = getCustomBaseBuffer(baseId)
      if (!buffer) {
        await restoreCustomBases()
        buffer = getCustomBaseBuffer(baseId)
      }
      if (!buffer) throw new Error(`Could not load ${base.name} — the uploaded font is no longer stored in this browser.`)
      return { base, font: fontkit.create(new Uint8Array(buffer)) }
    }
    const response = await fetch(base.file)
    if (!response.ok) throw new Error(`Could not load ${base.name}`)
    const buffer = await response.arrayBuffer()
    return { base, font: fontkit.create(new Uint8Array(buffer)) }
  })()
  CACHE.set(baseId, promise)
  return promise
}

// Raw bytes for one base, for the compile worker. House bases are fetched
// (browser-cached); uploaded bases come from the registry. The returned
// buffer is a fresh copy for custom bases, so transferring it to the worker
// never detaches the registry's own bytes.
export async function loadBaseBytes(baseId) {
  const base = getBaseById(baseId)
  if (!base) throw new Error(`Unknown base font: ${baseId}`)
  if (base.custom) {
    let buffer = getCustomBaseBuffer(baseId)
    if (!buffer) {
      await restoreCustomBases()
      buffer = getCustomBaseBuffer(baseId)
    }
    if (!buffer) throw new Error(`Could not load ${base.name} — the uploaded font is no longer stored in this browser.`)
    return buffer.slice(0)
  }
  const response = await fetch(base.file)
  if (!response.ok) throw new Error(`Could not load ${base.name}`)
  return response.arrayBuffer()
}

export function baseFontFromBuffer(baseId, buffer) {
  const base = getBaseById(baseId)
  if (!base) throw new Error(`Unknown base font: ${baseId}`)
  return { base, font: fontkit.create(new Uint8Array(buffer)) }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function pseudo(seed, index) {
  const x = Math.sin((seed + 1) * 12.9898 + index * 78.233) * 43758.5453
  return x - Math.floor(x)
}

function flatten(commands, steps = 10) {
  const contours = []
  let current = null
  let x = 0
  let y = 0
  let sx = 0
  let sy = 0
  const push = (px, py) => current?.push([px, py])
  for (const command of commands) {
    const a = command.args
    if (command.command === 'moveTo') {
      if (current && current.length) contours.push(current)
      current = [[a[0], a[1]]]
      x = a[0]; y = a[1]; sx = x; sy = y
    } else if (command.command === 'lineTo') {
      push(a[0], a[1]); x = a[0]; y = a[1]
    } else if (command.command === 'quadraticCurveTo') {
      const [x1, y1, x2, y2] = a
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps
        const mt = 1 - t
        push(mt * mt * x + 2 * mt * t * x1 + t * t * x2, mt * mt * y + 2 * mt * t * y1 + t * t * y2)
      }
      x = x2; y = y2
    } else if (command.command === 'bezierCurveTo') {
      const [x1, y1, x2, y2, x3, y3] = a
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps
        const mt = 1 - t
        push(
          mt * mt * mt * x + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
          mt * mt * mt * y + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3,
        )
      }
      x = x3; y = y3
    } else if (command.command === 'closePath') {
      if (current) contours.push(current)
      current = null; x = sx; y = sy
    }
  }
  if (current && current.length) contours.push(current)
  return contours
}

function tension(commands, amount) {
  if (!amount) return commands
  return commands.map((command) => {
    if (command.command !== 'quadraticCurveTo' && command.command !== 'bezierCurveTo') return command
    const a = [...command.args]
    const start = a.length === 6 ? [a[4], a[5]] : [a[2], a[3]]
    // The previous endpoint is not directly available here; a light control
    // point pull toward the average control is still a continuous curve change.
    if (command.command === 'bezierCurveTo') {
      const mx = (a[0] + a[2]) / 2
      const my = (a[1] + a[3]) / 2
      a[0] += (mx - a[0]) * amount
      a[1] += (my - a[1]) * amount
      a[2] += (mx - a[2]) * amount
      a[3] += (my - a[3]) * amount
    } else {
      const mx = (a[0] + a[2]) / 2
      const my = (a[1] + a[3]) / 2
      a[0] += (mx - a[0]) * amount
      a[1] += (my - a[1]) * amount
    }
    return { ...command, args: a }
  })
}

function offsetContours(contours, delta, roundness) {
  if (Math.abs(delta) < 0.5) return contours
  const S = 100
  const paths = contours.map((contour) => contour.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) })))
  const co = new ClipperLib.ClipperOffset(3, 0.25)
  for (const path of paths) {
    co.AddPath(path, roundness > 0.2 ? ClipperLib.JoinType.jtRound : ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon)
  }
  const solution = new ClipperLib.Paths()
  co.Execute(solution, delta * S)
  return solution.map((path) => path.map((point) => [point.X / S, point.Y / S]))
}

function axisSettings(font, params) {
  const axes = font.variationAxes || {}
  const out = {}
  if (axes.wght) out.wght = clamp(params.weight ?? axes.wght.default, axes.wght.min, axes.wght.max)
  if (axes.wdth) out.wdth = clamp(params.widthAxis ?? axes.wdth.default, axes.wdth.min, axes.wdth.max)
  if (axes.opsz) out.opsz = clamp(params.optical ?? axes.opsz.default, axes.opsz.min, axes.opsz.max)
  if (axes.slnt) out.slnt = clamp(params.slantAxis ?? axes.slnt.default, axes.slnt.min, axes.slnt.max)
  return out
}

function addSerifs(contours, amount, length, thickness) {
  if (!amount || !contours.length) return contours
  const S = 100
  const paths = contours.map((contour) => contour.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) })))
  const bars = []
  const addBar = (x, y) => {
    const w = 22 + amount * 1.6 + length * 0.9
    const h = 5 + thickness * 0.22 + amount * 0.15
    bars.push([
      { X: Math.round((x - w / 2) * S), Y: Math.round((y - h / 2) * S) },
      { X: Math.round((x + w / 2) * S), Y: Math.round((y - h / 2) * S) },
      { X: Math.round((x + w / 2) * S), Y: Math.round((y + h / 2) * S) },
      { X: Math.round((x - w / 2) * S), Y: Math.round((y + h / 2) * S) },
    ])
  }
  for (const contour of contours) {
    if (!contour.length) continue
    const xs = contour.map(([x]) => x)
    const ys = contour.map(([, y]) => y)
    const low = Math.min(...ys)
    const high = Math.max(...ys)
    const bottom = contour.filter(([, y]) => y < low + 26)
    const top = contour.filter(([, y]) => y > high - 26)
    if (bottom.length) {
      addBar(Math.min(...bottom.map(([x]) => x)), 0)
      addBar(Math.max(...bottom.map(([x]) => x)), 0)
    }
    if (top.length) {
      addBar(Math.min(...top.map(([x]) => x)), high)
      addBar(Math.max(...top.map(([x]) => x)), high)
    }
  }
  if (!bars.length) return contours
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(paths, ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(bars, ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return solution.map((path) => path.map((point) => [point.X / S, point.Y / S]))
}

export function remixGlyphs(baseId, font, params = {}) {
  const axes = axisSettings(font, params)
  const instance = Object.keys(axes).length ? font.getVariation(axes) : font
  const scale = 1000 / instance.unitsPerEm
  const width = (params.width ?? 100) / 100
  const xHeight = (params.xHeight ?? 100) / 100
  const capHeight = (params.capHeight ?? 100) / 100
  const slant = Math.tan(((params.slant ?? 0) * Math.PI) / 180)
  const tracking = (params.tracking ?? 0) * 1000
  const sidebearing = (params.sidebearing ?? 0) * 1000
  const baseline = params.baseline ?? 0
  const serifLength = (params.serifLength ?? 0) / 100
  const serifThickness = (params.serifThickness ?? 0) / 100
  const contrast = (params.contrast ?? 0) / 100
  const jitter = (params.jitter ?? 0) / 100
  const seed = Number(params.seed) || 0
  const curve = (params.curve ?? 0) / 100
  const roundness = (params.roundness ?? 0) / 100
  const serifs = (params.serifs ?? 0) / 100
  const staticWeightDelta = axes.wght ? 0 : ((params.weight ?? 400) - 400) * 0.12
  const weightDelta = (params.thickness ?? 0) * 0.25 + staticWeightDelta
  const offsetDelta = weightDelta + (roundness > 0 ? 1 + roundness * 14 : 0)
  const glyphs = []
  const stats = []
  const charset = Array.isArray(params.chars) && params.chars.length ? params.chars : Array.from(REMIX_CHARS)

  for (const char of charset) {
    const codePoint = char.codePointAt(0)
    const glyph = instance.glyphForCodePoint(codePoint)
    if (!glyph) continue
    let commands = glyph.path.commands
    if (curve) commands = tension(commands, curve * 1.5)
    let contours = flatten(commands, 9)
    const isLower = /[a-z]/.test(char)
    const isUpper = /[A-Z]/.test(char)
    const yScale = isLower ? xHeight : isUpper ? capHeight : 1
    const cx = (glyph.bbox.maxX * scale * width) / 2
    const top = glyph.bbox.maxY * scale * yScale
    let out = contours.map((contour) => contour.map(([x, y], index) => {
      let nx = x * scale * width
      let ny = y * scale * yScale
      if (serifLength) {
        const near = ny < 34 || (top > 0 && ny > top - 34)
        if (near) nx = cx + (nx - cx) * (1 + serifLength * 0.22)
      }
      if (serifThickness) {
        if (ny < 30) ny -= serifThickness * 24
        if (top > 0 && ny > top - 30) ny += serifThickness * 24
      }
      if (contrast) {
        const mid = top / 2
        const factor = 1 + contrast * 0.04 * (1 - Math.abs(ny - mid) / Math.max(1, top / 2))
        nx = cx + (nx - cx) * factor
      }
      if (slant) nx += ny * slant
      nx += sidebearing
      ny += baseline
      if (jitter) {
        nx += (pseudo(seed + codePoint, index) - 0.5) * jitter * 52
        ny += (pseudo(seed + codePoint + 99, index) - 0.5) * jitter * 52
      }
      return [nx, ny]
    }))
    if (curve) out = out.map((contour) => contour.map(([x, y], index) => {
      const prev = contour[(index - 1 + contour.length) % contour.length]
      const next = contour[(index + 1) % contour.length]
      return [x + ((prev[0] + next[0]) / 2 - x) * curve * 0.18, y + ((prev[1] + next[1]) / 2 - y) * curve * 0.18]
    }))
    if (offsetDelta) out = offsetContours(out, offsetDelta, roundness)
    const nativeSerif = getBaseById(baseId)?.kind === 'serif'
    if (serifs && !nativeSerif) out = addSerifs(out, serifs, serifLength, serifThickness)
    const override = params.glyphEdits?.[char]
    if (override?.contours?.length) out = override.contours.map((contour) => contour.map(([x, y]) => [x, y]))
    let handles = override?.handles || null
    const wordExtra = char === ' ' ? (params.wordSpace ?? 0) * 1000 : 0
    const baseAdvance = override?.advanceWidth ?? (glyph.advanceWidth * scale * width + tracking + wordExtra)
    const effectValues = {
      squeezeX: params.squeezeX,
      squeezeY: params.squeezeY,
      bloat: params.bloat,
      extrudeDepth: params.extrudeDepth,
      extrudeAngle: params.extrudeAngle,
      target: params.fxTarget,
      ...(override?.effects || {}),
    }
    const effected = applyFontEffects(out, effectValues, handles, baseAdvance)
    out = effected.contours
    handles = effected.handles
    const advance = effected.advanceWidth
    glyphs.push({
      char,
      name: char === '.' ? 'period' : char === '-' ? 'hyphen' : char,
      unicode: codePoint,
      advanceWidth: Math.max(1, Math.round(advance)),
      contours: out,
      handles,
    })
    const xs = out.flat().map(([x]) => x)
    const ys = out.flat().map(([, y]) => y)
    stats.push({ char, advanceWidth: Math.round(advance), contours: out.length, points: out.reduce((n, c) => n + c.length, 0), bounds: xs.length ? { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) } : null })
  }
  return {
    glyphs,
    stats,
    axes,
    family: params.familyName || 'Craydl Remix',
    styleName: params.italic ? 'Italic' : 'Regular',
    ascender: Math.round((instance.ascent || 0.75 * instance.unitsPerEm) * scale),
    descender: Math.round((instance.descent || -0.25 * instance.unitsPerEm) * scale),
  }
}

import * as opentypeModule from 'opentype.js'

const opentype = opentypeModule.Font ? opentypeModule : opentypeModule.default

function toPath(contours, handles) {
  const path = new opentype.Path()
  ;(contours || []).forEach((contour, ci) => {
    if (!contour.length) return
    path.moveTo(contour[0][0], contour[0][1])
    for (let i = 0; i < contour.length; i += 1) {
      const next = (i + 1) % contour.length
      const b = contour[next]
      const out = handles?.[`${ci}:${i}`]?.out
      const incoming = handles?.[`${ci}:${next}`]?.in
      if (out || incoming) {
        const c1 = out || contour[i]
        const c2 = incoming || b
        path.curveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1])
      } else {
        path.lineTo(b[0], b[1])
      }
    }
    path.close()
  })
  return path
}

export function compileRemixFont(baseId, baseFont, params = {}) {
  const result = remixGlyphs(baseId, baseFont, params)
  const baseName = getBaseById(baseId)?.name || 'an OFL font'
  result.baseName = baseName
  const glyphs = [new opentype.Glyph({ name: '.notdef', advanceWidth: 600, path: new opentype.Path() })]
  for (const entry of result.glyphs) {
    glyphs.push(new opentype.Glyph({
      name: entry.name,
      unicode: entry.unicode,
      advanceWidth: entry.advanceWidth,
      path: toPath(entry.contours, entry.handles),
    }))
  }
  const familyName = params.familyName || 'Craydl Remix'
  const styleName = params.styleName || (params.italic ? 'Italic' : 'Regular')
  const otFont = new opentype.Font({
    familyName,
    styleName,
    unitsPerEm: 1000,
    ascender: Math.max(750, result.ascender),
    descender: Math.min(-250, result.descender),
    glyphs,
  })
  otFont.tables.os2.usWeightClass = Math.round((params.weight || 400) / 100) * 100
  for (const platform of ['unicode', 'macintosh', 'windows']) {
    const names = otFont.names[platform]
    if (!names) continue
    names.designer = { en: 'Craydl Type Co.' }
    names.manufacturer = { en: 'Craydl Type Co.' }
    names.copyright = { en: 'Derived from an SIL Open Font License base. Renamed and modified by Craydl Type Co.' }
    names.license = { en: `Based on ${result.baseName || 'an OFL font'}. SIL Open Font License 1.1.` }
    names.description = { en: `Craydl remix based on ${result.baseName || 'an OFL font'}. 65-character vector proof.` }
  }
  const raw = otFont.toArrayBuffer()
  const kerning = injectKernTable(raw, glyphs, params.kerning || {})
  const bytes = new Uint8Array(kerning.buffer)
  const fileName = params.fileName || `Craydl-${familyName.replace(/\s+/g, '-')}.otf`
  return {
    buffer: kerning.buffer,
    bytes,
    glyphs,
    stats: result.stats,
    axes: result.axes,
    ascender: otFont.ascender,
    descender: otFont.descender,
    fileName,
    familyName,
    styleName,
    baseName: result.baseName,
    kernPairs: kerning.pairs,
    charCount: REMIX_CHARS.length,
  }
}

function contourPathData(contour, ci, handles) {
  if (!contour.length) return ''
  const point = (pi) => contour[pi % contour.length]
  const control = (pi, side) => {
    const entry = handles?.[`${ci}:${pi % contour.length}`]
    return entry?.[side] || null
  }
  let data = `M${point(0)[0].toFixed(1)} ${point(0)[1].toFixed(1)}`
  for (let i = 0; i < contour.length; i += 1) {
    const next = (i + 1) % contour.length
    const a = point(i)
    const b = point(next)
    const out = control(i, 'out')
    const incoming = control(next, 'in')
    if (out || incoming) {
      const c1 = out || a
      const c2 = incoming || b
      data += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
    } else {
      data += `L${b[0].toFixed(1)} ${b[1].toFixed(1)}`
    }
  }
  return `${data}Z`
}

export function remixPathData(contours, handles) {
  return (contours || []).map((contour, ci) => contourPathData(contour, ci, handles)).join('')
}
