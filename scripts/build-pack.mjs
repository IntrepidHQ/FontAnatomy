import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as fontkit from 'fontkit'
import { zipSync, strToU8 } from 'fflate'
import { fontDefaults } from '../src/data.js'
import { BASE_BY_ID } from '../src/engine/base-fonts.js'
import { baseFontFromBuffer, compileRemixFont } from '../src/engine/remix.js'
import { PACKS } from '../src/data/packs.js'
import { generateProofFont } from '../src/engine/proof-font.js'
import { analyzeFont } from '../src/engine/fontQa.js'

const outRoot = path.resolve('fonts-out/pack')
const publicPack = path.resolve('public/pack')
const publicFonts = path.resolve('public/fonts/craydl')
fs.mkdirSync(outRoot, { recursive: true })
fs.mkdirSync(publicPack, { recursive: true })
fs.mkdirSync(publicFonts, { recursive: true })

const generatedAt = new Date().toISOString()
const css = []
const summaries = []
const issues = []
const baseCache = new Map()

function loadBaseFont(baseId) {
  if (baseCache.has(baseId)) return baseCache.get(baseId)
  const meta = BASE_BY_ID[baseId]
  if (!meta) throw new Error(`Unknown base ${baseId}`)
  const buffer = fs.readFileSync(path.resolve('public' + meta.file))
  const parsed = baseFontFromBuffer(baseId, buffer).font
  baseCache.set(baseId, parsed)
  return parsed
}

const license = `CRAYDL TYPE CO. — FOUNDING PROOF PACK BETA EVALUATION LICENCE
Generated ${generatedAt}

This pack is a proof build for evaluation. Craydl Type Co. grants you a
non-exclusive, non-transferable licence to install and use these OTF files
for personal evaluation, internal mockups and design experiments.

You may not resell, sublicense, redistribute, publish or embed the font files
in a commercial product, and you may not represent them as finished Craydl families or as a production pack.

THE FONT FILES ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. CRAYDL
TYPE CO. IS NOT LIABLE FOR ANY DAMAGES ARISING FROM THEIR USE. THIS IS NOT
LEGAL ADVICE; A LAWYER SHOULD REVIEW THE PRODUCTION LICENCE BEFORE SALE.

Some outlines are generated from OFL bases and renamed; others use Craydl
proof geometry. Base attribution travels in BASE-ATTRIBUTION.txt. Uniqueness and trademark clearance still require a formal
production review.

Craydl is a working name.
`

for (const pack of PACKS) {
  const packDir = path.join(outRoot, pack.id)
  fs.mkdirSync(packDir, { recursive: true })
  const fonts = []

  for (const font of pack.fonts) {
    const italic = font.style === 'italic'
    const styleName = `${font.weight >= 650 ? 'Bold' : font.weight <= 350 ? 'Light' : 'Regular'}${italic ? ' Italic' : ''}`
    const compactStyle = styleName.replace(/\s+/g, '')
    const familyName = `Craydl ${font.name}`
    const fileName = `Craydl-${pack.short}-${font.name}-${compactStyle}.otf`
    let built
    if (font.baseId) {
      const baseFont = loadBaseFont(font.baseId)
      built = compileRemixFont(font.baseId, baseFont, {
        ...font.remix,
        familyName,
        fileName,
        styleName,
        italic,
        weight: font.weight,
      })
    } else {
      const params = { ...fontDefaults(font), weight: font.weight, italic }
      built = generateProofFont({ ...params, familyName, fileName })
    }
    const filePath = path.join(packDir, fileName)
    fs.writeFileSync(filePath, built.bytes)
    fs.copyFileSync(filePath, path.join(publicFonts, `${pack.id}-${font.id}.otf`))

    const qa = analyzeFont(built.bytes)
    const parsed = fontkit.openSync(filePath)
    const av = parsed.layout('AV').advanceWidth
    const avSpace = parsed.layout('A V').advanceWidth
    const hasLowercase = parsed.characterSet.includes(97) && parsed.characterSet.includes(122)
    const check = {
      file: fileName,
      family: familyName,
      style: styleName,
      weight: font.weight,
      glyphs: parsed.numGlyphs,
      characters: built.charCount || built.checks.proofCharacters,
      kernPairs: built.kernPairs ?? built.checks?.kernPairs ?? 0,
      bytes: built.bytes.length,
      base: font.baseId || null,
      sha256: crypto.createHash('sha256').update(built.bytes).digest('hex'),
      kerningApplied: av < avSpace,
      hasLowercase,
      familyMatches: parsed.familyName === familyName,
      styleMatches: parsed.subfamilyName === styleName,
      qa: { proofEligible: qa.proofEligible, releaseEligible: qa.releaseEligible, score: qa.score, blockers: qa.blockers },
    }
    if (!qa.proofEligible || check.glyphs !== 66 || !check.kerningApplied || !check.hasLowercase || !check.familyMatches) {
      issues.push({ pack: pack.id, ...check })
    }
    fonts.push(check)
    css.push(`@font-face {\n  font-family: '${familyName}';\n  font-style: ${font.style};\n  font-weight: ${font.weight};\n  font-display: swap;\n  src: url('/fonts/craydl/${pack.id}-${font.id}.otf') format('opentype');\n}`)
    console.log(`${pack.id}  ${fileName}  ${familyName} / ${styleName}  ${built.bytes.length} bytes  AV ${av} vs ${avSpace}`)
  }

  const manifest = {
    pack: pack.name,
    packId: pack.id,
    version: '0.1',
    generatedAt,
    format: 'OpenType/CFF (OTF)',
    unitsPerEm: 1000,
    charactersPerFont: 65,
    glyphsPerFont: 66,
    kerningPairsPerFont: 26,
    qaPolicy: 'PROOF gate passes; RELEASE gate requires 260+ glyphs, Latin-1, punctuation, 300+ kern pairs, GPOS/GSUB and metadata.',
    releaseEligible: false,
    fonts,
  }
  const readme = `CRAYDL TYPE CO. — ${pack.name.toUpperCase()} (BETA)
Generated ${generatedAt}

WHAT THIS IS
Six remix proof families from the Craydl ${pack.short} proof release.
One proof style per family. This is a working beta, not a production family.

  ${fonts.map((entry) => `${entry.family} / ${entry.style}  ->  ${entry.file}`).join('\n  ')}

EACH FONT
  65 characters: A-Z, a-z, 0-9, space, hyphen, period
  66 glyphs including .notdef
  1,000 units per em; cap 700; x-height 512
  ascender 750; descender -250
  26 basic kerning pairs in a legacy kern table
  OpenType/CFF, no hinting, no OpenType features, no variable axes

WHAT IT IS NOT
No accents or extended punctuation. No GPOS class kerning. No Light/Regular/
Bold master compatibility or interpolation. No hinting, fontbakery or OTS
pass. Overlapping contours are intentional. These are proof faces, not
production fonts.

ORIGINALITY AND BASE LICENCES
Some families are remixes of SIL Open Font License (OFL) base fonts. Those
bases are credited in BASE-ATTRIBUTION.txt and OFL.txt. The remixes are
renamed, modified and compiled as new Craydl families. OFL permits
modification and commercial use when the licence and attribution travel with
the font. A formal trademark and design clearance should still be completed
before production sale.

INSTALL
macOS: double-click an OTF and choose Install Font, or open Font Book and
add the files. Windows: right-click an OTF and choose Install, or Install for
all users. Restart the app if the family does not appear.

VERIFY
manifest.json records the SHA-256, family, style, glyph count and kerning
check for every file.
`

  const zipEntries = {}
  for (const entry of fonts) {
    zipEntries[entry.file] = new Uint8Array(fs.readFileSync(path.join(packDir, entry.file)))
  }
  zipEntries['README.txt'] = strToU8(readme)
  zipEntries['LICENSE.txt'] = strToU8(license)
  zipEntries['BASE-ATTRIBUTION.txt'] = strToU8(fonts.filter((entry) => entry.base).map((entry) => `${entry.family}: ${BASE_BY_ID[entry.base]?.name || entry.base} — ${BASE_BY_ID[entry.base]?.copyright || 'OFL author'} — SIL Open Font License 1.1`).join('\n') || 'No OFL bases in this pack.')
  const oflPath = path.resolve('public/fonts/base/OFL-1.1.txt')
  if (fs.existsSync(oflPath)) zipEntries['OFL.txt'] = new Uint8Array(fs.readFileSync(oflPath))
  zipEntries['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2))
  const zip = zipSync(zipEntries, { level: 6 })
  const zipPath = path.join(publicPack, pack.zip)
  fs.writeFileSync(zipPath, zip)
  fs.writeFileSync(path.join(publicPack, `${pack.id}-manifest.json`), JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path.join(packDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path.join(packDir, 'README.txt'), readme)
  fs.writeFileSync(path.join(packDir, 'LICENSE.txt'), license)
  summaries.push({ pack: pack.name, id: pack.id, zip: pack.zip, fonts: fonts.length, bytes: zip.length, issues: issues.filter((issue) => issue.pack === pack.id).length })
}

const cssHeader = `/* Generated by scripts/build-pack.mjs. Do not hand-edit. */\n/* Craydl remix proof faces used by the storefront specimens. */\n\n`
fs.writeFileSync(path.resolve('public/fonts/craydl-packs.css'), cssHeader + css.join('\n\n') + '\n')
fs.writeFileSync(path.resolve('fonts-out/pack/manifest.json'), JSON.stringify({ generatedAt, packs: summaries, issues }, null, 2))

if (issues.length) {
  console.error('PACK QA FAILED', issues)
  process.exitCode = 1
}
console.log(JSON.stringify({ generatedAt, packs: summaries, issues: issues.length }, null, 2))
