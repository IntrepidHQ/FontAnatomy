import {
  DEG,
  arcBand,
  bounds,
  ellipse,
  polygon,
  rect,
  ring,
  scaleX,
  shearX,
  smoothPath,
  stroke,
  translate,
  pt,
} from './geometry.js'

const CAP = 700
const DEFAULT = {
  serifAxis: 0.62,
  serifLength: 0.58,
  serifThickness: 0.42,
  bracket: 0.34,
  stem: 78,
  contrast: 0.74,
  width: 96,
  curve: 0.42,
  xHeight: 512,
  terminal: 38,
  slant: 0,
  tracking: 0,
  sidebearing: 0.02,
}

const BASE_WIDTH = {
  A: 640, B: 620, C: 610, D: 640, E: 570, F: 550, G: 650, H: 650, I: 300,
  J: 560, K: 630, L: 550, M: 830, N: 700, O: 660, P: 620, Q: 680, R: 650,
  S: 610, T: 610, U: 650, V: 630, W: 920, X: 640, Y: 630, Z: 610,
  '0': 620, '1': 430, '2': 610, '3': 610, '4': 640, '5': 610, '6': 630, '7': 610,
  '8': 630, '9': 630, ' ': 280, '-': 460, '.': 300,
  a: 590, b: 600, c: 560, d: 600, e: 580, f: 390, g: 600, h: 600, i: 270, j: 310,
  k: 580, l: 270, m: 850, n: 600, o: 600, p: 600, q: 600, r: 410, s: 540, t: 380,
  u: 600, v: 580, w: 850, x: 580, y: 580, z: 540,
  ',': 300, '!': 320, '?': 520, "'": 230, '"': 370, ':': 300, ';': 300,
  '(': 350, ')': 350, '[': 350, ']': 350, '/': 400, '\\': 400,
  '+': 480, '=': 480, '_': 450, '•': 420, '–': 480, '—': 720, '…': 650, '%': 700,
}

function number(value, fallback) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback
}

export function engineMetrics(input = {}) {
  const params = { ...DEFAULT, ...input }
  const styleWeight = number(params.weight, 400)
  const italic = Boolean(params.italic)
  const stem = Math.round(56 + number(params.stem, 78) * 0.58 + (styleWeight - 400) * 0.12)
  const contrast = Math.min(1, Math.max(0, number(params.contrast, 0.74)))
  const bar = Math.round(stem * (1 - contrast * 0.56))
  const serifAxis = Math.min(1, Math.max(0, number(params.serifAxis, 0.62)))
  const serifLength = Math.min(1, Math.max(0, number(params.serifLength, 0.58)))
  const serifThickness = Math.min(1, Math.max(0, number(params.serifThickness, 0.42)))
  const bracket = Math.min(1, Math.max(0, number(params.bracket, 0.34)))
  const curve = Math.min(1, Math.max(0, number(params.curve, 0.42)))
  const terminal = Math.min(90, Math.max(0, number(params.terminal, 38)))
  const flare = serifAxis * serifLength * (22 + serifThickness * 40 + bracket * 10)
  const flareHeight = 24 + bracket * 30 + serifAxis * 10
  const curveExponent = 2 + (curve - 0.5) * 1.8
  const terminalTip = (terminal / 90) * stem * 0.18
  const roundness = Math.min(1, Math.max(0, number(params.roundness, 0)))
  const stencil = Math.min(1, Math.max(0, number(params.stencil, 0)))
  const clean = Boolean(params.clean)
  const cleanSerif = Boolean(params.cleanSerif)
  const widthFactor = Math.min(1.5, Math.max(0.5, number(params.width, 96) / 100))
  const requestedSlant = Math.min(14, Math.max(0, number(params.slant, 0)))
  const effectiveSlant = italic ? Math.max(8, requestedSlant) : requestedSlant
  const slant = effectiveSlant * DEG
  const side = Math.max(38, 56 + number(params.sidebearing, 0.02) * 100)
  return { ...params, styleWeight, italic, stem, bar, flare, flareHeight, serifThickness, bracket, curve, curveExponent, terminal, terminalTip, roundness, stencil, clean, cleanSerif, widthFactor, slant, effectiveSlant, side, cap: CAP }
}

function stemAt(contours, x, y0, y1, m, { flares = true, width = m.stem } = {}) {
  const h = y1 - y0
  if (h <= 0) return
  if (!flares || m.flare < 0.5 || h < m.flareHeight * 2 + 8) {
    contours.push(rect(x, y0, width, h))
    return
  }
  if (m.clean) {
    contours.push(rect(x, y0, width, h))
    if (m.cleanSerif && flares) {
      const sh = Math.max(8, 9 + m.serifThickness * 26)
      const sw = Math.max(7, 10 + m.serifLength * 38)
      contours.push(polygon([
        pt(x - sw, y1 - sh), pt(x + width + sw, y1 - sh), pt(x + width + sw, y1), pt(x - sw, y1),
      ]))
      contours.push(polygon([
        pt(x - sw, y0), pt(x + width + sw, y0), pt(x + width + sw, y0 + sh), pt(x - sw, y0 + sh),
      ]))
    }
    return
  }
  if (m.stencil > 0.15) {
    const gap = 10 + m.stencil * 44
    const mid = y0 + h * 0.43
    const start = Math.max(y0 + 2, mid - gap / 2)
    const end = Math.min(y1 - 2, mid + gap / 2)
    contours.push(rect(x, y0, width, Math.max(1, start - y0)))
    contours.push(rect(x, end, width, Math.max(1, y1 - end)))
    return
  }
  if (m.roundness > 0.12 && m.serifAxis < 0.16) {
    const cap = Math.min(width / 2, 16 + m.roundness * 34)
    contours.push(...stroke([
      pt(x + width / 2, y0 + cap),
      pt(x + width / 2, y1 - cap),
    ], width, { roundCaps: true, roundJoins: true }))
    return
  }
  const f = m.flare
  const fh = m.flareHeight
  const tip = Math.min(fh * 0.7, m.terminalTip)
  contours.push(rect(x, y0 + fh, width, h - fh * 2))
  contours.push(polygon([
    pt(x - f, y0 + tip), pt(x + width + f, y0 - tip), pt(x + width, y0 + fh), pt(x, y0 + fh),
  ]))
  contours.push(polygon([
    pt(x, y1 - fh), pt(x + width, y1 - fh), pt(x + width + f, y1 - tip), pt(x - f, y1 + tip),
  ]))
  if (m.serifAxis > 0.66) {
    const plate = width * (0.42 + m.serifLength * 0.52)
    const plateH = Math.max(7, 5 + m.serifThickness * 12)
    const bracket = Math.max(5, 4 + m.bracket * 12)
    contours.push(polygon([
      pt(x - plate, y0), pt(x + width + plate, y0), pt(x + width + plate - bracket, y0 + plateH), pt(x - plate + bracket, y0 + plateH),
    ]))
    contours.push(polygon([
      pt(x - plate + bracket, y1 - plateH), pt(x + width + plate - bracket, y1 - plateH), pt(x + width + plate, y1), pt(x - plate, y1),
    ]))
  }
}

function barAt(contours, x, y, width, m, height = m.bar) {
  if (m.roundness > 0.12 && m.serifAxis < 0.16) {
    const cap = Math.min(height / 2, 10 + m.roundness * 22)
    contours.push(...stroke([
      pt(x + cap, y + height / 2),
      pt(x + width - cap, y + height / 2),
    ], height, { roundCaps: true, roundJoins: true }))
    return
  }
  if (m.clean) {
    contours.push(rect(x, y, width, height))
    return
  }
  const tip = Math.min(height * 0.55, m.terminalTip)
  if (tip < 0.5) {
    contours.push(rect(x, y, width, height))
    return
  }
  contours.push(polygon([
    pt(x, y), pt(x + width, y), pt(x + width + tip, y + height), pt(x + tip, y + height),
  ]))
}

function halfBowl(contours, cx, cy, rx, ry, m) {
  contours.push(arcBand(cx, cy, rx, ry, m.stem, m.bar, Math.PI / 2, -Math.PI / 2, 48, m.curveExponent))
}

function halfBowlLeft(contours, cx, cy, rx, ry, m) {
  contours.push(arcBand(cx, cy, rx, ry, m.stem, m.bar, Math.PI / 2, (Math.PI * 3) / 2, 48, m.curveExponent))
}

function dotAt(contours, cx, cy, m) {
  contours.push(ellipse(cx, cy, m.bar * 0.68, m.bar * 0.68, true, 24))
}

function shoulder(contours, leftX, rightX, yTop, m, { fullStem = true } = {}) {
  const endY = fullStem ? 0 : yTop - 150
  const arch = (m.curve - 0.5) * 80
  const points = [
    pt(leftX, yTop - 12),
    ...smoothPath([[
      pt(leftX, yTop - 12), pt(leftX + 90 + arch, yTop + 8), pt(rightX, yTop), pt(rightX, yTop - 150),
    ]], 12),
    pt(rightX, endY),
  ]
  contours.push(...stroke(points, m.stem, { roundCaps: m.roundness > 0.15 || m.serifAxis > 0.65, roundJoins: true }))
}

function addBowlLetters(contours, char, m) {
  const base = BASE_WIDTH[char]
  const x = 66
  const stemRight = x + m.stem
  stemAt(contours, x, 0, CAP, m, { flares: false })
  const cx = stemRight - 3
  if (char === 'B') {
    halfBowl(contours, cx, 525, 190, 175, m)
    halfBowl(contours, cx, 175, 190, 175, m)
    barAt(contours, cx - 3, 350 - m.bar / 2, 190 + 3, m, m.bar)
  }
  if (char === 'D') {
    halfBowl(contours, cx, 350, 230, 350, m)
  }
  if (char === 'P') {
    halfBowl(contours, cx, 525, 190, 175, m)
  }
  if (char === 'R') {
    halfBowl(contours, cx, 525, 190, 175, m)
    const leg = [pt(cx + 130, 370), pt(base - 92, 0)]
    contours.push(...stroke(leg, m.stem, { roundCaps: false, roundJoins: false }))
  }
}

function diagonals(contours, points, m) {
  contours.push(...stroke(points, m.stem, { roundCaps: false, roundJoins: true }))
}

export function buildGlyph(char, input = {}) {
  const m = engineMetrics(input)
  const base = BASE_WIDTH[char] || 600
  const contours = []
  const stem = m.stem
  const bar = m.bar
  const mid = CAP / 2
  const X = Math.round(number(m.xHeight, 512))
  const ASC = 720
  const DESC = -180

  switch (char) {
    case ' ':
      return finish(contours, base, m, char, 280)
    case '-':
      barAt(contours, 80, mid - bar / 2, 300, m)
      break
    case '.':
      contours.push(ellipse(100, 58, bar * 0.68, bar * 0.68, true, 24))
      break
    case 'A': {
      const apex = 320
      diagonals(contours, [pt(105, 0), pt(apex, CAP), pt(535, 0)], m)
      barAt(contours, 205, 240, 230, m)
      break
    }
    case 'B':
    case 'D':
    case 'P':
    case 'R':
      addBowlLetters(contours, char, m)
      break
    case 'C':
      contours.push(arcBand(305, 350, 250, 350, stem, bar, 45 * DEG, 315 * DEG, 64, m.curveExponent))
      break
    case 'E':
      stemAt(contours, 66, 0, CAP, m)
      barAt(contours, 66, CAP - bar, base - 132, m)
      barAt(contours, 66, mid - bar / 2, base - 190, m)
      barAt(contours, 66, 0, base - 132, m)
      break
    case 'F':
      stemAt(contours, 66, 0, CAP, m)
      barAt(contours, 66, CAP - bar, base - 140, m)
      barAt(contours, 66, mid - bar / 2, base - 205, m)
      break
    case 'G':
      contours.push(arcBand(305, 350, 250, 350, stem, bar, 45 * DEG, 315 * DEG, 64))
      barAt(contours, 320, 350 - bar / 2, 225, m)
      stemAt(contours, 455, 0, 350, m, { flares: false })
      break
    case 'H':
      stemAt(contours, 66, 0, CAP, m)
      stemAt(contours, base - 66 - stem, 0, CAP, m)
      barAt(contours, 66, mid - bar / 2, base - 132, m)
      break
    case 'I':
      stemAt(contours, base / 2 - stem / 2, 0, CAP, m)
      barAt(contours, 55, CAP - bar, base - 110, m)
      barAt(contours, 55, 0, base - 110, m)
      break
    case 'J':
      contours.push(...stroke([
        pt(base - 100, CAP),
        pt(base - 100, 230),
        ...smoothPath([[
          pt(base - 100, 230), pt(base - 100, 100), pt(base - 220, 50), pt(base - 330, 100),
        ]], 10),
      ], stem, { roundCaps: false, roundJoins: true }))
      break
    case 'K':
      stemAt(contours, 66, 0, CAP, m)
      diagonals(contours, [pt(66 + stem - 3, 340), pt(base - 78, CAP)], m)
      diagonals(contours, [pt(66 + stem - 3, 360), pt(base - 78, 0)], m)
      break
    case 'L':
      stemAt(contours, 66, 0, CAP, m)
      barAt(contours, 66, 0, base - 132, m)
      break
    case 'M':
      stemAt(contours, 66, 0, CAP, m, { flares: false })
      stemAt(contours, base - 66 - stem, 0, CAP, m, { flares: false })
      diagonals(contours, [pt(66 + stem / 2, CAP), pt(base / 2, 250), pt(base - 66 - stem / 2, CAP)], m)
      break
    case 'N':
      stemAt(contours, 66, 0, CAP, m, { flares: false })
      stemAt(contours, base - 66 - stem, 0, CAP, m, { flares: false })
      diagonals(contours, [pt(66 + stem - 3, CAP), pt(base - 66 - stem + 3, 0)], m)
      break
    case 'O':
      contours.push(...ring(base / 2, 350, 258, 350, stem, bar, 64, m.curveExponent))
      break
    case 'Q':
      contours.push(...ring(base / 2, 350, 258, 350, stem, bar, 64))
      contours.push(...stroke([pt(445, 155), pt(585, -70)], stem, { roundCaps: false, roundJoins: false }))
      break
    case 'S':
      diagonals(contours, smoothPath([
        [pt(505, 630), pt(440, 705), pt(215, 700), pt(175, 570)],
        [pt(175, 570), pt(140, 445), pt(330, 410), pt(410, 350)],
        [pt(410, 350), pt(520, 290), pt(520, 140), pt(420, 70)],
        [pt(420, 70), pt(330, 0), pt(165, 35), pt(125, 140)],
      ], 12), m)
      break
    case 'T':
      barAt(contours, 50, CAP - bar, base - 100, m)
      stemAt(contours, base / 2 - stem / 2, 0, CAP - bar, m)
      break
    case 'U':
      contours.push(...stroke([
        pt(100, CAP),
        pt(100, 230),
        ...smoothPath([[
          pt(100, 230), pt(100, 100), pt(220, 45), pt(base / 2, 45),
        ]], 10),
        ...smoothPath([[
          pt(base / 2, 45), pt(base - 100, 45), pt(base - 100, 150), pt(base - 100, 230),
        ]], 10),
        pt(base - 100, CAP),
      ], stem, { roundCaps: false, roundJoins: true }))
      break
    case 'V':
      diagonals(contours, [pt(100, CAP), pt(base / 2, 0), pt(base - 100, CAP)], m)
      break
    case 'W':
      diagonals(contours, [
        pt(80, CAP), pt(245, 0), pt(455, CAP), pt(675, 0), pt(840, CAP),
      ], m)
      break
    case 'X':
      diagonals(contours, [pt(100, CAP), pt(base - 100, 0)], m)
      diagonals(contours, [pt(base - 100, CAP), pt(100, 0)], m)
      break
    case 'Y':
      diagonals(contours, [pt(100, CAP), pt(base / 2, 310), pt(base - 100, CAP)], m)
      stemAt(contours, base / 2 - stem / 2, 0, 320, m, { flares: false })
      break
    case 'Z':
      barAt(contours, 70, CAP - bar, base - 140, m)
      barAt(contours, 70, 0, base - 140, m)
      diagonals(contours, [pt(base - 75, CAP - bar), pt(75, bar)], m)
      break
    case '0':
      contours.push(...ring(base / 2, 350, 230, 350, stem, bar, 64, m.curveExponent))
      break
    case '1':
      stemAt(contours, 265, 0, CAP, m, { flares: false })
      diagonals(contours, [pt(265, CAP - 20), pt(150, CAP - 130)], m)
      barAt(contours, 120, 0, 270, m)
      break
    case '2':
      diagonals(contours, [
        pt(145, 555),
        ...smoothPath([[
          pt(145, 555), pt(195, 700), pt(405, 720), pt(500, 610),
        ]], 12),
        ...smoothPath([[
          pt(500, 610), pt(555, 490), pt(420, 410), pt(300, 350),
        ]], 12),
        pt(120, 90),
      ], m)
      barAt(contours, 100, 0, 430, m)
      break
    case '3':
      diagonals(contours, [
        pt(160, 610),
        ...smoothPath([[
          pt(160, 610), pt(210, 715), pt(430, 715), pt(500, 595),
        ]], 12),
        ...smoothPath([[
          pt(500, 595), pt(520, 480), pt(355, 390), pt(295, 385),
        ]], 12),
        ...smoothPath([[
          pt(295, 385), pt(430, 380), pt(530, 290), pt(500, 155),
        ]], 12),
        ...smoothPath([[
          pt(500, 155), pt(470, 15), pt(230, -10), pt(140, 100),
        ]], 12),
      ], m)
      break
    case '4':
      diagonals(contours, [pt(410, CAP), pt(130, 155)], m)
      stemAt(contours, 410 - stem / 2, 0, CAP, m, { flares: false })
      barAt(contours, 90, 155 - bar / 2, base - 150, m)
      break
    case '5':
      barAt(contours, 95, CAP - bar, 430, m)
      stemAt(contours, 95, 380, CAP - bar, m, { flares: false })
      diagonals(contours, [
        pt(95, 380),
        ...smoothPath([[
          pt(95, 380), pt(280, 420), pt(480, 390), pt(500, 280),
        ]], 12),
        ...smoothPath([[
          pt(500, 280), pt(520, 120), pt(380, 20), pt(270, 20),
        ]], 12),
        ...smoothPath([[
          pt(270, 20), pt(180, 20), pt(125, 55), pt(105, 115),
        ]], 10),
      ], m)
      break
    case '6':
      contours.push(...ring(310, 225, 220, 225, stem, bar, 56, m.curveExponent))
      contours.push(...stroke([
        pt(500, CAP),
        ...smoothPath([[
          pt(500, CAP), pt(340, 710), pt(180, 630), pt(125, 500),
        ]], 12),
        ...smoothPath([[
          pt(125, 500), pt(95, 420), pt(100, 360), pt(125, 330),
        ]], 10),
      ], stem, { roundCaps: false, roundJoins: true }))
      break
    case '7':
      barAt(contours, 95, CAP - bar, 435, m)
      diagonals(contours, [pt(520, CAP - bar), pt(185, 0)], m)
      break
    case '8':
      contours.push(...ring(310, 525, 200, 175, stem, bar, 56, m.curveExponent))
      contours.push(...ring(310, 175, 210, 175, stem, bar, 56, m.curveExponent))
      break
    case '9':
      contours.push(...ring(310, 480, 220, 220, stem, bar, 56, m.curveExponent))
      contours.push(...stroke([
        pt(510, 0),
        pt(510, 235),
        ...smoothPath([[
          pt(510, 235), pt(510, 335), pt(445, 400), pt(365, 430),
        ]], 10),
      ], stem, { roundCaps: false, roundJoins: true }))
      break

    case 'a': {
      const x = base - 66 - stem
      stemAt(contours, x, 0, X, m, { flares: false })
      halfBowlLeft(contours, x + 3, 210, 200, 210, m)
      const arm = [
        pt(x + stem / 2, X - 8),
        ...smoothPath([[
          pt(x + stem / 2, X - 8), pt(x - 70, X + 8), pt(170, X + 2), pt(150, X - 44),
        ]], 10),
        pt(150, X - 92),
      ]
      contours.push(...stroke(arm, Math.max(28, stem * 0.86), { roundCaps: m.roundness > 0.15, roundJoins: true }))
      break
    }
    case 'b':
      stemAt(contours, 66, 0, ASC, m)
      halfBowl(contours, 66 + stem - 3, X / 2, 200, X / 2, m)
      break
    case 'c':
      contours.push(arcBand(base / 2, X / 2, 220, X / 2, stem, bar, 45 * DEG, 315 * DEG, 48, m.curveExponent))
      break
    case 'd': {
      const x = base - 66 - stem
      stemAt(contours, x, 0, ASC, m)
      halfBowlLeft(contours, x + 3, X / 2, 200, X / 2, m)
      break
    }
    case 'e': {
      const cx = base / 2
      const cy = X / 2
      const rx = 220
      const ry = X / 2
      if (m.clean) {
        contours.push(arcBand(cx, cy, rx, ry, stem, bar, -42 * DEG, 286 * DEG, 56, m.curveExponent))
        barAt(contours, cx - rx + stem / 2, cy - bar / 2, rx * 2 - stem * 1.8, m)
      } else {
        contours.push(arcBand(cx, cy, rx, ry, stem, bar, -32 * DEG, 302 * DEG, 56, m.curveExponent))
        barAt(contours, cx - rx + stem / 2, cy - bar / 2, rx * 2 - stem * 1.45, m)
      }
      break
    }
    case 'f':
      stemAt(contours, 92, 0, ASC, m)
      barAt(contours, 92, 638, 280, m)
      barAt(contours, 62, X - bar / 2, 292, m)
      break
    case 'g': {
      if (m.clean) {
        const cx = base * 0.52
        const upperCy = 365
        const loopCy = -62
        contours.push(...ring(cx, upperCy, 198, 165, stem, bar, 56, m.curveExponent))
        contours.push(...ring(cx, loopCy, 168, 108, stem, bar, 56, m.curveExponent))
        stemAt(contours, base - 66 - stem, DESC + 30, upperCy + 120, m, { flares: false })
        break
      }
      const x = base - 66 - stem
      stemAt(contours, x, DESC + 60, X, m, { flares: false })
      halfBowlLeft(contours, x + 3, X / 2, 200, X / 2, m)
      contours.push(...stroke([
        pt(x + stem / 2, DESC + 65),
        ...smoothPath([[
          pt(x + stem / 2, DESC + 65), pt(x + stem / 2, DESC + 5), pt(x - 20, DESC - 15), pt(x - 80, DESC + 15),
        ]], 10),
      ], stem, { roundCaps: m.roundness > 0.15, roundJoins: true }))
      barAt(contours, x + stem - 4, X - 38, 70, m)
      break
    }
    case 'h':
      stemAt(contours, 88, 0, ASC, m)
      shoulder(contours, 88 + stem / 2, base - 100, X, m)
      break
    case 'i':
      stemAt(contours, base / 2 - stem / 2, 0, X, m)
      dotAt(contours, base / 2, 642, m)
      break
    case 'j': {
      const x = base / 2 - stem / 2 + 24
      contours.push(...stroke([
        pt(x, X),
        pt(x, DESC + 45),
        ...smoothPath([[
          pt(x, DESC + 45), pt(x, DESC + 5), pt(x - 80, DESC - 10), pt(x - 125, DESC + 25),
        ]], 10),
      ], stem, { roundCaps: false, roundJoins: true }))
      dotAt(contours, x, 642, m)
      break
    }
    case 'k':
      stemAt(contours, 88, 0, ASC, m)
      diagonals(contours, [pt(88 + stem - 3, X - 60), pt(base - 78, X)], m)
      diagonals(contours, [pt(88 + stem - 3, X - 65), pt(base - 78, 0)], m)
      break
    case 'l':
      stemAt(contours, base / 2 - stem / 2, 0, ASC, m)
      break
    case 'm':
      stemAt(contours, 88, 0, X, m, { flares: false })
      shoulder(contours, 88 + stem / 2, base / 2, X, m)
      shoulder(contours, base / 2, base - 100, X, m)
      break
    case 'n':
      stemAt(contours, 88, 0, X, m, { flares: false })
      shoulder(contours, 88 + stem / 2, base - 100, X, m)
      break
    case 'o':
      contours.push(...ring(base / 2, X / 2, 220, X / 2, stem, bar, 56, m.curveExponent))
      break
    case 'p':
      stemAt(contours, 66, DESC, X, m, { flares: false })
      halfBowl(contours, 66 + stem - 3, X / 2, 200, X / 2, m)
      break
    case 'q': {
      const x = base - 66 - stem
      stemAt(contours, x, DESC, X, m, { flares: false })
      halfBowlLeft(contours, x + 3, X / 2, 200, X / 2, m)
      break
    }
    case 'r':
      stemAt(contours, 88, 0, X, m, { flares: false })
      shoulder(contours, 88 + stem / 2, base - 72, X, m, { fullStem: false })
      break
    case 's':
      diagonals(contours, smoothPath([
        [pt(440, 455), pt(380, 525), pt(185, 520), pt(155, 435)],
        [pt(155, 435), pt(125, 345), pt(280, 315), pt(350, 275)],
        [pt(350, 275), pt(440, 230), pt(440, 115), pt(350, 65)],
        [pt(350, 65), pt(270, 5), pt(135, 30), pt(105, 115)],
      ], 12), m)
      break
    case 't':
      stemAt(contours, 95, 0, 676, m, { flares: false })
      barAt(contours, 45, X - bar / 2, 285, m)
      barAt(contours, 95, 0, 210, m)
      break
    case 'u':
      contours.push(...stroke([
        pt(95, X),
        pt(95, X / 2),
        ...smoothPath([[
          pt(95, X / 2), pt(95, 30), pt(220, 0), pt(base / 2, 0),
        ]], 10),
        ...smoothPath([[
          pt(base / 2, 0), pt(base - 95, 0), pt(base - 95, 100), pt(base - 95, X / 2),
        ]], 10),
        pt(base - 95, X),
      ], stem, { roundCaps: false, roundJoins: true }))
      break
    case 'v':
      diagonals(contours, [pt(95, X), pt(base / 2, 0), pt(base - 95, X)], m)
      break
    case 'w':
      diagonals(contours, [
        pt(70, X), pt(215, 0), pt(425, X), pt(635, 0), pt(780, X),
      ], m)
      break
    case 'x':
      diagonals(contours, [pt(95, X), pt(base - 95, 0)], m)
      diagonals(contours, [pt(base - 95, X), pt(95, 0)], m)
      break
    case 'y':
      diagonals(contours, [pt(95, X), pt(base / 2, 20), pt(base - 95, X)], m)
      stemAt(contours, base / 2 - stem / 2, DESC, 30, m, { flares: false })
      break
    case 'z':
      barAt(contours, 65, X - bar, base - 130, m)
      barAt(contours, 65, 0, base - 130, m)
      diagonals(contours, [pt(base - 65, X - bar), pt(65, bar)], m)
      break
    case ',':
      contours.push(ellipse(95, 40, bar * 0.58, bar * 0.7, true, 20))
      contours.push(polygon([pt(70, 0), pt(135, 0), pt(165, 95), pt(118, 95)]))
      break
    case '!':
      stemAt(contours, 105, 180, CAP, m, { flares: false })
      contours.push(ellipse(130, 55, bar * 0.62, bar * 0.62, true, 20))
      break
    case '?':
      contours.push(arcBand(250, 500, 120, 130, bar, stem, -Math.PI * 0.1, Math.PI * 1.12, 40, m.curveExponent))
      stemAt(contours, 230, 180, 330, m, { flares: false })
      contours.push(ellipse(255, 55, bar * 0.62, bar * 0.62, true, 20))
      break
    case "'":
      stemAt(contours, 95, 470, CAP, m, { flares: false })
      break
    case '"':
      stemAt(contours, 65, 470, CAP, m, { flares: false })
      stemAt(contours, 220, 470, CAP, m, { flares: false })
      break
    case ':':
      contours.push(ellipse(120, 140, bar * 0.62, bar * 0.62, true, 20))
      contours.push(ellipse(120, 390, bar * 0.62, bar * 0.62, true, 20))
      break
    case ';':
      contours.push(ellipse(120, 390, bar * 0.62, bar * 0.62, true, 20))
      contours.push(ellipse(95, 120, bar * 0.58, bar * 0.7, true, 20))
      contours.push(polygon([pt(70, 50), pt(135, 50), pt(165, 145), pt(118, 145)]))
      break
    case '(':
      contours.push(arcBand(260, 350, 190, 350, bar, stem, Math.PI * 0.7, Math.PI * 1.3, 44, m.curveExponent))
      break
    case ')':
      contours.push(arcBand(260, 350, 190, 350, bar, stem, -Math.PI * 0.3, Math.PI * 0.3, 44, m.curveExponent))
      break
    case '[':
      stemAt(contours, 90, 60, CAP - 60, m, { flares: false })
      barAt(contours, 90, 60, 220, m)
      barAt(contours, 90, CAP - 60, 220, m)
      break
    case ']':
      stemAt(contours, 250, 60, CAP - 60, m, { flares: false })
      barAt(contours, 70, 60, 220, m)
      barAt(contours, 70, CAP - 60, 220, m)
      break
    case '/':
      diagonals(contours, [pt(60, 0), pt(340, CAP)], m)
      break
    case '\\':
      diagonals(contours, [pt(60, CAP), pt(340, 0)], m)
      break
    case '+':
      barAt(contours, 80, 330, 300, m)
      stemAt(contours, 205, 180, 500, m, { flares: false })
      break
    case '=':
      barAt(contours, 80, 280, 300, m)
      barAt(contours, 80, 410, 300, m)
      break
    case '_':
      barAt(contours, 50, -55, 350, m)
      break
    case '•':
      contours.push(ellipse(140, 330, bar * 0.7, bar * 0.7, true, 24))
      break
    case '–':
      barAt(contours, 60, 360, 360, m)
      break
    case '—':
      barAt(contours, 40, 360, 640, m)
      break
    case '…':
      contours.push(ellipse(95, 55, bar * 0.55, bar * 0.55, true, 18))
      contours.push(ellipse(300, 55, bar * 0.55, bar * 0.55, true, 18))
      contours.push(ellipse(505, 55, bar * 0.55, bar * 0.55, true, 18))
      break
    case '%':
      contours.push(...ring(185, 500, 95, 95, bar, bar, 28, 2))
      contours.push(...ring(500, 180, 95, 95, bar, bar, 28, 2))
      diagonals(contours, [pt(100, 0), pt(650, CAP)], m)
      break

    default:
      break
  }

  return finish(contours, base, m, char, base)
}

function finish(contours, base, m, char, advanceBase) {
  if (char === ' ') {
    return {
      name: 'space',
      char,
      contours: [],
      advanceWidth: Math.round(advanceBase * m.widthFactor),
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    }
  }

  let next = scaleX(contours, m.widthFactor, base / 2)
  let box = bounds(next)
  next = translate(next, m.side - box.minX, 0)
  if (m.slant > 0) {
    next = shearX(next, m.slant)
    box = bounds(next)
    next = translate(next, m.side - box.minX, 0)
  }
  box = bounds(next)
  const advanceWidth = Math.round(box.maxX + m.side)
  return {
    name: char === '.' ? 'period' : char === '-' ? 'hyphen' : char,
    char,
    contours: next,
    advanceWidth,
    bounds: box,
  }
}

export const PROOF_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.'
export const ORIGINAL_CHARS = PROOF_CHARS + ",!?'\":;()[]/\\+=_•–—…%"
