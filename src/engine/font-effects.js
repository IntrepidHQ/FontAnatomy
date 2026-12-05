import ClipperLib from 'clipper-lib'

const SCALE = 100
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)))

function area(contour) {
  return contour.reduce((sum, [x, y], index) => {
    const [nx, ny] = contour[(index + 1) % contour.length]
    return sum + x * ny - nx * y
  }, 0) / 2
}

function toClipper(contours) {
  return contours.map((contour) => contour.map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) })))
}

function fromClipper(paths) {
  return paths.map((path) => path.map((point) => [point.X / SCALE, point.Y / SCALE]))
}

function bounds(contours) {
  const points = contours.flat()
  if (!points.length) return { minX: 0, maxX: 0, minY: 0, maxY: 0 }
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

function squeeze(contours, handles, sx, sy) {
  if (sx === 1 && sy === 1) return { contours, handles }
  const box = bounds(contours)
  const cx = (box.minX + box.maxX) / 2
  const transform = ([x, y]) => [cx + (x - cx) * sx, y * sy]
  const nextHandles = handles ? Object.fromEntries(Object.entries(handles).map(([key, handle]) => [key, { in: transform(handle.in), out: transform(handle.out) }])) : null
  return { contours: contours.map((contour) => contour.map(transform)), handles: nextHandles }
}

function bloat(contours, amount) {
  if (!amount) return contours
  const co = new ClipperLib.ClipperOffset(3, 0.25)
  co.AddPaths(toClipper(contours), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon)
  const solution = new ClipperLib.Paths()
  co.Execute(solution, amount * SCALE)
  return fromClipper(solution)
}

function extrude(contours, depth, angle, steps = 9) {
  if (!depth) return contours
  const rad = (angle * Math.PI) / 180
  const dx = Math.cos(rad) * depth
  const dy = Math.sin(rad) * depth
  const copies = []
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    copies.push(...contours.map((contour) => contour.map(([x, y]) => [x + dx * t, y + dy * t])))
  }
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(toClipper(contours), ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(toClipper(copies), ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution)
}

function offsetPaths(contours, delta) {
  if (!delta) return contours
  const co = new ClipperLib.ClipperOffset(3, 0.25)
  co.AddPaths(toClipper(contours), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon)
  const solution = new ClipperLib.Paths()
  co.Execute(solution, delta * SCALE)
  return fromClipper(solution)
}

function convexHull(contours) {
  const points = contours.flat().map(([x, y]) => ({ x, y }))
  if (points.length < 3) return []
  points.sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const lower = []
  for (const point of points) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop()
    lower.push(point)
  }
  const upper = []
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const point = points[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop()
    upper.push(point)
  }
  lower.pop()
  upper.pop()
  return [...lower, ...upper].map((point) => [point.x, point.y])
}

function counterShapes(contours) {
  const hull = convexHull(contours)
  if (hull.length < 3) return []
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths([toClipper([hull])[0]], ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(toClipper(contours), ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctDifference, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution).filter((contour) => Math.abs(area(contour)) > 2)
}

function outlineBand(contours, width = 18) {
  const outer = offsetPaths(contours, width / 2)
  const inner = offsetPaths(contours, -width / 2)
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(toClipper(outer), ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(toClipper(inner), ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(ClipperLib.ClipType.ctDifference, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution)
}

function booleanPaths(a, b, op) {
  const clipper = new ClipperLib.Clipper()
  clipper.AddPaths(toClipper(a), ClipperLib.PolyType.ptSubject, true)
  clipper.AddPaths(toClipper(b), ClipperLib.PolyType.ptClip, true)
  const solution = new ClipperLib.Paths()
  clipper.Execute(op, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return fromClipper(solution)
}

export function applyFontEffects(contours, options = {}, handles = null, advanceWidth = 0) {
  const target = options.target || 'stroke'
  let targetContours = contours
  let counterMode = false
  let originalNegative = []
  if (target === 'counter') {
    const counters = counterShapes(contours)
    if (counters.length) { targetContours = counters; counterMode = true; originalNegative = counters }
  } else if (target === 'outline') {
    targetContours = outlineBand(contours, 18)
  }
  handles = target === 'stroke' ? handles : null
  const squeezeX = clamp((options.squeezeX ?? 100) / 100, 0.4, 1.6)
  const squeezeY = clamp((options.squeezeY ?? 100) / 100, 0.6, 1.4)
  const bloatAmount = clamp(options.bloat ?? 0, 0, 40)
  const depth = clamp(options.extrudeDepth ?? 0, 0, 80)
  const angle = clamp(options.extrudeAngle ?? 45, 0, 360)
  let next = squeeze(targetContours, handles, squeezeX, squeezeY)
  let nextAdvance = advanceWidth * squeezeX
  let nextHandles = next.handles
  if (bloatAmount) { next = { contours: bloat(next.contours, bloatAmount), handles: null }; nextHandles = null; nextAdvance += bloatAmount * 2 }
  if (depth) { next = { contours: extrude(next.contours, depth, angle), handles: null }; nextHandles = null; nextAdvance += Math.abs(Math.cos((angle * Math.PI) / 180) * depth) }
  let finalContours = next.contours
  let finalAdvance = nextAdvance
  if (counterMode) {
    const added = booleanPaths(originalNegative, next.contours, ClipperLib.ClipType.ctDifference)
    const removed = booleanPaths(next.contours, originalNegative, ClipperLib.ClipType.ctDifference)
    const grown = booleanPaths(contours, added, ClipperLib.ClipType.ctUnion)
    finalContours = booleanPaths(grown, removed, ClipperLib.ClipType.ctDifference)
    finalAdvance = advanceWidth
  }
  return { contours: finalContours, handles: nextHandles, advanceWidth: Math.round(finalAdvance) }
}
