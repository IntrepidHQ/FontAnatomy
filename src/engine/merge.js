/* One-to-one glyph merge: two OFL bases become one cohesive child family.
   Contours are orientation-matched, start-matched and arc-length resampled to
   the same point count before interpolation. Native serifs blend once; no second
   serif layer is added on top. */
import ClipperLib from 'clipper-lib'
import * as opentypeModule from 'opentype.js'
import { BASE_BY_ID } from './base-fonts.js'
import { REMIX_CHARS, baseFontFromBuffer, loadBaseFont, remixGlyphs } from './remix.js'
import { injectKernTable } from './kern.js'

const opentype = opentypeModule.Font ? opentypeModule : opentypeModule.default
const POINTS = 72

const DEFAULT_PARAMS = {
  weight: 400,
  thickness: 0,
  width: 100,
  slant: 0,
  xHeight: 100,
  capHeight: 100,
  baseline: 0,
  serifLength: 0,
  serifThickness: 0,
  serifs: 0,
  contrast: 0,
  curve: 0,
  roundness: 0,
  jitter: 0,
  seed: 7,
  tracking: 0,
  sidebearing: 0,
}

const area = (contour) => contour.reduce((sum, [x, y], index) => {
  const [nx, ny] = contour[(index + 1) % contour.length]
  return sum + (x * ny - nx * y)
}, 0) / 2

function clean(contour) {
  const points = contour.filter((point, index) => index === 0 || point[0] !== contour[index - 1][0] || point[1] !== contour[index - 1][1])
  if (points.length > 2 && points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1]) points.pop()
  return points
}

function canonical(contour, flip = false) {
  let points = clean(contour)
  if (points.length < 3) return { points: [], sign: 0 }
  const sign = Math.sign(area(points))
  if (flip) points = [...points].reverse()
  let start = 0
  for (let i = 1; i < points.length; i += 1) {
    if (points[i][1] > points[start][1] || (points[i][1] === points[start][1] && points[i][0] < points[start][0])) start = i
  }
  return { points: [...points.slice(start), ...points.slice(0, start)], sign }
}

function resample(contour, flip = false) {
  const points = canonical(contour, flip).points
  if (points.length < 3) return []
  const lengths = []
  let total = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    lengths.push(length)
    total += length
  }
  if (total < 0.001) return []
  const result = []
  for (let k = 0; k < POINTS; k += 1) {
    let target = (k / POINTS) * total
    let i = 0
    while (target > lengths[i] && i < lengths.length - 1) { target -= lengths[i]; i += 1 }
    const a = points[i]
    const b = points[(i + 1) % points.length]
    const t = lengths[i] ? Math.min(1, target / lengths[i]) : 0
    result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  return result
}

function pairContours(aContours, bContours, blend) {
  const outerA = aContours.filter((contour) => area(contour) > 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const outerB = bContours.filter((contour) => area(contour) > 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const holeA = aContours.filter((contour) => area(contour) < 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const holeB = bContours.filter((contour) => area(contour) < 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const pairs = []
  const pairGroup = (groupA, groupB) => {
    const count = Math.min(groupA.length, groupB.length)
    for (let i = 0; i < count; i += 1) {
      const signA = Math.sign(area(groupA[i]))
      const signB = Math.sign(area(groupB[i]))
      pairs.push([resample(groupA[i]), resample(groupB[i], signA !== signB)])
    }
    const extras = blend < 0.5 ? groupA.slice(count) : groupB.slice(count)
    for (const extra of extras) {
      const oriented = blend < 0.5 ? extra : extra
      pairs.push([resample(oriented), null])
    }
  }
  pairGroup(outerA, outerB)
  pairGroup(holeA, holeB)
  return pairs
}

function scaleContours(contours, scale) {
  return contours.map((contour) => contour.map(([x, y]) => [x * scale, y * scale]))
}

function glyphMetric(glyphs, char, key) {
  const glyph = glyphs.find((entry) => entry.char === char)
  if (!glyph) return 0
  const points = glyph.contours.flat()
  if (!points.length) return 0
  return key === 'height' ? Math.max(...points.map(([, y]) => y)) : Math.max(...points.map(([x]) => x))
}

const CLIP_SCALE = 100

function toClipper(contours) {
  return contours.map((contour) => contour.map(([x, y]) => ({ X: Math.round(x * CLIP_SCALE), Y: Math.round(y * CLIP_SCALE) })))
}

function fromClipper(paths) {
  return paths.map((path) => path.map((point) => [point.X / CLIP_SCALE, point.Y / CLIP_SCALE]))
}

function unionPaths(base, overlay) {
  if (!overlay.length) return base
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(toClipper(base), ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(toClipper(overlay), ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution)
}

function clipToBand(contours, minX, minY, maxX, maxY) {
  if (!contours.length) return []
  const clip = [
    { X: Math.round(minX * CLIP_SCALE), Y: Math.round(minY * CLIP_SCALE) },
    { X: Math.round(maxX * CLIP_SCALE), Y: Math.round(minY * CLIP_SCALE) },
    { X: Math.round(maxX * CLIP_SCALE), Y: Math.round(maxY * CLIP_SCALE) },
    { X: Math.round(minX * CLIP_SCALE), Y: Math.round(maxY * CLIP_SCALE) },
  ]
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(toClipper(contours), ClipperLib.PolyType.ptSubject, true)
  clipper.AddPath(clip, ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctIntersection, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution)
}

function boundsOf(contours) {
  const points = contours.flat()
  if (!points.length) return null
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

function mapContours(contours, source, target, extraScaleX = 1) {
  if (!source || !target) return []
  const sx = ((target.maxX - target.minX) / Math.max(1, source.maxX - source.minX)) * extraScaleX
  const sy = (target.maxY - target.minY) / Math.max(1, source.maxY - source.minY)
  return contours.map((contour) => contour.map(([x, y]) => [
    target.minX + (x - source.minX) * sx,
    target.minY + (y - source.minY) * sy,
  ]))
}

function outlineBlend(aContours, bContours, aBounds, bBounds, t) {
  if (!aBounds || !bBounds) return null
  const mappedB = mapContours(bContours, bBounds, aBounds)
  const outerA = aContours.filter((contour) => area(contour) < 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const outerB = mappedB.filter((contour) => area(contour) < 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const holesA = aContours.filter((contour) => area(contour) > 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  const holesB = mappedB.filter((contour) => area(contour) > 0).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))
  if (outerA.length !== outerB.length || holesA.length !== holesB.length) return null
  if (!outerA.length) return null
  const blendGroup = (groupA, groupB) => {
    const result = []
    for (let i = 0; i < groupA.length; i += 1) {
      const a = resample(groupA[i])
      const b = resample(groupB[i])
      if (!a.length || !b.length || a.length !== b.length) return null
      result.push(a.map((point, index) => [point[0] * (1 - t) + b[index][0] * t, point[1] * (1 - t) + b[index][1] * t]))
    }
    return result
  }
  const outer = blendGroup(outerA, outerB)
  const holes = blendGroup(holesA, holesB)
  return [...(outer || []), ...(holes || [])]
}

export function mergeFonts(aId, aFont, bId, bFont, blend = 0.5, options = {}) {
  const t = Math.max(0, Math.min(1, Number(blend)))
  const aMeta = BASE_BY_ID[aId] || {}
  const bMeta = BASE_BY_ID[bId] || {}
  const a = remixGlyphs(aId, aFont, { ...DEFAULT_PARAMS, ...(options.aParams || {}), chars: REMIX_CHARS })
  const b = remixGlyphs(bId, bFont, { ...DEFAULT_PARAMS, ...(options.bParams || {}), chars: REMIX_CHARS })
  const aX = glyphMetric(a.glyphs, 'x', 'height') || 500
  const bX = glyphMetric(b.glyphs, 'x', 'height') || 500
  const targetXHeight = aX * (1 - t) + bX * t
  const glyphs = []
  let mapped = 0
  const addSerif = aMeta.kind === 'sans' && bMeta.kind === 'serif' && t > 0.12

  for (const char of REMIX_CHARS) {
    const ga = a.glyphs.find((entry) => entry.char === char)
    const gb = b.glyphs.find((entry) => entry.char === char)
    if (!ga || !gb) continue
    mapped += 1
    const aBounds = boundsOf(ga.contours)
    const bBounds = boundsOf(gb.contours)
    let contours = ga.contours.map((contour) => contour.map(([x, y]) => [x, y]))
    if (aBounds && bBounds) {
      const widthScale = Math.max(0.55, Math.min(1.8, (ga.advanceWidth * (1 - t) + gb.advanceWidth * t) / Math.max(1, ga.advanceWidth)))
      contours = mapContours(ga.contours, aBounds, aBounds, widthScale)
      const mappedB = mapContours(gb.contours, bBounds, aBounds, widthScale)
      const outline = options.mode === 'outline' ? outlineBlend(contours, mappedB, aBounds, aBounds, t) : null
      if (outline) {
        contours = outline
      } else {
      const outerA = contours.filter((contour) => area(contour) < 0)
      const holesA = contours.filter((contour) => area(contour) > 0)
      let composite = outerA.length ? outerA : contours
      if (addSerif) {
        const height = aBounds.maxY - aBounds.minY
        const band = Math.max(34, height * 0.18)
        const lower = clipToBand(mappedB, aBounds.minX - 40, aBounds.minY - 20, aBounds.maxX + 40, aBounds.minY + band)
        const upper = clipToBand(mappedB, aBounds.minX - 40, aBounds.maxY - band, aBounds.maxX + 40, aBounds.maxY + 20)
        composite = unionPaths(composite, [...lower, ...upper])
      }
      contours = [...composite, ...holesA]
      }
    }
    glyphs.push({
      char,
      name: char === '.' ? 'period' : char === '-' ? 'hyphen' : char,
      unicode: char.codePointAt(0),
      advanceWidth: Math.max(1, Math.round(ga.advanceWidth * (1 - t) + gb.advanceWidth * t)),
      contours,
    })
  }

  const traits = (result, id) => {
    const x = glyphMetric(result.glyphs, 'x', 'height')
    const h = glyphMetric(result.glyphs, 'H', 'height')
    const widths = result.glyphs.filter((entry) => entry.contours.length).map((entry) => entry.advanceWidth)
    return {
      id,
      xHeight: Math.round(x),
      capHeight: Math.round(h),
      averageAdvance: Math.round(widths.reduce((sum, value) => sum + value, 0) / Math.max(1, widths.length)),
      serif: BASE_BY_ID[id]?.kind === 'serif',
    }
  }

  return {
    glyphs,
    t,
    mapped,
    targetXHeight,
    traitsA: traits(a, aId),
    traitsB: traits(b, bId),
    a: aMeta,
    b: bMeta,
    policy: options.mode === 'outline' ? 'equal-outline blend where topology matches; feature fallback elsewhere' : addSerif ? 'A skeleton + B widths + B serif fragments, once' : 'A skeleton + B widths, one serif system',
  }
}

function pathFromContours(contours) {
  const path = new opentype.Path()
  for (const contour of contours) {
    if (!contour.length) continue
    path.moveTo(contour[0][0], contour[0][1])
    for (let i = 1; i < contour.length; i += 1) path.lineTo(contour[i][0], contour[i][1])
    path.close()
  }
  return path
}

export function compileMergedFont(merged, options = {}) {
  const familyName = String(options.familyName || `${merged.a?.name || 'A'} x ${merged.b?.name || 'B'}`).replace(/[^\x20-\x7E]/g, '-').replace(/\s+/g, ' ').trim()
  const fileName = options.fileName || `Craydl-${familyName.replace(/\s+/g, '-')}.otf`
  const glyphs = [new opentype.Glyph({ name: '.notdef', advanceWidth: 600, path: new opentype.Path() })]
  for (const entry of merged.glyphs) {
    glyphs.push(new opentype.Glyph({
      name: entry.name,
      unicode: entry.unicode,
      advanceWidth: entry.advanceWidth,
      path: pathFromContours(entry.contours),
    }))
  }
  const otFont = new opentype.Font({
    familyName,
    styleName: 'Regular',
    unitsPerEm: 1000,
    ascender: 750,
    descender: -250,
    glyphs,
  })
  otFont.tables.os2.usWeightClass = 400
  for (const platform of ['unicode', 'macintosh', 'windows']) {
    const names = otFont.names[platform]
    if (!names) continue
    names.designer = { en: 'Craydl Type Co.' }
    names.manufacturer = { en: 'Craydl Type Co.' }
    names.copyright = { en: `Derived from ${merged.a?.name || 'A'} and ${merged.b?.name || 'B'} OFL bases; renamed and modified by Craydl Type Co.` }
    names.license = { en: 'SIL Open Font License 1.1 based on the parent fonts.' }
    names.description = { en: `A one-to-one Craydl merge of ${merged.a?.name || 'A'} and ${merged.b?.name || 'B'}.` }
  }
  const raw = otFont.toArrayBuffer()
  const kerned = injectKernTable(raw, glyphs, options.kerning || {})
  return {
    buffer: kerned.buffer,
    bytes: new Uint8Array(kerned.buffer),
    glyphs,
    kernPairs: kerned.pairs,
    fileName,
    familyName,
    mapped: merged.mapped,
    policy: merged.policy,
    traitsA: merged.traitsA,
    traitsB: merged.traitsB,
  }
}

export async function buildMergedFont(aId, bId, blend = 0.5, options = {}) {
  const [a, b] = await Promise.all([loadBaseFont(aId), loadBaseFont(bId)])
  const merged = mergeFonts(aId, a.font, bId, b.font, blend, options)
  return compileMergedFont(merged, options)
}

// Merge from raw base bytes (for the compile worker, which cannot fetch or
// read IndexedDB). Same result as buildMergedFont for the same inputs.
export function buildMergedFontFromBuffers(aId, aBuffer, bId, bBuffer, blend = 0.5, options = {}) {
  const a = baseFontFromBuffer(aId, aBuffer)
  const b = baseFontFromBuffer(bId, bBuffer)
  const merged = mergeFonts(aId, a.font, bId, b.font, blend, options)
  return compileMergedFont(merged, options)
}

// Merge from already-parsed fonts (for the compile worker's base cache).
// Same result as buildMergedFontFromBuffers for the same inputs.
export function buildMergedFontFromFonts(aId, aFont, bId, bFont, blend = 0.5, options = {}) {
  const merged = mergeFonts(aId, aFont, bId, bFont, blend, options)
  return compileMergedFont(merged, options)
}
