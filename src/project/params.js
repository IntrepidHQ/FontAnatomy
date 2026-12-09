export const REMIX_PARAMETERS = [
  { id: 'weight', label: 'Weight', group: 'Base', value: 400, min: 100, max: 900, step: 1, decimals: 0 },
  { id: 'thickness', label: 'Thickness', group: 'Base', value: 0, min: 0, max: 80, step: 1, decimals: 0 },
  { id: 'width', label: 'Width', group: 'Base', value: 100, min: 50, max: 150, step: 1, decimals: 0, unit: '%' },
  { id: 'slant', label: 'Slant', group: 'Base', value: 0, min: 0, max: 18, step: 1, decimals: 0, unit: '°' },
  { id: 'xHeight', label: 'X-height', group: 'Metrics', value: 100, min: 70, max: 130, step: 1, decimals: 0, unit: '%' },
  { id: 'capHeight', label: 'Cap height', group: 'Metrics', value: 100, min: 80, max: 120, step: 1, decimals: 0, unit: '%' },
  { id: 'baseline', label: 'Baseline shift', group: 'Metrics', value: 0, min: -50, max: 50, step: 1, decimals: 0 },
  { id: 'serifLength', label: 'Serif length', group: 'Serif', value: 0, min: 0, max: 100, step: 1, decimals: 0 },
  { id: 'serifThickness', label: 'Serif thickness', group: 'Serif', value: 0, min: 0, max: 100, step: 1, decimals: 0 },
  { id: 'serifs', label: 'Add serifs', group: 'Serif', value: 0, min: 0, max: 100, step: 1, decimals: 0, help: 'Unions slab feet and top serifs onto a sans outline. Native serif bases are protected, so serifs are never doubled.' },
  { id: 'contrast', label: 'Contrast', group: 'Serif', value: 0, min: 0, max: 100, step: 1, decimals: 0 },
  { id: 'curve', label: 'Curve tension', group: 'Detail', value: 0, min: 0, max: 100, step: 1, decimals: 0, help: 'Pulls control points and bends curved contours. Strongest on O, S, C, G.' },
  { id: 'roundness', label: 'Roundness', group: 'Detail', value: 0, min: 0, max: 100, step: 1, decimals: 0, help: 'Adds a round-join outline offset, visibly rounding every corner.' },
  { id: 'jitter', label: 'Jitter', group: 'Detail', value: 0, min: 0, max: 100, step: 1, decimals: 0 },
  { id: 'seed', label: 'Random seed', group: 'Detail', value: 7, min: 0, max: 99, step: 1, decimals: 0, help: 'Selects the jitter pattern. Raise Jitter to make seed changes visible.' },
  { id: 'tracking', label: 'Tracking', group: 'Spacing', value: 0, min: -0.05, max: 0.1, step: 0.005, decimals: 3, unit: 'em' },
  { id: 'fxTarget', label: 'FX target', group: 'FX', type: 'select', value: 'stroke', options: [['stroke', 'Stroke'], ['outline', 'Outline'], ['counter', 'Counter']], help: 'Choose the part of the glyph the FX stack acts on.' },
  { id: 'squeezeX', label: 'Squeeze X', group: 'FX', value: 100, min: 40, max: 160, step: 1, decimals: 0, unit: '%', help: 'Narrows or widens the glyph on the horizontal axis. This changes vertical-stem thickness and the thick/thin relationship.' },
  { id: 'squeezeY', label: 'Squeeze Y', group: 'FX', value: 100, min: 60, max: 140, step: 1, decimals: 0, unit: '%', help: 'Compresses or stretches the vertical axis from the baseline. This changes horizontal-stroke thickness and curve stress.' },
  { id: 'bloat', label: 'Bloat', group: 'FX', value: 0, min: 0, max: 40, step: 1, decimals: 0, help: 'Expands the outline with a round offset. Useful for a softer, heavier optical weight without changing the skeleton.' },
  { id: 'extrudeDepth', label: 'Extrude depth', group: 'FX', value: 0, min: 0, max: 80, step: 1, decimals: 0, help: 'Builds a solid 3D extrusion by unioning stepped copies of the outline.' },
  { id: 'extrudeAngle', label: 'Extrude angle', group: 'FX', value: 45, min: 0, max: 360, step: 1, decimals: 0, unit: '°' },
  { id: 'wordSpace', label: 'Word space', group: 'Spacing', value: 0, min: -0.05, max: 0.2, step: 0.005, decimals: 3, unit: 'em' },
  { id: 'sidebearing', label: 'Sidebearing', group: 'Spacing', value: 0, min: -0.05, max: 0.1, step: 0.005, decimals: 3, unit: 'em' },
]

export const REMIX_GROUPS = ['Base', 'Metrics', 'Serif', 'Detail', 'FX', 'Spacing']

export const DEFAULT_REMIX_PARAMS = {
  ...Object.fromEntries(REMIX_PARAMETERS.map((param) => [param.id, param.value])),
}

export const REMIX_PRESETS = [
  {
    id: 'kessel',
    label: 'Funnel Display',
    baseId: 'funnel-display',
    name: 'Funnel Display Study',
    params: { weight: 400, thickness: 22, width: 96, slant: 0, serifLength: 0, serifThickness: 0, contrast: 0, curve: 0, roundness: 0, tracking: 0 },
  },
  {
    id: 'vellum',
    label: 'Instrument Serif',
    baseId: 'instrument-serif',
    name: 'Instrument Serif Study',
    params: { weight: 400, thickness: 12, width: 102, slant: 0, serifLength: 40, serifThickness: 26, contrast: 18, curve: 10, roundness: 0, tracking: 0 },
  },
  {
    id: 'quarto',
    label: 'Bodoni Moda',
    baseId: 'bodoni-moda',
    name: 'Bodoni Moda Study',
    params: { weight: 400, thickness: 16, width: 86, slant: 0, serifLength: 36, serifThickness: 22, contrast: 26, curve: 16, roundness: 0, tracking: 0 },
  },
  {
    id: 'miel',
    label: 'Nunito Sans',
    baseId: 'nunito-sans',
    name: 'Nunito Sans Study',
    params: { weight: 400, thickness: 18, width: 104, slant: 0, serifLength: 0, serifThickness: 0, contrast: 0, curve: 0, roundness: 24, tracking: 0 },
  },
]

export function cleanName(value) {
  return String(value || '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').replace(/\s+/g, ' ').slice(0, 40)
}

export function createProject(patch = {}) {
  return {
    id: `project-${Date.now()}`,
    name: 'Funnel Display Study',
    baseId: 'funnel-display',
    params: { ...DEFAULT_REMIX_PARAMS },
    familyName: '',
    styleName: 'Regular',
    glyphEdits: {},
    kerning: {},
    merge: null,
    versions: [],
    updatedAt: new Date().toISOString(),
    ...patch,
  }
}
