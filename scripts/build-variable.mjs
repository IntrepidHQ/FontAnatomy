#!/usr/bin/env node
/* Build Craydl variable families from the same base-remix engine used by the app.
   Requires fontTools. Set FONTTOOLS_PYTHON to a Python with fontTools installed. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { baseFontFromBuffer, compileRemixFont } from '../src/engine/remix.js'

const CONFIGS = [
  {
    id: 'kessel',
    base: 'funnel-display',
    file: 'FunnelDisplay-Variable.ttf',
    family: 'Craydl Kessel Variable',
    axes: [
      { name: 'Weight', tag: 'wght', min: 300, default: 400, max: 800 },
      { name: 'Width', tag: 'wdth', min: 75, default: 100, max: 125 },
    ],
    fixed: { slant: 0, serifLength: 0, serifThickness: 0, contrast: 0, curve: 0, roundness: 0 },
  },
  {
    id: 'vantage',
    base: 'anybody',
    file: 'Anybody-Variable.ttf',
    family: 'Craydl Vantage Variable',
    axes: [
      { name: 'Weight', tag: 'wght', min: 300, default: 400, max: 800 },
      { name: 'Width', tag: 'wdth', min: 75, default: 100, max: 125 },
    ],
    fixed: { slant: 8, serifLength: 0, serifThickness: 0, contrast: 0, curve: 0, roundness: 0 },
  },
  {
    id: 'quarto',
    base: 'bodoni-moda',
    file: 'BodoniModa-Variable.ttf',
    family: 'Craydl Quarto Variable',
    axes: [
      { name: 'Weight', tag: 'wght', min: 400, default: 400, max: 900 },
      { name: 'Optical', tag: 'opsz', min: 8, default: 12, max: 72 },
    ],
    fixed: { width: 88, slant: 0, serifLength: 30, serifThickness: 18, contrast: 20, curve: 8, roundness: 0 },
  },
]

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'craydl-variable-'))
const masters = path.join(work, 'masters')
const output = path.resolve('public/fonts/variable')
fs.mkdirSync(masters, { recursive: true })
fs.mkdirSync(output, { recursive: true })
const manifest = []

for (const config of CONFIGS) {
  const font = baseFontFromBuffer(config.base, fs.readFileSync(path.resolve('public/fonts/base', config.file))).font
  const tags = config.axes.map((axis) => axis.tag)
  const values = config.axes.map((axis) => [axis.default, axis.min, axis.max])
  const combinations = []
  const walk = (index, acc) => {
    if (index === config.axes.length) { combinations.push({ ...acc }); return }
    for (const value of values[index]) walk(index + 1, { ...acc, [tags[index]]: value })
  }
  walk(0, {})
  const locations = []
  const seen = new Set()
  for (const location of combinations) {
    const locationKey = JSON.stringify(location)
    if (seen.has(locationKey)) continue
    seen.add(locationKey)
    const suffix = Object.entries(location).map(([tag, value]) => `${tag}${value}`).join('-')
    const file = path.join(masters, `${config.id}-${suffix}.otf`)
    const built = compileRemixFont(config.base, font, {
      ...config.fixed,
      weight: location.wght ?? 400,
      width: location.wdth ?? 100,
      optical: location.opsz ?? 12,
      thickness: 0,
      familyName: config.family,
      styleName: 'Regular',
      fileName: file,
    })
    fs.writeFileSync(file, built.bytes)
    locations.push({ name: suffix, path: file, location: Object.fromEntries(config.axes.map((axis) => [axis.name, location[axis.tag]])) })
  }
  manifest.push({ id: config.id, family: config.family, axes: config.axes, locations })
}

const manifestPath = path.join(work, 'families.json')
const outputDir = path.join(work, 'out')
fs.mkdirSync(outputDir)
fs.writeFileSync(manifestPath, JSON.stringify({ families: manifest, output: outputDir }, null, 2))

const python = process.env.FONTTOOLS_PYTHON || 'python3'
const built = spawnSync(python, [path.resolve('scripts/build-variable.py'), manifestPath], { stdio: 'inherit' })
if (built.status !== 0) {
  console.error('\nVariable build failed. Install fonttools and set FONTTOOLS_PYTHON if needed.')
  console.error('  python3 -m pip install fonttools')
  process.exit(built.status || 1)
}

for (const config of CONFIGS) {
  const from = path.join(outputDir, `Craydl-${config.id[0].toUpperCase()}${config.id.slice(1)}-Variable.otf`)
  const to = path.join(output, path.basename(from))
  fs.copyFileSync(from, to)
  console.log('wrote', to)
}
