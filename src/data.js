export const PRICE = 35
export const CAP = 100
export const SOLD = 37
export const BUYER_NUMBER = 38
export const WOFF_BUDGET = 250

export const FONTS = [
  {
    id: 'kessel',
    num: '01',
    name: 'Funnel Display',
    desc: 'Funnel base · display sans',
    baseId: 'funnel-display',
    remix: {"weight":500,"thickness":18,"width":98,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    cleanSerif: true,
    family: 'Funnel Display',
    style: 'normal',
    weight: 400,
    serif: 0.74,
    contrast: 0.62,
    width: 96,
    stretch: 'normal',
    tracking: '-0.035em',
  },
  {
    id: 'vellum',
    num: '02',
    name: 'Instrument Serif',
    desc: 'Instrument base · serif remix',
    baseId: 'instrument-serif',
    remix: {"weight":400,"thickness":14,"width":101,"slant":0,"serifLength":42,"serifThickness":22,"contrast":16,"curve":8,"roundness":0},
    cleanSerif: false,
    family: 'Instrument Serif',
    style: 'normal',
    weight: 500,
    serif: 0.28,
    contrast: 0.41,
    width: 118,
    stretch: 'normal',
    tracking: '-0.025em',
  },
  {
    id: 'corso',
    num: '03',
    name: 'Syne',
    desc: 'Syne base · wide grotesque',
    baseId: 'syne',
    remix: {"weight":720,"thickness":10,"width":112,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    cleanSerif: false,
    family: 'Syne',
    style: 'normal',
    weight: 800,
    serif: 0.12,
    contrast: 0.18,
    width: 132,
    stretch: 'normal',
    tracking: '-0.045em',
  },
  {
    id: 'quarto',
    num: '04',
    name: 'Bodoni Moda',
    desc: 'Bodoni base · condensed serif',
    baseId: 'bodoni-moda',
    remix: {"weight":400,"thickness":14,"width":88,"slant":0,"serifLength":30,"serifThickness":18,"contrast":20,"curve":8,"roundness":0},
    cleanSerif: true,
    family: 'Bodoni Moda',
    style: 'normal',
    weight: 500,
    serif: 0.66,
    contrast: 0.55,
    width: 62,
    stretch: 'normal',
    tracking: '-0.045em',
  },
  {
    id: 'miel',
    num: '05',
    name: 'Nunito Sans',
    desc: 'Nunito base · humanist sans',
    baseId: 'nunito-sans',
    remix: {"weight":500,"thickness":12,"width":104,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":24},
    cleanSerif: false,
    family: 'Nunito Sans',
    style: 'normal',
    weight: 800,
    serif: 0.22,
    contrast: 0.3,
    width: 104,
    stretch: 'normal',
    tracking: '-0.03em',
  },
  {
    id: 'vantage',
    num: '06',
    name: 'Anybody',
    desc: 'Anybody base · slanted display',
    baseId: 'anybody',
    remix: {"weight":700,"thickness":8,"width":90,"slant":8,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    cleanSerif: false,
    family: 'Anybody',
    style: 'italic',
    weight: 800,
    serif: 0.58,
    contrast: 0.7,
    width: 88,
    stretch: 'normal',
    tracking: '-0.035em',
  },
]

export function fontDefaults(font) {
  return {
    serifAxis: font.id === 'kessel' ? 0.62 : font.serif,
    serifLength: 0.58,
    serifThickness: 0.42,
    bracket: 0.34,
    stem: 78,
    contrast: font.id === 'kessel' ? 0.74 : font.contrast,
    width: font.width,
    curve: 0.42,
    xHeight: 512,
    terminal: 38,
    slant: font.style === 'italic' ? 8 : 0,
    tracking: 0,
    sidebearing: 0.02,
    kerning: 'auto',
    clean: font.clean !== false,
    cleanSerif: Boolean(font.cleanSerif),
    roundness: 0,
    stencil: 0,
    ...font.defaults,
  }
}

export const STYLES = [
  { id: 'light', label: 'Light', weight: 300, italic: false },
  { id: 'light-italic', label: 'Light Italic', weight: 300, italic: true },
  { id: 'regular', label: 'Regular', weight: 400, italic: false },
  { id: 'italic', label: 'Italic', weight: 400, italic: true },
  { id: 'bold', label: 'Bold', weight: 700, italic: false },
  { id: 'bold-italic', label: 'Bold Italic', weight: 700, italic: true },
]

export const DECK_PARAMETERS = [
  { id: 'serifAxis', label: 'Serif axis', group: 'Structure', value: 0.62, min: 0, max: 1, step: 0.01, decimals: 2 },
  { id: 'serifLength', label: 'Serif length', group: 'Structure', value: 0.58, min: 0, max: 1, step: 0.01, decimals: 2, unit: 'em' },
  { id: 'serifThickness', label: 'Serif thickness', group: 'Structure', value: 0.42, min: 0, max: 1, step: 0.01, decimals: 2 },
  { id: 'bracket', label: 'Bracket / flare', group: 'Structure', value: 0.34, min: 0, max: 1, step: 0.01, decimals: 2 },
  { id: 'stem', label: 'Stem weight', group: 'Stroke', value: 78, min: 0, max: 100, step: 1, decimals: 0 },
  { id: 'contrast', label: 'Contrast', group: 'Stroke', value: 0.74, min: 0, max: 1, step: 0.01, decimals: 2 },
  { id: 'width', label: 'Width', group: 'Stroke', value: 96, min: 50, max: 150, step: 1, decimals: 0, unit: '%' },
  { id: 'curve', label: 'Curve tension', group: 'Detail', value: 0.42, min: 0, max: 1, step: 0.01, decimals: 2 },
  { id: 'xHeight', label: 'X-height', group: 'Detail', value: 512, min: 500, max: 520, step: 1, decimals: 0 },
  { id: 'terminal', label: 'Terminal angle', group: 'Detail', value: 38, min: -30, max: 60, step: 1, decimals: 0, unit: '°' },
  { id: 'slant', label: 'Slant', group: 'Detail', value: 0, min: 0, max: 14, step: 1, decimals: 0, unit: '°' },
  { id: 'tracking', label: 'Tracking', group: 'Spacing', value: 0, min: -0.05, max: 0.1, step: 0.005, decimals: 3, unit: 'em' },
  { id: 'sidebearing', label: 'Sidebearing bias', group: 'Spacing', value: 0.02, min: -0.1, max: 0.1, step: 0.01, decimals: 2 },
  { id: 'kerning', label: 'Kerning', group: 'Spacing', value: 'auto', type: 'select' },
]

export const GLYPH_SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmn'.split('')

export const GLYPH_METRICS = {
  R: { advance: 612, lsb: 78, rsb: 92, contours: 4, points: 38, on: 22, off: 16, extremes: 8 },
  default: { advance: 596, lsb: 68, rsb: 84, contours: 3, points: 32, on: 19, off: 13, extremes: 6 },
}

export const GLYPH_MAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.'.split('')
export const GLYPH_COUNTS = [
  ['UPPERCASE', 26],
  ['LOWERCASE', 26],
  ['FIGURES', 10],
  ['PUNCTUATION', 3],
]

export const OPEN_TYPE_FEATURES = [
  { id: 'liga', tag: 'liga', label: 'standard ligatures', on: true },
  { id: 'tnum', tag: 'tnum', label: 'tabular figures', on: true },
  { id: 'case', tag: 'case', label: 'case alternates', on: true },
  { id: 'frac', tag: 'frac', label: 'fractions', on: false },
  { id: 'sups', tag: 'sups', label: 'superiors', on: false },
  { id: 'smcp', tag: 'smcp', label: 'small caps — where drawn', on: false },
]

export const EFFECT_DEFS = [
  { id: 'glitch', name: 'Glitch', intensity: 0.35, seed: 4417 },
  { id: 'pixel', name: '8-Bit Pixel', intensity: 0.5, seed: 4417 },
  { id: 'stamp', name: 'Rubber Stamp', intensity: 0.4, seed: 4417 },
  { id: 'dryInk', name: 'Dry Ink Press', intensity: 0.62, seed: 4417 },
  { id: 'letterpress', name: 'Letterpress', intensity: 0.3, seed: 4417 },
]

export const DRY_INK_PARAMS = [
  { id: 'speckle', label: 'Speckle', value: 0.48, min: 0, max: 1, step: 0.01 },
  { id: 'streaks', label: 'Drag streaks', value: 0.26, min: 0, max: 1, step: 0.01 },
  { id: 'coverage', label: 'Coverage', value: 0.71, min: 0, max: 1, step: 0.01 },
  { id: 'worn', label: 'Worn edges', value: 0.34, min: 0, max: 1, step: 0.01 },
  { id: 'halftone', label: 'Halftone edge', value: 0.22, min: 0, max: 1, step: 0.01 },
  { id: 'misregistration', label: 'Misregistration', value: 0.04, min: 0, max: 0.2, step: 0.01, unit: 'mm' },
]

export const PACK_INCLUDED = [
  'Proof Pack Beta — six single-weight proof OTFs delivered now',
  'Production family — planned, not included',
  'Variable roman and italic — planned, not included',
  'WOFF2 web kit — not included',
  'Beta licence — production licence planned',
  'Install guide',
  'Fontbakery + OTS release QA — blocked until production',
  'Remix outlines — OFL bases renamed and modified; attribution travels with the proof',
]

export const PRODUCTION_DETAILS = [
  ['UNITS PER EM', '1,000'],
  ['GLYPHS PER STYLE', 'about 420'],
  ['CAP / X-HEIGHT', '700 / 500–520'],
  ['ASCENDER / DESCENDER', '750 / −250'],
  ['KERNING', 'pairs + class kerning'],
  ['HINTING', 'hinted TTF'],
  ['VARIABLE EXPORT', 'weight, width, italic'],
]

export const TESTER_DEFAULTS = {
  text: 'A typeface with a point of view',
  size: 96,
  tracking: 0,
  leading: 1.05,
  theme: 'light',
}

export function money(value = PRICE) {
  return `$${value.toFixed(0)}`
}

export function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}
