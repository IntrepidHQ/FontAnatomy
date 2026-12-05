#!/usr/bin/env node
/* Storefront/release gate. A storefront font must at least pass proof QA;
   a production release must also pass every release check. */
import fs from 'node:fs'
import path from 'node:path'
import { analyzeFont } from '../src/engine/fontQa.js'

const dirs = [
  ['storefront-proof', 'public/fonts/craydl'],
  ['studio-original', 'public/fonts/original'],
]
let failures = 0
let releaseReady = 0
for (const [kind, dir] of dirs) {
  if (!fs.existsSync(dir)) continue
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.otf'))
  for (const file of files) {
    const report = analyzeFont(fs.readFileSync(path.join(dir, file)))
    if (!report.proofEligible) failures += 1
    if (report.releaseEligible) releaseReady += 1
    console.log(`${kind.padEnd(17)} ${file.padEnd(48)} ${report.proofEligible ? 'PROOF' : 'FAIL '} ${report.releaseEligible ? 'RELEASE' : 'release-blocked'} ${report.glyphs}g ${report.kernPairs}k`)
  }
}
console.log(`\nproof failures: ${failures}; release-ready files: ${releaseReady}`)
if (failures) process.exitCode = 1
