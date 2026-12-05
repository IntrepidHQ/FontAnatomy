import { FONTS, PRICE } from '../data.js'

const civicFonts = [
  {
    id: 'marrowfield', num: '01', name: 'Marrowfield', desc: 'Inter base · humanist sans',
    baseId: 'inter',
    remix: {"weight":450,"thickness":8,"width":102,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Marrowfield'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.22, contrast: 0.30, width: 104, tracking: '-0.02em',
    defaults: { serifLength: 0.42, serifThickness: 0.30, bracket: 0.62, stem: 84, curve: 0.62, xHeight: 508, terminal: 14, sidebearing: 0.035 },
  },
  {
    id: 'tramline', num: '02', name: 'Tramline', desc: 'Anybody base · wide grotesque',
    baseId: 'anybody',
    remix: {"weight":400,"thickness":6,"width":112,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Tramline'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.04, contrast: 0.16, width: 114, tracking: '-0.025em',
    defaults: { serifLength: 0.20, serifThickness: 0.10, bracket: 0.08, stem: 72, curve: 0.16, xHeight: 512, terminal: 0, sidebearing: 0.02 },
  },
  {
    id: 'bulletin', num: '03', name: 'Bulletin', desc: 'Bodoni base · editorial serif',
    baseId: 'bodoni-moda',
    remix: {"weight":400,"thickness":10,"width":84,"slant":0,"serifLength":28,"serifThickness":16,"contrast":22,"curve":10,"roundness":0},
    family: "'Craydl Bulletin'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.86, contrast: 0.84, width: 86, tracking: '-0.03em',
    defaults: { serifLength: 0.78, serifThickness: 0.50, bracket: 0.22, stem: 70, curve: 0.78, xHeight: 518, terminal: 54, sidebearing: 0.02 },
  },
  {
    id: 'kiosk', num: '04', name: 'Kiosk', desc: 'Syne base · wide display',
    baseId: 'syne',
    remix: {"weight":700,"thickness":8,"width":128,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Kiosk'", style: 'normal', weight: 700, stretch: 'normal',
    serif: 0.38, contrast: 0.42, width: 140, tracking: '-0.04em',
    defaults: { serifLength: 0.34, serifThickness: 0.56, bracket: 0.48, stem: 94, curve: 0.58, xHeight: 512, terminal: 24, sidebearing: 0.05 },
  },
  {
    id: 'siren', num: '05', name: 'Siren', desc: 'Funnel base · slanted display',
    baseId: 'funnel-display',
    remix: {"weight":500,"thickness":12,"width":92,"slant":8,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Siren'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.64, contrast: 0.68, width: 94, tracking: '-0.025em',
    defaults: { serifLength: 0.66, serifThickness: 0.40, bracket: 0.28, stem: 76, curve: 0.50, xHeight: 510, terminal: 48, slant: 10 },
  },
  {
    id: 'relay', num: '06', name: 'Relay', desc: 'Inter base · compact sans',
    baseId: 'inter',
    remix: {"weight":450,"thickness":6,"width":78,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Relay'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.10, contrast: 0.22, width: 76, tracking: '-0.02em',
    defaults: { serifLength: 0.28, serifThickness: 0.18, bracket: 0.12, stem: 82, curve: 0.34, xHeight: 510, terminal: 8, sidebearing: 0.015 },
  },
]

const fieldFonts = [
  {
    id: 'cairn', num: '01', name: 'Cairn', desc: 'Instrument base · slab humanist',
    baseId: 'instrument-serif',
    remix: {"weight":400,"thickness":18,"width":98,"slant":0,"serifLength":30,"serifThickness":26,"contrast":12,"curve":8,"roundness":0},
    family: "'Craydl Cairn'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.70, contrast: 0.35, width: 98, tracking: '-0.025em',
    defaults: { serifLength: 0.46, serifThickness: 0.78, bracket: 0.12, stem: 86, curve: 0.55, xHeight: 510, terminal: 20, sidebearing: 0.03 },
  },
  {
    id: 'fathom', num: '02', name: 'Fathom', desc: 'Bodoni base · condensed serif',
    baseId: 'bodoni-moda',
    remix: {"weight":400,"thickness":8,"width":64,"slant":0,"serifLength":24,"serifThickness":14,"contrast":24,"curve":10,"roundness":0},
    family: "'Craydl Fathom'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.82, contrast: 0.80, width: 64, tracking: '-0.035em',
    defaults: { serifLength: 0.80, serifThickness: 0.35, bracket: 0.34, stem: 72, curve: 0.80, xHeight: 514, terminal: 48, sidebearing: 0.015 },
  },
  {
    id: 'larkspur', num: '03', name: 'Larkspur', desc: 'Nunito base · rounded sans',
    baseId: 'nunito-sans',
    remix: {"weight":400,"thickness":8,"width":106,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":44},
    family: "'Craydl Larkspur'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.12, contrast: 0.24, width: 106, tracking: '-0.02em',
    defaults: { serifLength: 0.22, serifThickness: 0.12, bracket: 0.80, stem: 80, curve: 0.82, xHeight: 508, terminal: 18, sidebearing: 0.04 },
  },
  {
    id: 'quarry', num: '04', name: 'Quarry', desc: 'Anybody base · heavy grotesque',
    baseId: 'anybody',
    remix: {"weight":760,"thickness":12,"width":120,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Quarry'", style: 'normal', weight: 700, stretch: 'normal',
    serif: 0.02, contrast: 0.12, width: 122, tracking: '-0.04em',
    defaults: { serifLength: 0.40, serifThickness: 0.10, bracket: 0.05, stem: 96, curve: 0.12, xHeight: 514, terminal: 0, sidebearing: 0.05 },
  },
  {
    id: 'drift', num: '05', name: 'Drift', desc: 'Instrument base · slanted serif',
    baseId: 'instrument-serif',
    remix: {"weight":400,"thickness":12,"width":88,"slant":6,"serifLength":32,"serifThickness":20,"contrast":14,"curve":8,"roundness":0},
    family: "'Craydl Drift'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.72, contrast: 0.64, width: 88, tracking: '-0.03em',
    defaults: { serifLength: 0.62, serifThickness: 0.44, bracket: 0.30, stem: 78, curve: 0.60, xHeight: 510, terminal: 42, slant: 8 },
  },
  {
    id: 'mossbank', num: '06', name: 'Mossbank', desc: 'Bricolage base · low-contrast hybrid',
    baseId: 'bricolage-grotesque',
    remix: {"weight":450,"thickness":8,"width":100,"slant":0,"serifLength":0,"serifThickness":0,"contrast":0,"curve":0,"roundness":0},
    family: "'Craydl Mossbank'", style: 'normal', weight: 400, stretch: 'normal',
    serif: 0.30, contrast: 0.36, width: 100, tracking: '-0.025em',
    defaults: { serifLength: 0.52, serifThickness: 0.30, bracket: 0.48, stem: 84, curve: 0.70, xHeight: 510, terminal: 16, sidebearing: 0.03 },
  },
]

export const PACKS = [
  {
    id: 'founding',
    num: '01',
    name: 'Founding Pack',
    short: 'Founding',
    tagline: 'One skeleton, six voices',
    description: 'The first release: six Craydl remixes of open-source bases — Funnel, Instrument, Syne, Bodoni, Nunito and Anybody — with 36 planned static styles.',
    edition: 'Remix proof release — 100 packs',
    price: PRICE,
    sold: 37,
    cap: 100,
    fonts: FONTS,
    zip: 'Craydl-Founding-Proof-Pack-BETA.zip',
    accent: '01',
  },
  {
    id: 'civic-index',
    num: '02',
    name: 'Civic Index',
    short: 'Civic',
    tagline: 'A second alphabet for public life',
    description: 'Six Craydl remixes for signs, ballots, wayfinding and the printed civic page — built from Inter, Anybody, Bodoni, Syne and Funnel bases.',
    edition: 'Remix proof release — numbered edition',
    price: PRICE,
    sold: 14,
    cap: 100,
    fonts: civicFonts,
    zip: 'Craydl-Civic-Index-Proof-Pack-BETA.zip',
    accent: '02',
  },
  {
    id: 'field-notes',
    num: '03',
    name: 'Field Notes',
    short: 'Field',
    tagline: 'A third alphabet for the margins',
    description: 'Six Craydl remixes for notebooks, reports and the field — drawn from Instrument Serif, Bodoni, Nunito, Anybody and Bricolage bases.',
    edition: 'Remix proof release — numbered edition',
    price: PRICE,
    sold: 6,
    cap: 100,
    fonts: fieldFonts,
    zip: 'Craydl-Field-Notes-Proof-Pack-BETA.zip',
    accent: '03',
  },
]

export const ALL_FONTS = PACKS.flatMap((pack) => pack.fonts.map((font) => ({ ...font, packId: pack.id, packName: pack.name })))

export function getPack(id) {
  return PACKS.find((pack) => pack.id === id) || PACKS[0]
}

export function getPackFont(packId, fontId) {
  const pack = getPack(packId)
  return pack.fonts.find((font) => font.id === fontId) || pack.fonts[0]
}
