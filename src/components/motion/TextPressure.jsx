import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'

const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect
const TAU = Math.PI * 2

function clamp(value, min, max) { return Math.min(max, Math.max(min, value)) }

export default function TextPressure({
  text = 'Compressa',
  fontFamily = 'Bricolage Motion',
  fontUrl = '',
  width = true,
  weight = true,
  italic = true,
  alpha = false,
  flex = true,
  stroke = false,
  scale = false,
  radius = 0.5,
  smoothing = 0.5,
  idle = 'none',
  idleSpeed = 1,
  clickRipple = true,
  textColor = 'currentColor',
  pressureColor = '',
  strokeColor = '#FF0000',
  strokeWidth = 3,
  className = '',
  minFontSize = 24,
}) {
  const hostRef = useRef(null)
  const titleRef = useRef(null)
  const spansRef = useRef([])
  const pointerRef = useRef({ x: 0, y: 0, seen: false, sx: 0, sy: 0 })
  const ripplesRef = useRef([])
  const frameRef = useRef(0)
  const [fontSize, setFontSize] = useState(minFontSize)
  const [scaleY, setScaleY] = useState(1)
  const chars = Array.from(text)

  useIsoLayout(() => {
    const host = hostRef.current
    if (!host) return undefined
    const resize = () => {
      const rect = host.getBoundingClientRect()
      const next = Math.max(minFontSize, rect.width / Math.max(1, chars.length * 0.58))
      setFontSize(next)
      setScaleY(scale ? Math.max(1, rect.height / next) : 1)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    return () => observer.disconnect()
  }, [chars.length, minFontSize, scale])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const pointer = pointerRef.current
    const move = (event) => {
      const rect = host.getBoundingClientRect()
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.seen = true
      if (pointer.sx === 0) { pointer.sx = pointer.x; pointer.sy = pointer.y }
    }
    const touch = (event) => {
      const t = event.touches?.[0]
      if (t) move(t)
    }
    const leave = () => { pointer.seen = false }
    const press = (event) => {
      if (!clickRipple) return
      const ripples = ripplesRef.current
      ripples.push({ x: event.clientX, y: event.clientY, start: performance.now() })
      if (ripples.length > 5) ripples.shift()
    }
    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('touchstart', touch, { passive: true })
    window.addEventListener('touchmove', touch, { passive: true })
    window.addEventListener('touchend', leave)
    document.documentElement.addEventListener('mouseleave', leave)
    host.addEventListener('pointerdown', press)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('touchstart', touch)
      window.removeEventListener('touchmove', touch)
      window.removeEventListener('touchend', leave)
      document.documentElement.removeEventListener('mouseleave', leave)
      host.removeEventListener('pointerdown', press)
      cancelAnimationFrame(frameRef.current)
    }
  }, [clickRipple])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const pointer = pointerRef.current
    let clock = 0
    let last = performance.now()

    const tick = (now) => {
      frameRef.current = 0
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      clock += dt * idleSpeed
      const rect = host.getBoundingClientRect()
      const lx = pointer.seen ? pointer.x : rect.left + rect.width / 2
      const ly = pointer.seen ? pointer.y : rect.top + rect.height / 2
      const follow = 1 - Math.exp(-dt / (0.035 + smoothing * 0.28))
      pointer.sx += (lx - pointer.sx) * follow
      pointer.sy += (ly - pointer.sy) * follow
      const reach = Math.max(rect.width * radius, 60)
      const spans = spansRef.current
      spans.forEach((span, index) => {
        if (!span) return
        const box = span.getBoundingClientRect()
        const cx = box.left + box.width / 2
        const cy = box.top + box.height / 2
        const distance = Math.hypot(pointer.sx - cx, pointer.sy - cy)
        let pressure = reduce ? 0.25 : clamp(1 - distance / reach, 0, 1)
        if (idle !== 'none' && !pointer.seen && !reduce) {
          const phase = (index / Math.max(1, spans.length - 1)) * TAU - clock * (idle === 'pulse' ? 2 : 1.4)
          pressure = Math.max(pressure, (0.5 + 0.5 * Math.cos(phase)) ** 3 * (idle === 'pulse' ? 0.42 : 0.7))
        }
        for (const ripple of ripplesRef.current) {
          const age = (now - ripple.start) / 1000
          if (age > 1.35) continue
          const band = Math.abs(Math.hypot(ripple.x - cx, ripple.y - cy) - age * reach * 1.4)
          pressure = Math.max(pressure, clamp(1 - band / 90, 0, 1) * (1 - age / 1.35) ** 2)
        }
        const wdth = width ? Math.round(75 + pressure * 25) : 100
        const wght = weight ? Math.round(200 + pressure * 600) : 400
        const italicAngle = italic ? -(pressure * 7) : 0
        const stretch = width ? 0.86 + pressure * 0.28 : 1
        span.style.fontVariationSettings = `'wght' ${wght}, 'wdth' ${wdth}`
        span.style.transform = `scaleX(${stretch.toFixed(3)}) skewX(${italicAngle.toFixed(2)}deg)`
        span.style.opacity = alpha ? (0.32 + pressure * 0.68).toFixed(3) : '1'
        span.style.color = pressureColor
          ? `color-mix(in oklab, ${pressureColor} ${Math.round(pressure * 100)}%, ${textColor})`
          : textColor
        span.style.webkitTextStroke = stroke && strokeWidth ? `${strokeWidth}px ${strokeColor}` : ''
      })
      ripplesRef.current = ripplesRef.current.filter((ripple) => now - ripple.start < 1350)
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [alpha, idle, idleSpeed, italic, pressureColor, radius, smoothing, stroke, strokeColor, strokeWidth, textColor, width, weight])

  const style = {
    fontFamily,
    fontSize,
    lineHeight: 0.9,
    margin: 0,
    textAlign: 'center',
    userSelect: 'none',
    whiteSpace: 'nowrap',
    fontWeight: 200,
    width: '100%',
    color: textColor,
    display: flex ? 'flex' : 'block',
    justifyContent: flex ? 'space-between' : undefined,
    transform: `scale(1, ${scaleY})`,
    transformOrigin: 'center top',
    '--tp-stroke': `${strokeWidth}px`,
    '--tp-stroke-color': strokeColor,
  }

  return (
    <div ref={hostRef} className={`text-pressure ${className}`.trim()} style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      {fontUrl ? <style>{`@import url('${fontUrl}');`}</style> : null}
      <h1 ref={titleRef} aria-label={text} className={`text-pressure-title ${stroke ? 'is-stroke' : ''}`} style={style}>
        {chars.map((char, index) => (
          <span
            key={`${char}-${index}`}
            ref={(node) => { spansRef.current[index] = node }}
            aria-hidden="true"
            data-char={char}
            style={{ display: 'inline-block', transformOrigin: 'center bottom', willChange: 'transform, font-variation-settings, color' }}
          >
            {char}
          </span>
        ))}
      </h1>
    </div>
  )
}
