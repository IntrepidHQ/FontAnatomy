#!/usr/bin/env node
/* Build the first Craydl original studio family. No OFL outline is used:
   every glyph comes from Craydl's own geometry engine. This is a studio proof,
   not a storefront release; the QA gate records why. */
import fs from 'node:fs'
import path from 'node:path'
import { generateProofFont } from '../src/engine/proof-font.js'
import { ORIGINAL_CHARS } from '../src/engine/glyphs.js'
import { analyzeFont } from '../src/engine/fontQa.js'

const out = path.resolve('public/fonts/original')
fs.mkdirSync(out, { recursive: true })
const design = {
  familyName: 'Craydl Aperture',
  serifAxis: 0.12,
  serifLength: 0.2,
  bracket: 0.16,
  stem: 76,
  contrast: 0.4,
  width: 100,
  curve: 0.55,
  xHeight: 540,
  terminal: 28,
}
const styles = [
  { id: 'regular', label: 'Regular', weight: 400, italic: false },
  { id: 'medium', label: 'Medium', weight: 520, italic: false },
  { id: 'semibold', label: 'Semibold', weight: 640, italic: false },
  { id: 'italic', label: 'Italic', weight: 400, italic: true },
]
const manifest = {
  family: design.familyName,
  status: 'studio-proof',
  source: 'Craydl geometry',
  characters: ORIGINAL_CHARS.length,
  format: 'OpenType/CFF',
  generatedAt: new Date().toISOString(),
  design,
  styles: [],
  qa: null,
}
const css = ['/* Craydl Aperture — original studio proof. */']
for (const style of styles) {
  const fileName = `Craydl-Aperture-${style.label}.otf`
  const built = generateProofFont({
    ...design,
    weight: style.weight,
    italic: style.italic,
    fileName,
    chars: ORIGINAL_CHARS,
  })
  fs.writeFileSync(path.join(out, fileName), built.bytes)
  const qa = analyzeFont(built.bytes)
  manifest.styles.push({ ...style, fileName, chars: ORIGINAL_CHARS.length, bytes: built.bytes.length, qa: { proofEligible: qa.proofEligible, releaseEligible: qa.releaseEligible, score: qa.score, blockers: qa.blockers } })
  css.push(`@font-face {\n  font-family: 'Craydl Aperture';\n  font-style: ${style.italic ? 'italic' : 'normal'};\n  font-weight: ${style.weight};\n  font-display: swap;\n  src: url('/fonts/original/${fileName}') format('opentype');\n}`)
  console.log(style.label, built.bytes.length, 'proof', qa.proofEligible, 'release', qa.releaseEligible, qa.blockers.length)
}
manifest.qa = manifest.styles[0].qa
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2))
fs.writeFileSync(path.join(out, 'aperture.css'), css.join('\n\n') + '\n')
fs.writeFileSync(path.join(out, 'README.txt'), `CRAYDL APERTURE — STUDIO PROOF\n\nA flared humanist display face for editorial interfaces. Drawn from Craydl geometry; no OFL outline is used. This is a studio proof, not a production family and not for storefront release.\n\nStyles: Regular, Medium, Semibold, Italic\nCharacters: ${ORIGINAL_CHARS.length}\nRelease blockers: ${manifest.qa.blockers.join('; ')}\n`)
