// Matrix font registry — the font picker.
//
// The matrix works like a color picker: every point on it is a font.
// Axes (chosen Dec 8, replacing the old same-width vertical axis):
//   horizontal: Simple (x=0) <-> Fancy (x=1)
//   vertical:   Calm (y=0, top) <-> Loud (y=1, bottom)
// Labels and coordinates are data, so either axis can be renamed or
// re-weighted without touching the picker code.
//
// Each entry maps one real Google Font (a BASE_FONTS id, so the picked
// font is a complete, renderable, exportable base) to one (x, y) point.
// Dragging the dot picks the nearest font by Euclidean distance.
//
// To scale: add entries. Nothing else changes — nearest() is data-driven,
// the matrix renders a dot per entry, and the Base strip grows from
// BASE_FONTS. 24 fonts now; the same shape carries 64, then 128.
// Categories use the Nov 21 reference taxonomy (Sans Serif, Serif,
// Calligraphy, Appearance, Seasonal, Technology, Feeling).

export const MATRIX_AXES = {
  x: { min: 'Simple', max: 'Fancy' },
  y: { min: 'Calm', max: 'Loud' },
}

export const MATRIX_FONTS = [
  // House bases (already in BASE_FONTS).
  { id: 'inter', name: 'Inter', x: 0.10, y: 0.15, categories: ['Sans Serif', 'Humanist', 'Business', 'Calm'] },
  { id: 'funnel-display', name: 'Funnel Display', x: 0.28, y: 0.30, categories: ['Sans Serif', 'Geometric'] },
  { id: 'nunito-sans', name: 'Nunito Sans', x: 0.22, y: 0.45, categories: ['Sans Serif', 'Rounded', 'Calm'] },
  { id: 'anybody', name: 'Anybody', x: 0.38, y: 0.55, categories: ['Sans Serif', 'Grotesque', 'Variable'] },
  { id: 'bricolage-grotesque', name: 'Bricolage Grotesque', x: 0.42, y: 0.35, categories: ['Sans Serif', 'Grotesque', 'Playful'] },
  { id: 'syne', name: 'Syne', x: 0.55, y: 0.70, categories: ['Sans Serif', 'Geometric', 'Futuristic'] },
  { id: 'instrument-serif', name: 'Instrument Serif', x: 0.62, y: 0.25, categories: ['Serif', 'Transitional', 'Sophisticated'] },
  { id: 'bodoni-moda', name: 'Bodoni Moda', x: 0.82, y: 0.30, categories: ['Serif', 'Didone', 'Fancy'] },
  { id: 'libre-baskerville', name: 'Libre Baskerville', x: 0.90, y: 0.20, categories: ['Serif', 'Old Style'] },
  // New Google Fonts (added Dec 8 for the picker).
  { id: 'roboto', name: 'Roboto', x: 0.08, y: 0.35, categories: ['Sans Serif', 'Neo Grotesque', 'Business'] },
  { id: 'open-sans', name: 'Open Sans', x: 0.12, y: 0.55, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'montserrat', name: 'Montserrat', x: 0.28, y: 0.66, categories: ['Sans Serif', 'Geometric', 'Business'] },
  { id: 'oswald', name: 'Oswald', x: 0.32, y: 0.78, categories: ['Sans Serif', 'Grotesque', 'Loud'] },
  { id: 'archivo-black', name: 'Archivo Black', x: 0.18, y: 0.88, categories: ['Sans Serif', 'Loud'] },
  { id: 'anton', name: 'Anton', x: 0.42, y: 0.92, categories: ['Sans Serif', 'Loud'] },
  { id: 'playfair-display', name: 'Playfair Display', x: 0.72, y: 0.35, categories: ['Serif', 'Transitional', 'Fancy', 'Sophisticated'] },
  { id: 'eb-garamond', name: 'EB Garamond', x: 0.68, y: 0.12, categories: ['Serif', 'Old Style', 'Calm'] },
  { id: 'cormorant-garamond', name: 'Cormorant Garamond', x: 0.78, y: 0.18, categories: ['Serif', 'Fancy'] },
  { id: 'lora', name: 'Lora', x: 0.70, y: 0.50, categories: ['Serif', 'Calm'] },
  { id: 'abril-fatface', name: 'Abril Fatface', x: 0.88, y: 0.75, categories: ['Serif', 'Fatface', 'Loud', 'Fancy'] },
  { id: 'dancing-script', name: 'Dancing Script', x: 0.65, y: 0.62, categories: ['Calligraphy', 'Handwritten', 'Informal', 'Playful', 'Happy'] },
  { id: 'pacifico', name: 'Pacifico', x: 0.52, y: 0.85, categories: ['Calligraphy', 'Informal', 'Playful', 'Happy'] },
  { id: 'caveat', name: 'Caveat', x: 0.45, y: 0.70, categories: ['Calligraphy', 'Handwritten', 'Happy'] },
  { id: 'creepster', name: 'Creepster', x: 0.95, y: 0.95, categories: ['Appearance', 'Halloween', 'Loud'] },
  // Matrix expansion (Job 4, Dec 9): 40 more Google Fonts, 24 → 64.
  { id: 'source-sans-3', name: 'Source Sans 3', x: 0.06, y: 0.05, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'lato', name: 'Lato', x: 0.19, y: 0.07, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'pt-sans', name: 'PT Sans', x: 0.31, y: 0.05, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'merriweather', name: 'Merriweather', x: 0.44, y: 0.08, categories: ['Serif', 'Old Style', 'Calm'] },
  { id: 'crimson-pro', name: 'Crimson Pro', x: 0.56, y: 0.05, categories: ['Serif', 'Old Style', 'Calm'] },
  { id: 'spectral', name: 'Spectral', x: 0.81, y: 0.07, categories: ['Serif', 'Calm', 'Sophisticated'] },
  { id: 'cinzel', name: 'Cinzel', x: 0.94, y: 0.06, categories: ['Serif', 'Fancy', 'Sophisticated'] },
  { id: 'karla', name: 'Karla', x: 0.18, y: 0.19, categories: ['Sans Serif', 'Grotesque', 'Calm'] },
  { id: 'fira-sans', name: 'Fira Sans', x: 0.32, y: 0.18, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'bitter', name: 'Bitter', x: 0.44, y: 0.20, categories: ['Serif', 'Slab', 'Calm'] },
  { id: 'fraunces', name: 'Fraunces', x: 0.70, y: 0.22, categories: ['Serif', 'Old Style', 'Fancy'] },
  { id: 'barlow', name: 'Barlow', x: 0.19, y: 0.32, categories: ['Sans Serif', 'Grotesque', 'Calm'] },
  { id: 'zilla-slab', name: 'Zilla Slab', x: 0.56, y: 0.33, categories: ['Serif', 'Slab'] },
  { id: 'dm-serif-display', name: 'DM Serif Display', x: 0.94, y: 0.31, categories: ['Serif', 'Fancy', 'Sophisticated'] },
  { id: 'heebo', name: 'Heebo', x: 0.06, y: 0.45, categories: ['Sans Serif', 'Grotesque'] },
  { id: 'cabin', name: 'Cabin', x: 0.31, y: 0.43, categories: ['Sans Serif', 'Humanist', 'Calm'] },
  { id: 'arvo', name: 'Arvo', x: 0.56, y: 0.44, categories: ['Serif', 'Slab'] },
  { id: 'newsreader', name: 'Newsreader', x: 0.82, y: 0.44, categories: ['Serif', 'Calm'] },
  { id: 'libre-caslon-text', name: 'Libre Caslon Text', x: 0.94, y: 0.46, categories: ['Serif', 'Old Style', 'Calm'] },
  { id: 'rubik', name: 'Rubik', x: 0.20, y: 0.58, categories: ['Sans Serif', 'Rounded', 'Playful'] },
  { id: 'quicksand', name: 'Quicksand', x: 0.30, y: 0.53, categories: ['Sans Serif', 'Geometric', 'Rounded'] },
  { id: 'sora', name: 'Sora', x: 0.56, y: 0.57, categories: ['Sans Serif', 'Geometric'] },
  { id: 'space-grotesk', name: 'Space Grotesk', x: 0.82, y: 0.55, categories: ['Sans Serif', 'Grotesque', 'Technology'] },
  { id: 'marcellus', name: 'Marcellus', x: 0.94, y: 0.57, categories: ['Serif', 'Fancy', 'Sophisticated'] },
  { id: 'comfortaa', name: 'Comfortaa', x: 0.06, y: 0.69, categories: ['Sans Serif', 'Rounded', 'Playful'] },
  { id: 'varela-round', name: 'Varela Round', x: 0.19, y: 0.68, categories: ['Sans Serif', 'Rounded', 'Calm'] },
  { id: 'great-vibes', name: 'Great Vibes', x: 0.72, y: 0.70, categories: ['Calligraphy', 'Fancy', 'Sophisticated'] },
  { id: 'sacramento', name: 'Sacramento', x: 0.81, y: 0.69, categories: ['Calligraphy', 'Handwritten', 'Calm'] },
  { id: 'fredoka', name: 'Fredoka', x: 0.06, y: 0.82, categories: ['Sans Serif', 'Rounded', 'Playful', 'Loud'] },
  { id: 'baloo-2', name: 'Baloo 2', x: 0.19, y: 0.81, categories: ['Sans Serif', 'Rounded', 'Playful', 'Loud'] },
  { id: 'bebas-neue', name: 'Bebas Neue', x: 0.44, y: 0.81, categories: ['Sans Serif', 'Grotesque', 'Loud'] },
  { id: 'lobster', name: 'Lobster', x: 0.69, y: 0.82, categories: ['Calligraphy', 'Playful', 'Loud'] },
  { id: 'rye', name: 'Rye', x: 0.94, y: 0.82, categories: ['Appearance', 'Loud', 'Fancy'] },
  { id: 'titan-one', name: 'Titan One', x: 0.06, y: 0.94, categories: ['Sans Serif', 'Loud', 'Playful'] },
  { id: 'alfa-slab-one', name: 'Alfa Slab One', x: 0.31, y: 0.94, categories: ['Serif', 'Slab', 'Loud'] },
  { id: 'bangers', name: 'Bangers', x: 0.56, y: 0.94, categories: ['Appearance', 'Loud', 'Playful'] },
  { id: 'monoton', name: 'Monoton', x: 0.81, y: 0.94, categories: ['Appearance', 'Technology', 'Loud'] },
  { id: 'roboto-slab', name: 'Roboto Slab', x: 0.44, y: 0.45, categories: ['Serif', 'Slab'] },
  { id: 'permanent-marker', name: 'Permanent Marker', x: 0.82, y: 0.81, categories: ['Calligraphy', 'Handwritten', 'Loud'] },
  { id: 'luckiest-guy', name: 'Luckiest Guy', x: 0.69, y: 0.95, categories: ['Appearance', 'Loud', 'Playful'] },
]

export const MATRIX_BY_ID = Object.fromEntries(MATRIX_FONTS.map((font) => [font.id, font]))

export function matrixFontById(id) {
  return MATRIX_BY_ID[id] || null
}

// The font at point (x, y): the nearest registry entry by Euclidean distance.
// Every point resolves to a complete font — no dead zones, no blends.
export function nearestMatrixFont(x, y) {
  let best = MATRIX_FONTS[0]
  let bestDist = Infinity
  for (const font of MATRIX_FONTS) {
    const dist = Math.hypot(font.x - x, font.y - y)
    if (dist < bestDist) { bestDist = dist; best = font }
  }
  return best
}
