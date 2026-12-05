import { BASE_BY_ID } from '../engine/base-fonts.js'
import { REMIX_PARAMETERS } from './params.js'

const VOICE_BASE = {
  editorial: { baseId: 'bodoni-moda', label: 'Editorial' },
  technical: { baseId: 'funnel-display', label: 'Technical' },
  warm: { baseId: 'nunito-sans', label: 'Warm' },
}

const clampParam = (id, value) => {
  const meta = REMIX_PARAMETERS.find((entry) => entry.id === id)
  if (!meta) return value
  return Math.min(meta.max, Math.max(meta.min, Number(value)))
}

export function dnaToProject(dna = {}) {
  const voice = VOICE_BASE[dna.voice] || VOICE_BASE.editorial
  const base = BASE_BY_ID[voice.baseId]
  const x = Math.min(1, Math.max(0, Number(dna.tension?.x ?? 0.55)))
  const y = Math.min(1, Math.max(0, Number(dna.tension?.y ?? 0.55)))
  const serifLength = Math.min(1, Math.max(0, Number(dna.serifLength ?? 0.5)))
  const bracket = Math.min(1, Math.max(0, Number(dna.bracket ?? 0.35)))
  const isSerif = base?.kind === 'serif'
  const params = {
    weight: voice.label === 'Warm' ? 600 : voice.label === 'Editorial' ? 500 : 400,
    thickness: Math.round(3 + (1 - y) * 8),
    width: Math.round(88 + x * 18),
    slant: voice.label === 'Editorial' ? 2 : 0,
    xHeight: Math.round(94 + x * 10),
    capHeight: 100,
    baseline: 0,
    serifLength: isSerif ? Math.round(22 + x * 46) : Math.round(x * 24),
    serifThickness: Math.round(12 + bracket * 42),
    serifs: isSerif ? 0 : Math.round(Math.max(0, x - 0.18) * 82),
    contrast: Math.round(y * 58),
    curve: Math.round(x * 26 + bracket * 18),
    roundness: Math.round(bracket * 24),
    jitter: 0,
    seed: 7,
    tracking: Number((-0.008 + (1 - x) * 0.018).toFixed(3)),
    sidebearing: 0.012,
  }
  for (const key of Object.keys(params)) params[key] = clampParam(key, params[key])
  return {
    baseId: voice.baseId,
    name: `${voice.label} Study`,
    params,
    source: 'dna',
  }
}

export function readPendingDna() {
  try {
    const raw = window.localStorage.getItem('craydl-dna')
    if (!raw) return null
    const dna = JSON.parse(raw)
    if (!dna || dna.appliedToProject) return null
    return dna
  } catch {
    return null
  }
}
