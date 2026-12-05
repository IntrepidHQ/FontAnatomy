/* Pure geometry helpers for the Craydl proof-font engine. */

export const TAU = Math.PI * 2
export const DEG = Math.PI / 180

export function pt(x, y) {
  return { x, y }
}

export function ensureCcw(points) {
  let area = 0
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    area += a.x * b.y - b.x * a.y
  }
  return area >= 0 ? points : [...points].reverse()
}

export function rect(x, y, w, h, ccw = true) {
  const points = [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)]
  return { points: ccw ? ensureCcw(points) : [...ensureCcw(points)].reverse(), closed: true }
}

export function polygon(points, ccw = true) {
  const next = ccw ? ensureCcw(points) : [...ensureCcw(points)].reverse()
  return { points: next, closed: true }
}

function shapePoint(cx, cy, rx, ry, angle, tension = 2) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const power = 2 / Math.max(1.05, tension)
  return pt(
    cx + Math.sign(cos) * Math.abs(cos) ** power * rx,
    cy + Math.sign(sin) * Math.abs(sin) ** power * ry,
  )
}

export function ellipse(cx, cy, rx, ry, ccw = true, steps = 48, tension = 2) {
  const points = []
  for (let i = 0; i < steps; i += 1) {
    points.push(shapePoint(cx, cy, rx, ry, (i / steps) * TAU, tension))
  }
  const contour = { points, closed: true }
  return ccw ? contour : { points: [...points].reverse(), closed: true }
}

export function ring(cx, cy, rx, ry, thicknessX, thicknessY, steps = 64, tension = 2) {
  const innerX = Math.max(2, rx - thicknessX)
  const innerY = Math.max(2, ry - thicknessY)
  return [
    ellipse(cx, cy, rx, ry, true, steps, tension),
    ellipse(cx, cy, innerX, innerY, false, steps, tension),
  ]
}

function arcPoints(cx, cy, rx, ry, start, end, steps = 48, tension = 2) {
  const points = []
  for (let i = 0; i <= steps; i += 1) {
    const angle = start + ((end - start) * i) / steps
    points.push(shapePoint(cx, cy, rx, ry, angle, tension))
  }
  return points
}

export function arcBand(cx, cy, rx, ry, thicknessX, thicknessY, start, end, steps = 48, tension = 2) {
  const innerX = Math.max(2, rx - thicknessX)
  const innerY = Math.max(2, ry - thicknessY)
  const outer = arcPoints(cx, cy, rx, ry, start, end, steps, tension)
  const inner = arcPoints(cx, cy, innerX, innerY, start, end, steps, tension).reverse()
  return { points: [...outer, ...inner], closed: true }
}

export function cubicPoints(p0, p1, p2, p3, steps = 16) {
  const points = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const mt = 1 - t
    points.push(pt(
      mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
    ))
  }
  return points
}

export function smoothPath(segments, steps = 16) {
  const points = []
  for (const [p0, p1, p2, p3] of segments) {
    const next = cubicPoints(p0, p1, p2, p3, steps)
    points.push(...(points.length ? next.slice(1) : next))
  }
  return points
}

/* A thick centerline. Each segment and joint is its own contour; overlaps
   are legal in the proof font and are intentional at this stage. */
export function stroke(points, width, { roundCaps = true, roundJoins = true, jointSteps = 8 } = {}) {
  if (!points || points.length < 2) return []
  const contours = []
  const half = width / 2

  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i]
    const b = points[i + 1]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    if (length < 0.0001) continue
    const nx = (-dy / length) * half
    const ny = (dx / length) * half
    contours.push(polygon([
      pt(a.x + nx, a.y + ny),
      pt(b.x + nx, b.y + ny),
      pt(b.x - nx, b.y - ny),
      pt(a.x - nx, a.y - ny),
    ]))
  }

  const jointIndices = new Set()
  if (roundCaps) {
    jointIndices.add(0)
    jointIndices.add(points.length - 1)
  }
  if (roundJoins) {
    for (let i = 1; i < points.length - 1; i += 1) jointIndices.add(i)
  }
  for (const index of jointIndices) {
    const point = points[index]
    contours.push(ellipse(point.x, point.y, half, half, true, jointSteps))
  }
  return contours
}

export function bounds(contours) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const contour of contours) {
    for (const point of contour.points) {
      minX = Math.min(minX, point.x)
      minY = Math.min(minY, point.y)
      maxX = Math.max(maxX, point.x)
      maxY = Math.max(maxY, point.y)
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  return { minX, minY, maxX, maxY }
}

export function transform(contours, mapper) {
  return contours.map((contour) => ({
    ...contour,
    points: contour.points.map((point) => {
      const next = mapper(point)
      return pt(next.x, next.y)
    }),
  }))
}

export function translate(contours, dx, dy) {
  return transform(contours, (point) => pt(point.x + dx, point.y + dy))
}

export function scaleX(contours, factor, around = 0) {
  return transform(contours, (point) => pt(around + (point.x - around) * factor, point.y))
}

export function shearX(contours, angleRadians) {
  const factor = Math.tan(angleRadians)
  return transform(contours, (point) => pt(point.x + point.y * factor, point.y))
}

export function pointsToPathData(contours) {
  const commands = []
  for (const contour of contours) {
    if (!contour.points.length) continue
    const first = contour.points[0]
    commands.push(`M ${round(first.x)} ${round(first.y)}`)
    for (let i = 1; i < contour.points.length; i += 1) {
      const point = contour.points[i]
      commands.push(`L ${round(point.x)} ${round(point.y)}`)
    }
    commands.push('Z')
  }
  return commands.join(' ')
}

export function round(value) {
  return Math.round(value * 100) / 100
}
