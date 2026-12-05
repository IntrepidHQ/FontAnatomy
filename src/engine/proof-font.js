import * as opentypeModule from 'opentype.js'
import { buildGlyph, engineMetrics, PROOF_CHARS } from './glyphs.js'
import { pointsToPathData } from './geometry.js'
import { injectKernTable, KERNING_PAIRS } from './kern.js'

const opentype = opentypeModule.Font ? opentypeModule : opentypeModule.default
const { Font, Glyph, Path } = opentype

function makePath(contours) {
  const path = new Path()
  for (const contour of contours) {
    if (!contour.points.length) continue
    const first = contour.points[0]
    path.moveTo(first.x, first.y)
    for (let i = 1; i < contour.points.length; i += 1) {
      path.lineTo(contour.points[i].x, contour.points[i].y)
    }
    path.close()
  }
  return path
}

export function generateProofFont(input = {}) {
  const familyName = String(input.familyName || 'Craydl Proof')
  const fileName = String(input.fileName || 'CraydlProof-Basic-Latin.otf')
  const m = engineMetrics(input)
  const styleName = `${m.styleWeight >= 650 ? 'Bold' : m.styleWeight <= 350 ? 'Light' : 'Regular'}${m.italic ? ' Italic' : ''}`
  const glyphs = [new Glyph({ name: '.notdef', advanceWidth: 600, path: new Path() })]
  const glyphObjects = []
  const glyphStats = []
  let totalContours = 0
  let totalPoints = 0

  const chars = input.chars || PROOF_CHARS
  for (const char of chars) {
    const result = buildGlyph(char, input)
    const path = makePath(result.contours)
    const unicode = char.codePointAt(0)
    const glyph = new Glyph({
      name: result.name,
      unicode,
      advanceWidth: result.advanceWidth,
      path,
    })
    glyphs.push(glyph)
    glyphObjects.push(glyph)
    const contours = result.contours.length
    const points = result.contours.reduce((sum, contour) => sum + contour.points.length, 0)
    totalContours += contours
    totalPoints += points
    glyphStats.push({
      char,
      name: result.name,
      unicode,
      advanceWidth: result.advanceWidth,
      contours,
      points,
      pathData: pointsToPathData(result.contours),
      bounds: result.bounds,
    })
  }

  if (input.mono) {
    const targetWidth = Math.round(glyphStats.reduce((max, entry) => Math.max(max, entry.advanceWidth), 0) * 1.02)
    for (const glyph of glyphObjects) glyph.advanceWidth = targetWidth
  }
  const font = new Font({
    familyName,
    styleName,
    unitsPerEm: 1000,
    ascender: 750,
    descender: -250,
    glyphs,
  })

  font.italicAngle = m.italic ? -m.effectiveSlant : 0
  font.tables.os2.usWeightClass = Math.round(m.styleWeight / 100) * 100
  font.tables.os2.usWidthClass = 5
  font.tables.os2.fsSelection = 64 + (m.italic ? 1 : 0)

  for (const platform of ['unicode', 'macintosh', 'windows']) {
    const names = font.names[platform]
    if (!names) continue
    names.designer = { en: 'Craydl Type Co.' }
    names.designerURL = { en: 'https://craydl.type' }
    names.manufacturer = { en: 'Craydl Type Co.' }
    names.manufacturerURL = { en: 'https://craydl.type' }
    names.copyright = { en: 'Copyright 2026 Craydl Type Co. Proof build — not for distribution.' }
    names.license = { en: 'Proof build for internal evaluation. Not a finished commercial font.' }
    names.licenseURL = { en: 'https://craydl.type/licence' }
    names.version = { en: 'Version 0.1 (proof)' }
    names.description = { en: `${familyName}: parametric basic-Latin proof, A–Z, a–z, 0–9, space, hyphen, period.` }
    names.trademark = { en: 'Craydl is a working name.' }
  }

  const rawBuffer = font.toArrayBuffer()
  const kerning = injectKernTable(rawBuffer, glyphs)
  const buffer = kerning.buffer
  const bytes = new Uint8Array(buffer)
  const checks = {
    unitsPerEm: 1000,
    ascender: 750,
    descender: -250,
    glyphCount: glyphs.length,
    proofCharacters: chars.length,
    mono: Boolean(input.mono),
    totalContours,
    totalPoints,
    fileBytes: bytes.length,
    kernPairs: kerning.pairs,
    kernPairsDefined: KERNING_PAIRS.length,
  }

  return {
    buffer,
    bytes,
    font,
    metrics: m,
    glyphs: glyphStats,
    checks,
    fileName, familyName,
    styleName,
    format: 'OpenType/CFF (OTF)',
  }
}

export function fontBufferToBlob(buffer) {
  return new Blob([buffer], { type: 'font/otf' })
}

export async function loadGeneratedFont(buffer, family = 'Craydl Proof') {
  const blob = fontBufferToBlob(buffer)
  const url = URL.createObjectURL(blob)
  const face = new FontFace(family, `url(${url})`)
  await face.load()
  document.fonts.add(face)
  return { face, url, family }
}

export function validateProofFont(buffer) {
  const parsed = opentype.parse(buffer)
  const has = (char) => parsed.charToGlyphIndex(char) > 0
  return {
    parsed: true,
    family: parsed.names?.unicode?.fontFamily?.en || 'Craydl Proof',
    style: parsed.names?.unicode?.fontSubfamily?.en || 'Regular',
    glyphCount: parsed.glyphs.length,
    unitsPerEm: parsed.unitsPerEm,
    hasA: has('A'),
    hasZ: has('Z'),
    hasZero: has('0'),
    hasNine: has('9'),
    hasSpace: has(' '),
    hasLowercase: has('a') && has('z'),
    kernPairs: parsed.kerningPairs ? Object.keys(parsed.kerningPairs).length : 0,
  }
}
