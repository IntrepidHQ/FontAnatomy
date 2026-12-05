import React, { Fragment, useEffect, useMemo, useRef } from 'react'

const parse = (value) => new Map(String(value).split(',').map((part) => {
  const [key, raw] = part.trim().split(/\s+/)
  return [String(key || '').replace(/['"]/g, ''), Number(raw)]
}).filter(([key, value]) => key && Number.isFinite(value)))

function strength(distance, radius, falloff) {
  if (distance >= radius) return 0
  const t = 1 - distance / radius
  if (falloff === 'exponential') return t * t
  if (falloff === 'gaussian') return (Math.exp(-2 * (distance / radius) ** 2) - Math.exp(-2)) / (1 - Math.exp(-2))
  return t
}

export default function VariableProximity({
  label = '',
  className = '',
  fromFontVariationSettings = "'wght' 400, 'opsz' 9",
  toFontVariationSettings = "'wght' 1000, 'opsz' 40",
  containerRef,
  radius = 80,
  falloff = 'linear',
  smoothing = 0.2,
  fromColor,
  toColor,
  scale = 1,
  lift = 0,
  idleWave = false,
  fontSize,
  style,
}) {
  const rootRef = useRef(null)
  const letterRefs = useRef([])
  const stateRef = useRef({ pointer: { x: 0, y: 0, active: false }, levels: [], starts: [] })
  const axes = useMemo(() => {
    const from = parse(fromFontVariationSettings)
    const to = parse(toFontVariationSettings)
    return [...from.keys()].map((axis) => ({ axis, a: from.get(axis), b: to.get(axis) ?? from.get(axis) }))
  }, [fromFontVariationSettings, toFontVariationSettings])
  const words = label.split(' ')
  let letterIndex = 0

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const state = stateRef.current
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let last = performance.now()
    let clock = 0
    let visible = true

    const measureStarts = () => {
      state.starts = letterRefs.current.map((letter) => {
        if (!letter) return 0
        const rect = letter.getBoundingClientRect()
        return rect.left + rect.width / 2
      })
    }

    const tick = (now) => {
      frame = 0
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      clock += dt
      const area = containerRef?.current?.getBoundingClientRect()
      const pointer = state.pointer
      if (area && pointer.active) {
        const dx = Math.max(area.left - pointer.x, 0, pointer.x - area.right)
        const dy = Math.max(area.top - pointer.y, 0, pointer.y - area.bottom)
        if (dx * dx + dy * dy > radius * radius) pointer.active = false
      }
      const letters = letterRefs.current
      letters.forEach((letter, index) => {
        if (!letter) return
        const rect = letter.getBoundingClientRect()
        const cx = rect.left + rect.width / 2
        const cy = rect.top + rect.height / 2
        let target = pointer.active ? strength(Math.hypot(pointer.x - cx, pointer.y - cy), radius, falloff) : 0
        if (!reduce && idleWave && !pointer.active) {
          const starts = state.starts
          const left = starts[0] || cx
          const right = starts[starts.length - 1] || cx
          const position = (cx - left) / Math.max(1, right - left)
          target = Math.max(target, 0.5 + 0.5 * Math.cos((position * 2 - clock * 0.55) * Math.PI * 2))
        }
        const current = state.levels[index] || 0
        const next = reduce ? 0 : current + (target - current) * (1 - Math.exp(-dt / (0.02 + smoothing * 0.35)))
        state.levels[index] = next
        const settings = axes.map(({ axis, a, b }) => `'${axis}' ${(a + (b - a) * next).toFixed(2)}`).join(', ')
        letter.style.fontVariationSettings = settings
        if (fromColor || toColor) {
          const pct = Math.round((1 - next) * 100)
          letter.style.color = `color-mix(in oklab, ${fromColor || 'currentColor'} ${pct}%, ${toColor || 'currentColor'})`
        }
        const grow = 1 + (scale - 1) * next
        letter.style.transform = `translateY(${(-lift * next).toFixed(3)}em) scale(${grow.toFixed(3)})`
      })
      if ((pointer.active || idleWave || !reduce) && visible) frame = requestAnimationFrame(tick)
      else last = 0
    }

    const wake = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick) } }
    const move = (event) => {
      if (!root.getBoundingClientRect) return
      state.pointer.x = event.clientX
      state.pointer.y = event.clientY
      state.pointer.active = true
      measureStarts()
      wake()
    }
    const touch = (event) => { const t = event.touches?.[0]; if (t) move(t) }
    const leave = () => { state.pointer.active = false; wake() }
    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('touchmove', touch, { passive: true })
    window.addEventListener('touchend', leave)
    window.addEventListener('scroll', wake, { passive: true, capture: true })
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake() })
    observer.observe(root)
    measureStarts()
    wake()
    return () => {
      visible = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('mousemove', move)
      window.removeEventListener('touchmove', touch)
      window.removeEventListener('touchend', leave)
      window.removeEventListener('scroll', wake, { capture: true })
    }
  }, [axes, containerRef, falloff, fromColor, idleWave, lift, radius, scale, smoothing, toColor])

  return (
    <span
      ref={rootRef}
      className={`variable-proximity ${className}`.trim()}
      style={{
        display: 'inline',
        ...(fontSize ? { fontSize: typeof fontSize === 'number' ? `${fontSize}px` : fontSize } : {}),
        ...style,
      }}
    >
      {words.map((word, wordIndex) => (
        <Fragment key={`${word}-${wordIndex}`}>
          <span data-word="" style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
            {word.split('').map((letter) => {
              const index = letterIndex++
              return (
                <span
                  key={`${letter}-${index}`}
                  ref={(node) => { letterRefs.current[index] = node }}
                  aria-hidden="true"
                  style={{ display: 'inline-block', transformOrigin: '50% 80%', fontVariationSettings: fromFontVariationSettings }}
                >
                  {letter}
                </span>
              )
            })}
            {wordIndex < words.length - 1 ? <span style={{ display: 'inline-block' }}>&nbsp;</span> : null}
          </span>
        </Fragment>
      ))}
      <span className="sr-only">{label}</span>
    </span>
  )
}
