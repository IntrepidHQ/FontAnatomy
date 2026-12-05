/* Production gate. Proof fonts may pass the proof checks; only fonts that pass
   all release checks are eligible for a storefront release. */
import * as fontkit from 'fontkit'

export const PROOF_BASIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .-'
export const BASIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,-'
export const PUNCTUATION = "!?&@()[]{}:;'\"“”‘’/\\|+*=<>%$€£¥#~_"
export const LATIN1 = Array.from({ length: 96 }, (_, index) => 0x00A0 + index).map((code) => String.fromCodePoint(code)).join('')
export const RELEASE_MIN_GLYPHS = 260
export const RELEASE_MIN_KERN_PAIRS = 300

function countKernPairs(font) {
  const tables = font.kern?.tables || []
  return tables.reduce((total, table) => {
    const sub = table.subtable
    if (!sub) return total
    return total + (sub.nPairs || Object.keys(sub.pairs || {}).length || 0)
  }, 0)
}

export function analyzeFont(buffer, { release = true } = {}) {
  let font
  const checks = []
  try {
    font = fontkit.create(buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer))
  } catch (error) {
    return {
      valid: false,
      proofEligible: false,
      releaseEligible: false,
      score: 0,
      checks: [{ id: 'valid', label: 'Valid OpenType file', status: 'fail', detail: error.message, severity: 'blocker' }],
      blockers: ['The file is not a valid OpenType font.'],
      missing: { proofBasic: [], basic: [], punctuation: [], latin1: [] },
      glyphs: 0,
      kodepoints: 0,
      kernPairs: 0,
      hasGPOS: false,
      hasGSUB: false,
    }
  }
  const codepoints = new Set(font.characterSet)
  const missingProofBasic = [...PROOF_BASIC].filter((char) => !codepoints.has(char.codePointAt(0)))
  const missingBasic = [...BASIC].filter((char) => !codepoints.has(char.codePointAt(0)))
  const missingPunctuation = [...PUNCTUATION].filter((char) => !codepoints.has(char.codePointAt(0)))
  const missingLatin1 = [...LATIN1].filter((char) => !codepoints.has(char.codePointAt(0)))
  const tables = font.directory?.tables ? Object.keys(font.directory.tables) : []
  const hasGPOS = tables.includes('GPOS')
  const hasGSUB = tables.includes('GSUB')
  const kernPairs = countKernPairs(font)
  const metadata = {
    family: font.familyName || '',
    style: font.subfamilyName || '',
    postUnderline: font.post?.underlinePosition || 0,
    postThickness: font.post?.underlineThickness || 0,
    unitsPerEm: font.unitsPerEm,
    panose: font['OS/2']?.panose || [],
    useTypoMetrics: Boolean(font['OS/2']?.fsSelection?.useTypoMetrics),
  }
  const proof = font.numGlyphs >= 66 && missingProofBasic.length === 0
  const releaseReady = proof &&
    font.numGlyphs >= RELEASE_MIN_GLYPHS &&
    missingPunctuation.length === 0 &&
    missingLatin1.length === 0 &&
    kernPairs >= RELEASE_MIN_KERN_PAIRS &&
    hasGPOS &&
    hasGSUB &&
    metadata.family &&
    metadata.postUnderline !== 0

  checks.push({ id: 'valid', label: 'Valid OpenType file', status: 'pass', detail: `${font.numGlyphs} glyphs`, severity: 'info' })
  checks.push({ id: 'basic', label: 'Basic Latin + . , -', status: missingBasic.length ? 'fail' : 'pass', detail: missingBasic.length ? `${missingBasic.length} missing` : 'complete', severity: 'release' })
  checks.push({ id: 'punctuation', label: 'Production punctuation', status: missingPunctuation.length ? 'fail' : 'pass', detail: missingPunctuation.length ? `${missingPunctuation.length} missing` : 'complete', severity: 'release' })
  checks.push({ id: 'latin1', label: 'Latin-1 accents', status: missingLatin1.length ? 'fail' : 'pass', detail: missingLatin1.length ? `${missingLatin1.length} missing` : 'complete', severity: 'release' })
  checks.push({ id: 'coverage', label: `Release coverage ≥ ${RELEASE_MIN_GLYPHS} glyphs`, status: font.numGlyphs >= RELEASE_MIN_GLYPHS ? 'pass' : 'fail', detail: `${font.numGlyphs} glyphs`, severity: 'release' })
  checks.push({ id: 'kerning', label: `Kerning ≥ ${RELEASE_MIN_KERN_PAIRS} pairs`, status: kernPairs >= RELEASE_MIN_KERN_PAIRS ? 'pass' : 'fail', detail: `${kernPairs} pairs`, severity: 'release' })
  checks.push({ id: 'gpos', label: 'GPOS positioning', status: hasGPOS ? 'pass' : 'fail', detail: hasGPOS ? 'present' : 'missing', severity: 'release' })
  checks.push({ id: 'gsub', label: 'GSUB features', status: hasGSUB ? 'pass' : 'fail', detail: hasGSUB ? 'present' : 'missing', severity: 'release' })
  checks.push({ id: 'metadata', label: 'Underline and metadata', status: metadata.postUnderline !== 0 && metadata.family ? 'pass' : 'fail', detail: metadata.postUnderline === 0 ? 'post underline is 0' : metadata.family, severity: 'release' })

  const blockers = checks.filter((check) => check.status === 'fail' && check.severity === 'release').map((check) => check.label)
  return {
    valid: true,
    proofEligible: proof,
    releaseEligible: release ? releaseReady : false,
    score: releaseReady ? 100 : Math.round((checks.filter((check) => check.status === 'pass').length / checks.length) * 100),
    checks,
    blockers,
    missing: { proofBasic: missingProofBasic, basic: missingBasic, punctuation: missingPunctuation, latin1: missingLatin1 },
    glyphs: font.numGlyphs,
    codepoints: codepoints.size,
    kernPairs,
    hasGPOS,
    hasGSUB,
    metadata,
  }
}
