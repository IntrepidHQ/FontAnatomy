/* Geometry helpers for the annotated anatomy view. We parse the actual font
   and return the glyph paths and bounding boxes so labels are anchored to the
   selected font, not to a fixed diagram. */

function pathContours(commands) {
  const contours = []
  let current = null
  const push = (x, y) => { if (current) current.push([x, y]) }
  for (const command of commands) {
    if (command.type === 'M') {
      if (current?.length) contours.push(current)
      current = [[command.x, command.y]]
    } else if (command.type === 'L') {
      push(command.x, command.y)
    } else if (command.type === 'Q') {
      push(command.x1, command.y1)
      push(command.x, command.y)
    } else if (command.type === 'C') {
      push(command.x1, command.y1)
      push(command.x2, command.y2)
      push(command.x, command.y)
    } else if (command.type === 'Z') {
      if (current?.length) contours.push(current)
      current = null
    }
  }
  if (current?.length) contours.push(current)
  return contours
}

function contourPathData(commands) {
  const paths = []
  let current = ''
  for (const command of commands) {
    if (command.type === 'M') {
      if (current) paths.push(current)
      current = `M${command.x.toFixed(2)} ${command.y.toFixed(2)}`
    } else if (command.type === 'L') {
      current += `L${command.x.toFixed(2)} ${command.y.toFixed(2)}`
    } else if (command.type === 'Q') {
      current += `Q${command.x1.toFixed(2)} ${command.y1.toFixed(2)} ${command.x.toFixed(2)} ${command.y.toFixed(2)}`
    } else if (command.type === 'C') {
      current += `C${command.x1.toFixed(2)} ${command.y1.toFixed(2)} ${command.x2.toFixed(2)} ${command.y2.toFixed(2)} ${command.x.toFixed(2)} ${command.y.toFixed(2)}`
    } else if (command.type === 'Z') {
      current += 'Z'
      if (current) paths.push(current)
      current = ''
    }
  }
  if (current) paths.push(current)
  return paths
}

function contourArea(contour) {
  return contour.reduce((sum, point, index) => {
    const next = contour[(index + 1) % contour.length]
    return sum + point[0] * next[1] - next[0] * point[1]
  }, 0) / 2
}

function pointInPolygon(point, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if ((yi > point[1]) !== (yj > point[1]) && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function pathBounds(commands) {
  const xs = []
  const ys = []
  for (const command of commands) {
    if (command.x !== undefined) { xs.push(command.x); ys.push(command.y) }
    if (command.x1 !== undefined) { xs.push(command.x1); ys.push(command.y1) }
    if (command.x2 !== undefined) { xs.push(command.x2); ys.push(command.y2) }
  }
  if (!xs.length) return { x1: 0, y1: 0, x2: 0, y2: 0 }
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) }
}

function contourBox(contour) {
  const xs = contour.map((point) => point[0])
  const ys = contour.map((point) => point[1])
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) }
}

function polygonPath(points) {
  if (!points.length) return ''
  return `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
}

function boxInside(inner, outer) {
  return inner.x1 >= outer.x1 - 1 && inner.x2 <= outer.x2 + 1 && inner.y1 >= outer.y1 - 1 && inner.y2 <= outer.y2 + 1
}

function findHoles(contours, paths) {
  return contours
    .map((contour, index) => ({ contour, index, area: Math.abs(contourArea(contour)), box: contourBox(contour) }))
    .filter((entry) => entry.area > 4)
    .filter((entry) => contours.some((other, otherIndex) => {
      if (otherIndex === entry.index) return false
      if (Math.abs(contourArea(other)) <= entry.area) return false
      const center = [(entry.box.x1 + entry.box.x2) / 2, (entry.box.y1 + entry.box.y2) / 2]
      return pointInPolygon(center, other) || boxInside(entry.box, contourBox(other))
    }))
    .map((entry) => ({
      ...entry,
      center: [(entry.box.x1 + entry.box.x2) / 2, (entry.box.y1 + entry.box.y2) / 2],
      path: paths[entry.index] || polygonPath(entry.contour),
    }))
}

export async function loadFontGeometry(font) {
  let buffer = font.buffer
  if (!buffer && font.file) {
    const response = await fetch(font.file)
    if (!response.ok) throw new Error(`Could not load ${font.file}`)
    buffer = await response.arrayBuffer()
  }
  if (!buffer) throw new Error('No font data')
  const module = await import('opentype.js')
  const opentype = module.Font ? module : module.default
  const parsed = opentype.parse(buffer)
  const glyphs = {}
  for (const char of ['R', 'g', 'a', 'r']) {
    const glyph = parsed.charToGlyph(char)
    if (!glyph) continue
    const path = glyph.getPath(0, 0, parsed.unitsPerEm)
    const box = pathBounds(path.commands)
    const contours = pathContours(path.commands)
    const contourPaths = contourPathData(path.commands)
    glyphs[char] = {
      char,
      advance: glyph.advanceWidth,
      box,
      path: path.toPathData(2),
      holes: findHoles(contours, contourPaths),
      contours,
    }
  }
  return { font: parsed, unitsPerEm: parsed.unitsPerEm, glyphs }
}
