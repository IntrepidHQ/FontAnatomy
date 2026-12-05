import fs from 'node:fs'
import path from 'node:path'
import * as fontkit from 'fontkit'
import { generateProofFont } from '../src/engine/proof-font.js'
import { PROOF_CHARS } from '../src/engine/glyphs.js'

const outDir = path.resolve('fonts-out')
fs.mkdirSync(outDir, { recursive: true })
const params = {
  serifAxis: 0.62,
  serifLength: 0.58,
  serifThickness: 0.42,
  bracket: 0.34,
  stem: 78,
  contrast: 0.74,
  width: 96,
  curve: 0.42,
  xHeight: 512,
  terminal: 38,
  slant: 0,
  tracking: 0,
  sidebearing: 0.02,
  clean: true,
  cleanSerif: true,
}
const built = generateProofFont(params)
const file = path.join(outDir, built.fileName)
fs.writeFileSync(file, built.bytes)
fs.mkdirSync(path.resolve('public/proof'), { recursive: true })
fs.copyFileSync(file, path.resolve('public/proof/CraydlProof-Basic-Latin.otf'))

const parsed = fontkit.openSync(file)
const glyphIssues = []
for (let id = 0; id < parsed.numGlyphs; id += 1) {
  const glyph = parsed.getGlyph(id)
  const commands = glyph.path.commands
  if (commands.some((command) => Object.values(command).some((value) => typeof value === 'number' && !Number.isFinite(value)))) {
    glyphIssues.push(`non-finite point in ${glyph.name}`)
  }
  if (id > 0 && glyph.name !== 'space' && !commands.length) glyphIssues.push(`empty proof glyph ${id} ${glyph.name}`)
}
const sample = parsed.layout('HAMBURGEFONSTIV 0123456789')
const qa = {
  generatedAt: new Date().toISOString(),
  file: built.fileName,
  format: built.format,
  bytes: built.checks.fileBytes,
  unitsPerEm: parsed.unitsPerEm,
  ascent: parsed.ascent,
  descent: parsed.descent,
  numGlyphs: parsed.numGlyphs,
  characterSet: parsed.characterSet,
  sampleGlyphIds: sample.glyphs.map((glyph) => glyph.id),
  sampleAdvances: sample.glyphs.map((glyph) => glyph.advanceWidth),
  proofCharacters: built.checks.proofCharacters,
  kerningPairs: built.checks.kernPairs,
  contours: built.checks.totalContours,
  points: built.checks.totalPoints,
  glyphIssues,
  checks: {
    hasExpectedGlyphCount: parsed.numGlyphs === built.checks.glyphCount,
    hasFullProofCharset: PROOF_CHARS.split('').every((char) => parsed.characterSet.includes(char.codePointAt(0))),
    hasLowercase: parsed.characterSet.includes(97) && parsed.characterSet.includes(122),
    hasKerning: built.checks.kernPairs > 0,
    hasFiniteOutlines: glyphIssues.length === 0,
    hasPositiveAdvances: built.glyphs.every((glyph) => glyph.advanceWidth > 0),
    sampleShapes: sample.glyphs.every((glyph) => glyph.advanceWidth > 0),
    fitsVerticalMetrics: parsed.bbox.minY >= -250 && parsed.bbox.maxY <= 760,
    hasNameTable: Boolean(parsed.postscriptName && parsed.familyName),
  },
}
const allChecksPass = Object.values(qa.checks).every(Boolean)
qa.allChecksPass = allChecksPass
if (!allChecksPass) process.exitCode = 1

fs.writeFileSync(path.join(outDir, 'proof-font-qa.json'), JSON.stringify(qa, null, 2))
fs.copyFileSync(path.join(outDir, 'proof-font-qa.json'), path.resolve('public/proof/proof-font-qa.json'))
fs.writeFileSync(path.join(outDir, 'proof-font-qa.md'), `# Craydl proof font — QA\n\n` + Object.entries(qa).map(([key, value]) => `- **${key}**: ${Array.isArray(value) ? value.join(', ') : typeof value === 'object' ? JSON.stringify(value) : value}`).join('\n') + '\n')
fs.copyFileSync(path.join(outDir, 'proof-font-qa.md'), path.resolve('public/proof/proof-font-qa.md'))
console.log(JSON.stringify(qa, null, 2))
