import React, { useEffect, useMemo, useState } from 'react'
import { loadFontGeometry } from '../engine/anatomy-geometry.js'

const W = 1000
const H = 620
const BASELINE = 470
const SPECS = [
  { id: 'stem', label: 'Stem', part: 'Stem', char: 'R', xr: 0.12, yr: 0.56, shape: 'stem' },
  { id: 'counter', label: 'Counter', part: 'Counter', char: 'R', hole: true, xr: 0.52, yr: 0.4, shape: 'hole' },
  { id: 'bowl', label: 'Bowl', part: 'Bowl', char: 'R', xr: 0.68, yr: 0.3, shape: 'bowl' },
  { id: 'shoulder', label: 'Shoulder', part: 'Shoulder', char: 'r', xr: 0.62, yr: 0.18, shape: 'shoulder' },
  { id: 'leg', label: 'Leg', part: 'Leg', char: 'R', xr: 0.74, yr: 0.76, shape: 'leg' },
  { id: 'junction', label: 'Junction', part: 'Junction', char: 'R', xr: 0.43, yr: 0.48, shape: 'junction' },
  { id: 'serif', label: 'Serif', part: 'Serif', char: 'R', xr: 0.1, yr: 0.96, shape: 'serif' },
  { id: 'aperture', label: 'Aperture', part: 'Aperture', char: 'a', xr: 0.9, yr: 0.62, shape: 'aperture' },
  { id: 'eye', label: 'Eye', part: 'Eye', char: 'a', hole: true, xr: 0.48, yr: 0.3, shape: 'hole' },
  { id: 'bowl-a', label: 'Bowl / a', part: 'Bowl', char: 'a', xr: 0.42, yr: 0.24, shape: 'bowl-a' },
  { id: 'terminal', label: 'Terminal', part: 'Terminal', char: 'a', xr: 0.82, yr: 0.98, shape: 'terminal' },
  { id: 'descender', label: 'Descender', part: 'Descender', char: 'g', xr: 0.55, yr: 0.03, shape: 'descender' },
  { id: 'tail', label: 'Tail', part: 'Tail', char: 'g', xr: 0.78, yr: 0.9, shape: 'tail' },
]

function layout(geometry, caseMode = 'upper', showSerif = false) {
  if (!geometry) return null
  const { unitsPerEm, glyphs } = geometry
  const chars = caseMode === 'lower' ? ['r', 'g', 'a'] : ['R', 'g', 'a']
  if (chars.some((char) => !glyphs[char])) return null
  const totalAdvance = chars.reduce((sum, char) => sum + glyphs[char].advance, 0)
  const fontSize = Math.max(180, Math.min(340, (W * 0.64 * unitsPerEm) / totalAdvance))
  const scale = fontSize / unitsPerEm
  const totalWidth = totalAdvance * scale
  const startX = (W - totalWidth) / 2
  const origins = {}
  let cursor = startX
  for (const char of chars) {
    origins[char] = cursor
    cursor += glyphs[char].advance * scale
  }
  const point = (char, xr, yr) => {
    const glyph = glyphs[char]
    const box = glyph.box
    return [origins[char] + (box.x1 + (box.x2 - box.x1) * xr) * scale, BASELINE + (box.y1 + (box.y2 - box.y1) * yr) * scale]
  }
  const holeFor = (char) => {
    const glyph = glyphs[char]
    const hole = glyph.holes?.[0]
    if (!hole) return null
    return {
      ...hole,
      screen: [origins[char] + hole.center[0] * scale, BASELINE + hole.center[1] * scale],
    }
  }
  const upperIds = new Set(['stem', 'counter', 'bowl', 'leg', 'junction', 'serif', 'descender', 'tail'])
  const lowerIds = new Set(['shoulder', 'stem', 'aperture', 'eye', 'bowl-a', 'terminal', 'descender', 'tail'])
  const features = SPECS.filter((spec) => (caseMode === 'lower' ? lowerIds.has(spec.id) : upperIds.has(spec.id)) && (spec.id !== 'serif' || showSerif)).map((spec) => {
    const hole = spec.hole ? holeFor(spec.char) : null
    const anchor = hole?.screen || point(spec.char, spec.xr, spec.yr)
    return { ...spec, anchor, hole }
  })
  const left = features.filter((feature) => feature.anchor[0] < W / 2).sort((a, b) => a.anchor[1] - b.anchor[1])
  const right = features.filter((feature) => feature.anchor[0] >= W / 2).sort((a, b) => a.anchor[1] - b.anchor[1])
  const place = (list, side) => list.map((feature, index) => ({
    ...feature,
    side,
    labelX: side === 'left' ? 118 : 938,
    labelY: 78 + ((index + 0.5) / Math.max(1, list.length)) * 470,
  }))
  return {
    fontSize,
    scale,
    origins,
    baseline: BASELINE,
    chars,
    features: [...place(left, 'left'), ...place(right, 'right')],
    metrics: [
      { id: 'cap', label: 'Cap height', y: BASELINE + glyphs.R.box.y1 * scale },
      { id: 'x', label: 'X-height', y: BASELINE + glyphs.a.box.y1 * scale },
      { id: 'baseline', label: 'Baseline', y: BASELINE },
      { id: 'descender', label: 'Descender', y: BASELINE + glyphs.g.box.y2 * scale },
    ],
    glyphs,
  }
}

function highlightShape(feature, layout) {
  const [x, y] = feature.anchor
  const scale = layout.scale
  const size = 18 * scale
  const width = 60 * scale
  if (feature.shape === 'stem') return { type: 'rect', x: x - size, y: y - width / 2, width: size * 2, height: width }
  if (feature.shape === 'serif') return { type: 'rect', x: x - size, y: y - size * 1.6, width: size * 2.2, height: size * 3.2 }
  if (feature.shape === 'descender') return { type: 'rect', x: x - size, y: y - size * 2, width: size * 2, height: size * 4 }
  if (feature.shape === 'junction' || feature.shape === 'terminal' || feature.shape === 'tail') return { type: 'circle', cx: x, cy: y, r: size * 1.35 }
  const rx = feature.shape === 'aperture' ? size * 1.8 : size * 1.6
  const ry = feature.shape === 'leg' ? size * 2.4 : size * 1.6
  return { type: 'ellipse', cx: x, cy: y, rx, ry }
}

function lineEndX(feature) {
  return feature.side === 'left' ? feature.labelX + 45 : feature.labelX - 45
}

export function DynamicAnatomyStage({ font, selectedPart, onSelect, caseMode = 'upper', showSerif = false }) {
  const [geometry, setGeometry] = useState(null)
  const [status, setStatus] = useState('loading')
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    let cancelled = false
    setGeometry(null)
    setStatus('loading')
    loadFontGeometry(font)
      .then((next) => { if (!cancelled) { setGeometry(next); setStatus('ready') } })
      .catch(() => { if (!cancelled) setStatus('error') })
    return () => { cancelled = true }
  }, [font])

  const data = useMemo(() => layout(geometry, caseMode, showSerif), [geometry, caseMode, showSerif])
  const activePart = hovered || selectedPart

  if (status === 'error') {
    return <div className="anatomy-stage-status">Could not load outlines for {font.name}. The notes and atlas still work.</div>
  }
  if (!data) {
    return <div className="anatomy-stage-status">Reading outlines for {font.name}…</div>
  }

  return (
    <div className="anatomy-dynamic-stage" onMouseLeave={() => setHovered(null)}>
      <svg className="anatomy-dynamic-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${font.name} anatomy diagram with dynamic part highlights`}>
        <defs>
          {data.chars.map((char) => (
            <clipPath key={char} id={`anatomy-clip-${char}`} clipPathUnits="userSpaceOnUse">
              <path d={data.glyphs[char].path} transform={`translate(${data.origins[char]}, ${data.baseline}) scale(${data.scale})`} />
            </clipPath>
          ))}
          <filter id="anatomy-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.5" />
          </filter>
        </defs>

        {data.metrics.map((metric) => (
          <g key={metric.id} className="anatomy-dynamic-metric">
            <line x1="24" x2="976" y1={metric.y} y2={metric.y} />
            <text x="30" y={metric.y - 7}>{metric.label}</text>
          </g>
        ))}

        {data.chars.map((char) => (
          <path key={char} className="anatomy-dynamic-glyph" d={data.glyphs[char].path} transform={`translate(${data.origins[char]}, ${data.baseline}) scale(${data.scale})`} />
        ))}

        {data.features.map((feature) => {
          const active = feature.part === activePart
          if (!active) return null
          if (feature.hole) {
            return (
              <path
                key={feature.id}
                className="anatomy-dynamic-highlight hole"
                d={feature.hole.path}
                transform={`translate(${data.origins[feature.char]}, ${data.baseline}) scale(${data.scale})`}
              />
            )
          }
          const shape = highlightShape(feature, data)
          return (
            <g key={feature.id} clipPath={`url(#anatomy-clip-${feature.char})`} className="anatomy-dynamic-highlight">
              {shape.type === 'rect' ? <rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} /> : null}
              {shape.type === 'ellipse' ? <ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} /> : null}
              {shape.type === 'circle' ? <circle cx={shape.cx} cy={shape.cy} r={shape.r} /> : null}
            </g>
          )
        })}

        {data.features.map((feature) => (
          <g key={feature.id} className={`anatomy-dynamic-line ${feature.part === activePart ? 'is-active' : ''}`}>
            <line x1={lineEndX(feature)} y1={feature.labelY} x2={feature.anchor[0]} y2={feature.anchor[1]} />
            <circle cx={feature.anchor[0]} cy={feature.anchor[1]} r="2.2" />
          </g>
        ))}
      </svg>

      {data.features.map((feature) => (
        <button
          key={feature.id}
          type="button"
          className={`anatomy-callout anatomy-dynamic-callout ${feature.side} ${feature.part === activePart ? 'is-active' : ''}`}
          style={{ left: `${(feature.labelX / W) * 100}%`, top: `${(feature.labelY / H) * 100}%` }}
          onClick={() => onSelect(feature.part)}
          onFocus={() => setHovered(feature.part)}
          onBlur={() => setHovered(null)}
          onMouseEnter={() => setHovered(feature.part)}
          onMouseLeave={() => setHovered(null)}
          aria-pressed={feature.part === selectedPart}
        >
          {feature.label}
        </button>
      ))}

      <span className="anatomy-dynamic-font">{font.name}</span>
    </div>
  )
}
