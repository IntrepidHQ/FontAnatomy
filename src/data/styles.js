import { fontDefaults } from '../data.js'
import { ALL_FONTS } from './packs.js'

const BASE = fontDefaults(ALL_FONTS[0])

const style = (id, group, label, recipe) => ({
  id,
  group,
  label,
  params: { ...BASE, ...recipe, clean: false },
})

export const STYLE_GROUPS = [
  { id: 'serif', label: 'Serif', note: 'Old Style · Transitional · Didone · Slab' },
  { id: 'sans', label: 'Sans Serif', note: 'Humanist · Geometric · Rounded' },
  { id: 'calligraphy', label: 'Calligraphy', note: 'Formal · Informal · Upright' },
  { id: 'appearance', label: 'Appearance', note: 'Stencil · Techno · Blobby' },
  { id: 'feeling', label: 'Feeling', note: 'Business · Calm · Playful' },
  { id: 'seasonal', label: 'Seasonal', note: 'Campaign treatments' },
]

export const STYLES = [
  // Serif
  style('old-style', 'serif', 'Old Style', { serifAxis: 0.72, serifLength: 0.54, serifThickness: 0.44, bracket: 0.58, contrast: 0.52, width: 98, curve: 0.56, terminal: 26, stem: 82 }),
  style('transitional', 'serif', 'Transitional', { serifAxis: 0.82, serifLength: 0.64, serifThickness: 0.36, bracket: 0.28, contrast: 0.72, width: 92, curve: 0.62, terminal: 40, stem: 78 }),
  style('didone', 'serif', 'Didone', { serifAxis: 0.96, serifLength: 0.74, serifThickness: 0.14, bracket: 0.04, contrast: 0.95, width: 80, curve: 0.88, terminal: 62, stem: 68, xHeight: 516 }),
  style('slab', 'serif', 'Slab', { serifAxis: 0.88, serifLength: 0.60, serifThickness: 0.94, bracket: 0.06, contrast: 0.18, width: 104, curve: 0.34, terminal: 6, stem: 84 }),
  style('scotch', 'serif', 'Scotch', { serifAxis: 0.90, serifLength: 0.70, serifThickness: 0.30, bracket: 0.20, contrast: 0.86, width: 88, curve: 0.72, terminal: 52, stem: 74 }),
  style('fatface', 'serif', 'Fatface', { serifAxis: 0.92, serifLength: 0.80, serifThickness: 0.90, bracket: 0.12, contrast: 0.88, width: 108, curve: 0.50, terminal: 20, stem: 92 }),
  style('humanist-serif', 'serif', 'Humanist Serif', { serifAxis: 0.56, serifLength: 0.46, serifThickness: 0.34, bracket: 0.66, contrast: 0.38, width: 100, curve: 0.70, terminal: 22, stem: 84 }),

  // Sans
  style('humanist', 'sans', 'Humanist', { serifAxis: 0, contrast: 0.30, width: 104, curve: 0.68, stem: 84, roundness: 0.20, terminal: 18 }),
  style('geometric', 'sans', 'Geometric', { serifAxis: 0, contrast: 0.08, width: 112, curve: 0.16, stem: 72, terminal: 0 }),
  style('neo-grotesque', 'sans', 'Neo Grotesque', { serifAxis: 0, contrast: 0.16, width: 100, curve: 0.36, stem: 82, terminal: 6 }),
  style('rounded', 'sans', 'Rounded', { serifAxis: 0, contrast: 0.12, width: 106, curve: 0.60, stem: 84, roundness: 0.92, terminal: 8 }),
  style('superellipse', 'sans', 'Superellipse', { serifAxis: 0, contrast: 0.10, width: 108, curve: 1, stem: 78, roundness: 0.14, terminal: 0 }),
  style('grotesque', 'sans', 'Grotesque', { serifAxis: 0, contrast: 0.10, width: 118, curve: 0.22, stem: 86, terminal: 0 }),
  style('glyphic', 'sans', 'Glyphic', { serifAxis: 0.48, serifLength: 0.36, serifThickness: 0.52, bracket: 0.74, contrast: 0.22, width: 100, curve: 0.46, terminal: 32, stem: 82 }),

  // Calligraphy
  style('formal', 'calligraphy', 'Formal', { serifAxis: 0.68, serifLength: 0.50, serifThickness: 0.34, bracket: 0.52, contrast: 0.82, width: 82, curve: 0.74, terminal: 60, slant: 10, stem: 70, xHeight: 516 }),
  style('informal', 'calligraphy', 'Informal', { serifAxis: 0.18, contrast: 0.44, width: 108, curve: 0.82, terminal: 42, slant: 5, stem: 82, roundness: 0.42 }),
  style('upright', 'calligraphy', 'Upright', { serifAxis: 0.42, serifLength: 0.42, serifThickness: 0.30, bracket: 0.62, contrast: 0.70, width: 92, curve: 0.72, terminal: 50, slant: 0, stem: 76 }),
  style('handwritten', 'calligraphy', 'Handwritten', { serifAxis: 0.12, contrast: 0.34, width: 112, curve: 0.92, terminal: 54, slant: 8, stem: 80, roundness: 0.52, xHeight: 500 }),

  // Appearance
  style('stencil', 'appearance', 'Stencil', { serifAxis: 0, contrast: 0.10, width: 102, stem: 82, stencil: 0.92, terminal: 0 }),
  style('techno', 'appearance', 'Techno', { serifAxis: 0, contrast: 0.06, width: 116, curve: 0.06, stem: 78, terminal: 0, roundness: 0.04 }),
  style('blobby', 'appearance', 'Blobby', { serifAxis: 0, contrast: 0.06, width: 120, curve: 1, stem: 96, roundness: 1, terminal: 0 }),
  style('art-deco', 'appearance', 'Art Deco', { serifAxis: 0, contrast: 0.54, width: 104, curve: 0.34, stem: 76, terminal: 0, xHeight: 520 }),
  style('wood-type', 'appearance', 'Wood Type', { serifAxis: 0.82, serifLength: 0.54, serifThickness: 0.98, bracket: 0.04, contrast: 0.18, width: 112, stem: 90, terminal: 0 }),
  style('soft-mono', 'appearance', 'Soft Mono', { serifAxis: 0, contrast: 0.08, width: 104, curve: 0.40, stem: 80, roundness: 0.44, terminal: 3 }),

  // Feeling
  style('business', 'feeling', 'Business', { serifAxis: 0, contrast: 0.16, width: 100, curve: 0.34, stem: 82, terminal: 0 }),
  style('calm', 'feeling', 'Calm', { serifAxis: 0.28, serifLength: 0.38, serifThickness: 0.26, bracket: 0.70, contrast: 0.32, width: 104, curve: 0.74, stem: 80, roundness: 0.24 }),
  style('playful', 'feeling', 'Playful', { serifAxis: 0, contrast: 0.12, width: 116, curve: 0.84, stem: 86, roundness: 0.78, terminal: 10 }),
  style('vintage', 'feeling', 'Vintage', { serifAxis: 0.72, serifLength: 0.52, serifThickness: 0.76, bracket: 0.22, contrast: 0.34, width: 102, curve: 0.52, stem: 86, terminal: 18 }),
  style('futuristic', 'feeling', 'Futuristic', { serifAxis: 0, contrast: 0.05, width: 118, curve: 0.12, stem: 72, terminal: 0, roundness: 0.05 }),

  // Seasonal campaign treatments
  style('lunar', 'seasonal', 'Lunar New Year', { serifAxis: 0.78, serifLength: 0.64, serifThickness: 0.64, bracket: 0.18, contrast: 0.62, width: 104, curve: 0.58, stem: 86, terminal: 30 }),
  style('valentines', 'seasonal', "Valentine's", { serifAxis: 0.30, contrast: 0.66, width: 96, curve: 0.82, terminal: 58, slant: 7, stem: 74, roundness: 0.34 }),
  style('holi', 'seasonal', 'Holi', { serifAxis: 0, contrast: 0.08, width: 120, curve: 1, stem: 94, roundness: 0.92, terminal: 10 }),
  style('diwali', 'seasonal', 'Diwali', { serifAxis: 0.96, serifLength: 0.78, serifThickness: 0.22, bracket: 0.10, contrast: 0.92, width: 86, curve: 0.86, stem: 70, terminal: 56 }),
  style('christmas', 'seasonal', 'Christmas', { serifAxis: 0.62, serifLength: 0.44, serifThickness: 0.40, bracket: 0.62, contrast: 0.44, width: 98, curve: 0.68, stem: 82, terminal: 22 }),
  style('hanukkah', 'seasonal', 'Hanukkah', { serifAxis: 0.46, serifLength: 0.40, serifThickness: 0.34, bracket: 0.58, contrast: 0.70, width: 90, curve: 0.70, stem: 76, slant: 0, terminal: 44 }),
  style('kwanzaa', 'seasonal', 'Kwanzaa', { serifAxis: 0.84, serifLength: 0.56, serifThickness: 0.82, bracket: 0.12, contrast: 0.30, width: 106, curve: 0.44, stem: 88, terminal: 8 }),
]

export const STYLES_BY_ID = Object.fromEntries(STYLES.map((item) => [item.id, item]))
