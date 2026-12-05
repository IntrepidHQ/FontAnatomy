#!/usr/bin/env node
/* Craydl reinterpretations built from real OFL masters with clean vector
   transforms. These are not Envato clones and contain no Envato glyph data. */
import fs from 'node:fs'
import path from 'node:path'
import { analyzeFont } from '../src/engine/fontQa.js'
import { baseFontFromBuffer, compileRemixFont } from '../src/engine/remix.js'

const out = path.resolve('public/fonts/references')
fs.mkdirSync(out, { recursive: true })
const baseDir = path.resolve('public/fonts/base')
const fonts = [
  { id: 'locatro', name: 'Craydl Locatro Study', base: 'bodoni-moda', file: 'BodoniModa-Variable.ttf', params: { weight: 500, squeezeX: 94, squeezeY: 100, bloat: 1 } },
  { id: 'primal-sailor', name: 'Craydl Primal Study', base: 'bodoni-moda', file: 'BodoniModa-Variable.ttf', params: { weight: 500, squeezeX: 72, squeezeY: 100 } },
  { id: 'vogun', name: 'Craydl Vogun Study', base: 'inter', file: 'Inter-Variable.ttf', params: { weight: 450, squeezeX: 100, squeezeY: 100 } },
  { id: 'armored', name: 'Craydl Armored Study', base: 'instrument-serif', file: 'InstrumentSerif-Regular.ttf', params: { weight: 500, squeezeX: 90, squeezeY: 100, bloat: 2 } },
  { id: 'monoblock', name: 'Craydl Monoblock Study', base: 'inter', file: 'Inter-Variable.ttf', params: { weight: 450, squeezeX: 100, squeezeY: 100, mono: true } },
]
const css = ['/* Craydl reinterpretation proofs for the inspiration library. */']
const manifest = []
for (const font of fonts) {
  const native = baseFontFromBuffer(font.base, fs.readFileSync(path.join(baseDir, font.file)))
  const built = compileRemixFont(font.base, native.font, {
    ...font.params,
    chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.', 
    familyName: font.name,
    fileName: `Craydl-${font.id}.otf`,
  })
  fs.writeFileSync(path.join(out, `Craydl-${font.id}.otf`), built.bytes)
  const qa = analyzeFont(built.bytes)
  manifest.push({ id: font.id, family: font.name, base: font.base, bytes: built.bytes.length, proof: qa.proofEligible, release: qa.releaseEligible, blockers: qa.blockers })
  css.push(`@font-face {\n  font-family: '${font.name}';\n  font-style: normal;\n  font-weight: 400;\n  font-display: swap;\n  src: url('/fonts/references/Craydl-${font.id}.otf') format('opentype');\n}`)
  console.log(font.id, built.bytes.length, 'proof', qa.proofEligible, 'release', qa.releaseEligible)
}
fs.writeFileSync(path.join(out, 'references.css'), css.join('\n\n') + '\n')
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), kind: 'base-derived reinterpretation', fonts: manifest }, null, 2))
fs.writeFileSync(path.join(out, 'README.txt'), 'Craydl reinterpretation proofs built from SIL/OFL Google masters with clean vector transforms. No Envato glyph data is included. Proof only.\n')
