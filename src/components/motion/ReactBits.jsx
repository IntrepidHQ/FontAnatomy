import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const easeOut = (t) => 1 - (1 - t) ** 3

/* ── CountUp ───────────────────────────────────────────────────────────── */
export function CountUp({
  from = 0, to = 100, duration = 2, delay = 0, decimals, separator = ',',
  prefix = '', suffix = '', className = '', style, direction = 'up', trigger = 'view',
  startWhen = true, replayOnHover = false, loop = false, loopDelay = 1200, onStart, onEnd,
}) {
  const ref = useRef(null)
  const [value, setValue] = useState(direction === 'down' ? to : from)
  const [started, setStarted] = useState(false)
  const places = decimals ?? Math.max(String(from).split('.')[1]?.length || 0, String(to).split('.')[1]?.length || 0)

  useEffect(() => {
    if (!startWhen) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setValue(direction === 'down' ? from : to); onEnd?.(); return undefined }
    let alive = true
    let hold = 0
    const run = () => {
      if (!alive) return
      setStarted(true)
      setValue(direction === 'down' ? to : from)
      onStart?.()
      const start = performance.now()
      const a = direction === 'down' ? to : from
      const b = direction === 'down' ? from : to
      const tick = (now) => {
        if (!alive) return
        const elapsed = Math.max(0, now - start - delay * 1000) / 1000
        const t = clamp(elapsed / Math.max(0.001, duration), 0, 1)
        const next = a + (b - a) * easeOut(t)
        setValue(next)
        if (t < 1) requestAnimationFrame(tick)
        else {
          setValue(b)
          onEnd?.()
          if (loop) hold = window.setTimeout(run, loopDelay)
        }
      }
      requestAnimationFrame(tick)
    }
    if (trigger === 'load') { run(); return () => { alive = false; window.clearTimeout(hold) } }
    const node = ref.current
    if (!node) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer.disconnect(); run() }
    }, { threshold: 0.2 })
    observer.observe(node)
    return () => { alive = false; window.clearTimeout(hold); observer.disconnect() }
  }, [delay, direction, duration, from, loop, loopDelay, onEnd, onStart, startWhen, to, trigger])

  const replay = () => {
    if (!replayOnHover || !started) return
    const start = performance.now()
    const tick = (now) => {
      const t = clamp((now - start) / (duration * 1000), 0, 1)
      setValue(direction === 'down' ? to + (from - to) * easeOut(t) : from + (to - from) * easeOut(t))
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  const base = useMemo(() => Math.abs(value).toFixed(places), [places, value])
  const [integer, fraction] = base.split('.')
  const grouped = separator ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : integer
  const body = `${grouped}${fraction ? `.${fraction}` : ''}`
  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums', ...style }} onPointerEnter={replayOnHover ? replay : undefined}>
      {prefix}{body}{suffix}
    </span>
  )
}

/* ── ScrollVelocity ────────────────────────────────────────────────────── */
export function ScrollVelocity({
  texts = [], velocity = 80, fontSize, fontWeight, color, separator = ' ✦ ',
  skewWithVelocity = 0, draggable = false, outlineAlternate = false, fadeEdges = true,
  numCopies = 5, className = '', pauseOnHover = false, gap = 0,
}) {
  const hostRef = useRef(null)
  const rowRefs = useRef([])
  const offsets = useRef([])
  const hovered = useRef(false)
  const dragging = useRef({ active: false, x: 0, index: -1, moved: false })
  const [dragRow, setDragRow] = useState(-1)

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let scroll = 0
    let previousScroll = window.scrollY
    const onScroll = () => {
      const delta = Math.abs(window.scrollY - previousScroll)
      previousScroll = window.scrollY
      scroll = Math.min(8, scroll + delta * 0.02)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      if (reduce) {
        rowRefs.current.forEach((row) => { if (row) row.style.transform = 'translate3d(0,0,0)' })
        frame = requestAnimationFrame(tick)
        return
      }
      last = now
      scroll *= 0.9
      rowRefs.current.forEach((row, index) => {
        if (!row) return
        const base = index % 2 ? -velocity : velocity
        const sign = Math.sign(base)
        const speed = (base + sign * scroll) * dt
        const isHovered = hovered.current && !dragging.current.active
        offsets.current[index] = (offsets.current[index] ?? 0) + (isHovered ? speed * 0.08 : speed)
        const width = row.scrollWidth / Math.max(1, numCopies)
        let offset = offsets.current[index] % Math.max(1, width)
        if (offset > 0) offset -= width
        row.style.transform = `translate3d(${offset}px,0,0) skewX(${(Math.abs(speed) * skewWithVelocity / 12).toFixed(2)}deg)`
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll) }
  }, [numCopies, skewWithVelocity, velocity])

  const pointerDown = (index, event) => {
    if (!draggable) return
    dragging.current = { active: true, x: event.clientX, index, moved: false }
    setDragRow(index)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const pointerMove = (event) => {
    if (!dragging.current.active) return
    const delta = event.clientX - dragging.current.x
    if (Math.abs(delta) > 2) dragging.current.moved = true
    offsets.current[dragging.current.index] = (offsets.current[dragging.current.index] ?? 0) + delta
    dragging.current.x = event.clientX
  }
  const pointerUp = (event) => {
    if (!dragging.current.active) return
    dragging.current.active = false
    setDragRow(-1)
    event.currentTarget.releasePointerCapture?.(event.pointerId)
  }

  return (
    <div ref={hostRef} className={`sv ${className}`.trim()} aria-label={texts.join(' ')}
      style={{ width: '100%', overflow: 'hidden', ...(fadeEdges ? { maskImage: 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)' } : {}) }}
      onPointerEnter={() => { hovered.current = true }} onPointerLeave={() => { hovered.current = false }}
    >
      {texts.map((text, index) => (
        <div key={index} className="sv-row" style={{
          overflow: 'hidden', whiteSpace: 'nowrap', cursor: draggable ? (dragRow === index ? 'grabbing' : 'grab') : 'default',
          touchAction: draggable ? 'pan-y' : 'auto',
        }}
          onPointerDown={(event) => pointerDown(index, event)} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
          <div ref={(node) => { rowRefs.current[index] = node }} style={{
            display: 'flex', whiteSpace: 'nowrap', width: 'max-content', willChange: 'transform',
            fontSize: fontSize ?? 'clamp(3rem, 7vw, 7.5rem)', fontWeight: fontWeight ?? 700, color: color ?? 'inherit',
            lineHeight: 0.92, letterSpacing: '-0.035em',
            WebkitTextFillColor: outlineAlternate && index % 2 ? 'transparent' : undefined,
            WebkitTextStroke: outlineAlternate && index % 2 ? '1.5px currentColor' : undefined,
          }}>
            {Array.from({ length: numCopies }).map((_, copy) => (
              <span key={copy} style={{ display: 'inline-flex', flexShrink: 0 }} aria-hidden={copy > 0 ? 'true' : undefined}>
                {text}{separator ? <span style={{ padding: `0 ${gap / 2 || 0}px` }}>{separator}</span> : '\u00A0'}
              </span>
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">{texts.join(' ')}</span>
    </div>
  )
}

/* ── TrueFocus ─────────────────────────────────────────────────────────── */
export function TrueFocus({
  sentence = 'True Focus', separator = ' ', focusStyle = 'brackets', borderColor = '#111',
  highlightColor, glowColor = 'transparent', focusScale = 1, blurAmount = 3,
  unfocusedOpacity = 1, easing = 'smooth', order = 'sequential', manualMode = false,
  animationDuration = 0.5, pauseBetweenAnimations = 1, cornerSize = 16, borderWidth = 2,
}) {
  const words = sentence.split(separator).filter(Boolean)
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState(null)
  const hostRef = useRef(null)
  const wordRefs = useRef([])
  const active = words.length ? index % words.length : -1
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (manualMode || words.length < 2 || reduce) return undefined
    const id = setInterval(() => setIndex((current) => order === 'random'
      ? (current + 1 + Math.floor(Math.random() * (words.length - 1))) % words.length
      : (current + 1) % words.length), (animationDuration + pauseBetweenAnimations) * 1000)
    return () => clearInterval(id)
  }, [animationDuration, manualMode, order, pauseBetweenAnimations, reduce, words.length])

  useIso(() => {
    const host = hostRef.current
    const word = wordRefs.current[active]
    if (!host || !word) return undefined
    const measure = () => {
      const box = host.getBoundingClientRect()
      const w = word.getBoundingClientRect()
      setRect({ x: w.left - box.left, y: w.top - box.top, width: w.width, height: w.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    wordRefs.current.forEach((node) => node && observer.observe(node))
    return () => observer.disconnect()
  }, [active, sentence, separator])

  const frame = rect && { x: rect.x - 10, y: rect.y - 10, width: rect.width + 20, height: rect.height + 20 }
  const transition = `all ${animationDuration}s ${easing === 'spring' ? 'cubic-bezier(.34,1.56,.64,1)' : 'cubic-bezier(.65,0,.35,1)'}`
  const corner = (name) => {
    const size = cornerSize
    const positions = {
      'tl': { left: -borderWidth, top: -borderWidth, width: size, height: size, borderRight: 0, borderBottom: 0 },
      'tr': { right: -borderWidth, top: -borderWidth, width: size, height: size, borderLeft: 0, borderBottom: 0 },
      'bl': { left: -borderWidth, bottom: -borderWidth, width: size, height: size, borderRight: 0, borderTop: 0 },
      'br': { right: -borderWidth, bottom: -borderWidth, width: size, height: size, borderLeft: 0, borderTop: 0 },
    }
    return { position: 'absolute', border: `${borderWidth}px solid ${borderColor}`, ...positions[name], transition }
  }

  return (
    <div ref={hostRef} style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: '0.35em', userSelect: 'none' }}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} ref={(node) => { wordRefs.current[i] = node }} onMouseEnter={() => manualMode && setIndex(i)}
          style={{ position: 'relative', display: 'inline-block', cursor: manualMode ? 'pointer' : 'default', filter: i === active ? 'blur(0)' : `blur(${blurAmount}px)`, opacity: i === active ? 1 : unfocusedOpacity, transform: `scale(${i === active ? focusScale : 1})`, transition: `filter ${animationDuration}s, opacity ${animationDuration}s, transform ${animationDuration}s`, zIndex: 1 }}>
          {word}
        </span>
      ))}
      {rect && active >= 0 ? (
        <span aria-hidden="true" style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.width, height: frame.height, pointerEvents: 'none', transition, zIndex: 0 }}>
          {focusStyle === 'brackets' ? ['tl', 'tr', 'bl', 'br'].map((name) => <i key={name} style={corner(name)} />) : null}
          {focusStyle === 'box' ? <i style={{ position: 'absolute', inset: 0, border: `${borderWidth}px solid ${borderColor}`, boxShadow: glowColor !== 'transparent' ? `0 0 10px ${glowColor}` : undefined, transition }} /> : null}
          {focusStyle === 'underline' ? <i style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: borderWidth, background: borderColor, transition }} /> : null}
          {focusStyle === 'highlight' ? <i style={{ position: 'absolute', inset: '8% -2%', background: highlightColor || `color-mix(in srgb, ${borderColor} 24%, transparent)`, borderRadius: 4, transition }} /> : null}
        </span>
      ) : null}
    </div>
  )
}

/* ── DecryptedText ─────────────────────────────────────────────────────── */
export function DecryptedText({
  text = '', speed = 45, maxIterations = 12, sequential = true, revealDirection = 'start',
  useOriginalCharsOnly = false, characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%+/—',
  className = '', parentClassName = '', encryptedClassName = '', animateOn = 'hover',
  effect = 'fade', scrambleColor = '', loop = false, loopDelay = 2000, hoverRadius = 0,
}) {
  const chars = useMemo(() => Array.from(String(text)), [text])
  const [shown, setShown] = useState(text)
  const [animating, setAnimating] = useState(false)
  const hostRef = useRef(null)
  const timer = useRef(0)
  const runRef = useRef(0)

  const order = () => {
    const indexes = chars.map((char, i) => (/\s/.test(char) ? -1 : i)).filter((i) => i >= 0)
    if (revealDirection === 'end') return indexes.reverse()
    if (revealDirection === 'center') { const mid = chars.length / 2; return indexes.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)) }
    if (revealDirection === 'random') return indexes.sort(() => Math.random() - 0.5)
    return indexes
  }

  const play = () => {
    if (animating) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(text); return }
    const pool = useOriginalCharsOnly ? [...new Set(chars.filter((char) => !/\s/.test(char)))] : Array.from(characters)
    const sequence = order()
    const total = sequential ? sequence.length : maxIterations
    let step = 0
    setAnimating(true)
    const tick = () => {
      step += 1
      const next = chars.map((char, index) => {
        if (/\s/.test(char)) return char
        if (sequential) {
          const rank = sequence.indexOf(index)
          if (rank >= 0 && rank < step) return char
        } else if (step >= total) return char
        return pool[Math.floor(Math.random() * pool.length)] || char
      })
      setShown(next.join(''))
      if (step < total + 2) timer.current = window.setTimeout(tick, speed)
      else {
        setShown(text)
        setAnimating(false)
        if (loop) window.setTimeout(() => { runRef.current += 1; play() }, loopDelay)
      }
    }
    tick()
  }

  useEffect(() => {
    if (animateOn !== 'view' && animateOn !== 'inViewHover') return undefined
    const host = hostRef.current
    if (!host) return undefined
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { observer.disconnect(); play() } }, { threshold: 0.3 })
    observer.observe(host)
    return () => observer.disconnect()
  }, [animateOn, text])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <span ref={hostRef} className={parentClassName} style={{ display: 'inline-block', whiteSpace: 'pre-wrap', color: scrambleColor || undefined }}
      onMouseEnter={animateOn === 'hover' || animateOn === 'inViewHover' ? play : undefined}
      onClick={animateOn === 'click' ? play : undefined} role={animateOn === 'click' ? 'button' : undefined} tabIndex={animateOn === 'click' ? 0 : undefined}
      onKeyDown={animateOn === 'click' ? (event) => { if (event.key === 'Enter' || event.key === ' ') play() } : undefined}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" style={{ transition: effect === 'fade' ? 'color .4s, opacity .4s' : undefined }}>
        {Array.from(shown).map((char, index) => (
          <span key={index} className={char === chars[index] ? className : encryptedClassName} style={{ display: 'inline-block', opacity: char === chars[index] ? 1 : effect === 'fade' ? 0.55 : 1, transform: effect === 'flip' && char !== chars[index] ? 'rotateX(35deg)' : undefined }}>
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </span>
    </span>
  )
}

/* ── CurvedLoop ────────────────────────────────────────────────────────── */
export function CurvedLoop({
  marqueeText = '', speed = 2, className = '', curveAmount = 300, direction = 'left',
  interactive = true, pauseOnHover = false, color = 'currentColor', edgeFade = 0,
  shape = 'arc', fontSize = 96, fontWeight = 700, letterSpacing = 0, outline = false,
  separator = ' ✦ ', separatorColor, scrollBoost = 0, fitHeight = false,
}) {
  const pathId = `loop-${useMemo(() => Math.random().toString(36).slice(2), [])}`
  const hostRef = useRef(null)
  const pathRef = useRef(null)
  const textPathRef = useRef(null)
  const offset = useRef(50)
  const [length, setLength] = useState(0)
  const [textLen, setTextLen] = useState(0)
  const [drag, setDrag] = useState(false)
  const [hover, setHover] = useState(false)
  const body = `${marqueeText}${separator}`
  // Repeat the copy so the string is longer than the path on both sides of
  // its centre: the marquee tiles seamlessly instead of scrolling off the
  // path and vanishing. One extra copy of slack covers a font loading late
  // and widening the glyphs after the first measure.
  const repeats = textLen > 0 && length > 0 ? Math.max(1, Math.ceil((2 * length + textLen) / textLen)) : 1
  const plain = body.repeat(repeats)
  // Percent of path length one copy occupies; the offset wraps by this span.
  const span = textLen > 0 && length > 0 ? (textLen / length) * 100 : 100
  const spanRef = useRef(100)
  const wrapOffset = (value) => { const s = spanRef.current; if (!s || s <= 0) return value; return ((value % s) + s) % s }

  useEffect(() => { spanRef.current = span })

  useIso(() => {
    const path = pathRef.current
    const textEl = textPathRef.current
    if (path) setLength(path.getTotalLength())
    if (textEl) {
      const measured = textEl.getComputedTextLength()
      if (measured > 0) setTextLen(measured / Math.max(1, repeats))
    }
  }, [shape, curveAmount, fontSize, marqueeText, separator])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let visible = true
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!drag && visible && !(pauseOnHover && hover) && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        offset.current += (direction === 'right' ? 1 : -1) * speed * 1.2 * dt
        offset.current = wrapOffset(offset.current)
        if (textPathRef.current) textPathRef.current.setAttribute('startOffset', `${offset.current}%`)
      }
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    if (hostRef.current) observer.observe(hostRef.current)
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect() }
  }, [direction, drag, hover, pauseOnHover, speed])

  const down = (event) => { if (interactive) { setDrag(true); event.currentTarget.setPointerCapture?.(event.pointerId) } }
  const move = (event) => { if (!drag) return; const width = event.currentTarget.getBoundingClientRect().width || 1; offset.current = wrapOffset(offset.current + (event.movementX / width) * 100); textPathRef.current?.setAttribute('startOffset', `${offset.current}%`) }
  const up = () => setDrag(false)
  // Open paths stay inside the viewBox with room for the end glyphs: the
  // old -100/1540 endpoints put glyphs outside the stage, so the marquee
  // was always clipped at both ends, and even flush 0/1440 ends clip
  // because the end glyphs sit rotated on the curve and their corners poke
  // past the edge. The circle viewBox carries padding for the glyph ring,
  // which stands taller than the path itself.
  const d = shape === 'circle'
    ? `M-420,0 A420,420 0 1,1 420,0 A420,420 0 1,1 -420,0`
    : shape === 'wave'
      ? `M80,60 C300,${60 - curveAmount * 0.3} 900,${60 + curveAmount * 0.3} 1360,60`
      : shape === 'line'
        ? 'M80,60 L1360,60'
        : `M80,30 Q720,${30 + curveAmount} 1360,30`
  const viewBox = shape === 'circle' ? '-560 -560 1120 1120' : '0 0 1440 240'

  return (
    <div ref={hostRef} style={{ position: 'relative', width: '100%', overflow: 'hidden', cursor: interactive ? (drag ? 'grabbing' : 'grab') : 'default', touchAction: interactive ? 'pan-y' : 'auto', maskImage: edgeFade ? 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' : undefined, ...(fitHeight ? { height: '100%' } : {}) }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => { setHover(false); up() }}>
      <svg viewBox={viewBox} style={{ width: '100%', height: fitHeight ? '100%' : 'auto', display: 'block', fontFamily: 'inherit', fontSize, fontWeight, letterSpacing, fill: color, userSelect: 'none', overflow: 'visible' }} role="img" aria-label={marqueeText}>
        <path ref={pathRef} id={pathId} d={d} fill="none" stroke="transparent" />
        <text className={className} fill={outline ? 'none' : color} stroke={outline ? color : 'none'} strokeWidth={outline ? 1.5 : 0}>
          <textPath ref={textPathRef} href={`#${pathId}`} startOffset="50%" textAnchor="middle">{plain}</textPath>
        </text>
      </svg>
    </div>
  )
}

/* ── TechText ──────────────────────────────────────────────────────────── */
export function TechText({
  text = 'Craydl', fontFamily = '', fontWeight = 600, fontSize = 120, letterSpacing = -0.04,
  color = 'currentColor', accentColor = 'currentColor', align = 'center', dashed = true,
  specks = 12, selection = true, labels = true, reveal = 'letter', intro = 'none', guides = false, autoPlay = false, className = '', style,
}) {
  const hostRef = useRef(null)
  const letterRefs = useRef([])
  const [active, setActive] = useState(-1)
  const [frame, setFrame] = useState(null)
  const [clock, setClock] = useState(0)
  const hovering = useRef(false)
  const chars = Array.from(text)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const tween = gsap.fromTo(host, { opacity: 0, y: 18, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out' })
    return () => tween.kill()
  }, [])

  useEffect(() => {
    if (!autoPlay) return undefined
    const id = window.setInterval(() => {
      if (hovering.current) return
      setActive((current) => (current + 1) % chars.length)
    }, 1200)
    return () => window.clearInterval(id)
  }, [autoPlay, chars.length])

  useIso(() => {
    if (!hostRef.current) return undefined
    const resize = () => {
      const host = hostRef.current
      if (!host) return
      const width = host.clientWidth
      const size = Math.min(fontSize, width / Math.max(1, chars.length * 1.12))
      host.style.setProperty('--tech-size', `${size}px`)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(hostRef.current)
    return () => observer.disconnect()
  }, [chars.length, fontSize])

  useIso(() => {
    const host = hostRef.current
    if (!host) return
    if (reveal === 'off') { setFrame(null); return }
    const node = letterRefs.current[active]
    if (!node) return
    const box = host.getBoundingClientRect()
    if (reveal === 'area') {
      setFrame({ x: 8, y: 8, w: box.width - 16, h: box.height - 16 })
      return
    }
    const r = node.getBoundingClientRect()
    setFrame({ x: r.left - box.left - 8, y: r.top - box.top - 8, w: r.width + 16, h: r.height + 16 })
  }, [active, chars.length, reveal])

  useEffect(() => {
    if (!guides && !specks) return undefined
    let frameId = 0
    let last = 0
    const tick = (now) => {
      if (now - last > 120) { setClock(now / 1000); last = now }
      frameId = requestAnimationFrame(tick)
    }
    setClock(performance.now() / 1000)
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [guides, specks])

  const locate = (event) => {
    const host = hostRef.current
    if (!host) return
    const box = host.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top
    let best = -1
    let bestDistance = Infinity
    letterRefs.current.forEach((node, index) => {
      if (!node) return
      const r = node.getBoundingClientRect()
      const dx = x - (r.left - box.left + r.width / 2)
      const dy = y - (r.top - box.top + r.height / 2)
      const distance = Math.hypot(dx, dy)
      if (distance < bestDistance) { bestDistance = distance; best = index }
    })
    const next = bestDistance < 100 ? best : -1
    setActive(next)
    if (next >= 0) {
      if (reveal === 'off') { setFrame(null); return }
      if (reveal === 'area') {
        setFrame({ x: 8, y: 8, w: box.width - 16, h: box.height - 16 })
        return
      }
      const node = letterRefs.current[next]
      const r = node.getBoundingClientRect()
      setFrame({ x: r.left - box.left - 8, y: r.top - box.top - 8, w: r.width + 16, h: r.height + 16 })
    } else setFrame(null)
  }

  const hostStyle = {
    position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
    textAlign: 'center',
    fontFamily: fontFamily || 'inherit', fontWeight, fontSize: 'var(--tech-size)', letterSpacing: `${letterSpacing}em`, color, userSelect: 'none', touchAction: 'pan-y', ...style,
  }

  return (
    <div ref={hostRef} className={`tech-text ${className}`.trim()} style={hostStyle} onPointerMove={(event) => { hovering.current = true; locate(event) }} onPointerEnter={() => { hovering.current = true }} onPointerLeave={() => { hovering.current = false; setActive(-1); setFrame(null) }} role="img" aria-label={text}>
      {guides ? <span aria-hidden="true" style={{ position: 'absolute', inset: '12% 2%', borderTop: `1px dashed ${accentColor}`, borderBottom: `1px dashed ${accentColor}`, opacity: 0.35 }} /> : null}
      <span style={{ position: 'relative', display: 'inline-flex', whiteSpace: 'nowrap' }}>
        {chars.map((char, index) => (
          <span key={`${char}-${index}`} ref={(node) => { letterRefs.current[index] = node }} style={{
            position: 'relative', display: 'inline-block', lineHeight: 0.9,
            WebkitTextStroke: active === index ? `1px ${accentColor}` : undefined,
            color: active === index ? 'transparent' : color,
            transform: active === index ? 'translateY(-4px)' : undefined,
            transition: 'transform .25s cubic-bezier(.2,.8,.2,1), color .2s',
          }}>{char === ' ' ? '\u00A0' : char}</span>
        ))}
      </span>
      {frame && selection && reveal !== 'off' ? <span aria-hidden="true" style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.w, height: frame.h, border: `1px ${dashed ? 'dashed' : 'solid'} ${accentColor}`, transition: 'all .15s linear' }}>
        {labels ? <span style={{ position: 'absolute', left: 0, top: -15, fontSize: 9, fontFamily: 'monospace', letterSpacing: 0, color: accentColor, background: 'var(--paper, #f4f3ec)', padding: '1px 3px' }}>{reveal === 'area' ? 'AREA' : chars[active]} · {Math.round(frame.w)}×{Math.round(frame.h)}</span> : null}
        {Array.from({ length: specks }).map((_, i) => (
          <i key={i} aria-hidden="true" style={{ position: 'absolute', width: (i % 4) * 2 + 2, height: (i % 4) * 2 + 2, background: accentColor, left: `${(Math.sin(clock * 1.3 + i * 2.1) * 0.5 + 0.5) * 100}%`, top: `${(Math.cos(clock * 1.1 + i * 1.7) * 0.5 + 0.5) * 100}%`, opacity: 0.35 + (i % 3) * 0.2 }} />
        ))}
      </span> : null}
      <span className="sr-only">{text}</span>
    </div>
  )
}

/* ── WarpText ──────────────────────────────────────────────────────────── */
export function WarpText({
  text = 'Bend the moment', color = 'currentColor', warpStrength = 0.08, warpScale = 1.7,
  speed = 0.55, pointerInfluence = 0.42, pointerStrength = 0.38, refraction = 0.018,
  chromatic = 0.35, ripple = true, clickRipple = true, idleDrift = 0.2, lens = 'bulge',
  intro = true, fontSize = 'clamp(3rem, 10vw, 9rem)', fontWeight = 800, fontFamily = 'inherit',
  letterSpacing = '-0.06em', lineHeight = 0.9, className = '', style,
}) {
  const hostRef = useRef(null)
  const lettersRef = useRef([])
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0, active: false })
  const clicks = useRef([])
  const [ready, setReady] = useState(true)
  const lines = String(text).split('\n')
  let index = 0

  useIso(() => {
    if (!hostRef.current) return undefined
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setReady(true) }, { threshold: 0.15 })
    observer.observe(hostRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const introTween = gsap.fromTo(host, { opacity: 0, scale: 0.95, filter: 'blur(9px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.05, ease: 'power3.out' })
    return () => introTween.kill()
  }, [text])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    let frame = 0
    let last = performance.now()
    let clock = 0
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const move = (event) => {
      const box = host.getBoundingClientRect()
      pointer.current.x = (event.clientX - box.left) / box.width
      pointer.current.y = (event.clientY - box.top) / box.height
      pointer.current.active = true
    }
    const leave = () => { pointer.current.active = false }
    const click = (event) => {
      if (!clickRipple) return
      const box = host.getBoundingClientRect()
      clicks.current.push({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, start: performance.now() })
      if (clicks.current.length > 4) clicks.current.shift()
    }
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerleave', leave)
    host.addEventListener('pointerdown', click)
    const tick = (now) => {
      frame = 0
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!reduce) clock += dt * speed
      const targetX = pointer.current.active ? pointer.current.x : 0.5 + Math.sin(clock * 0.7) * 0.18 * idleDrift
      const targetY = pointer.current.active ? pointer.current.y : 0.5 + Math.cos(clock * 0.9) * 0.13 * idleDrift
      const ease = 1 - Math.exp(-dt / 0.16)
      pointer.current.sx += (targetX - pointer.current.sx) * ease
      pointer.current.sy += (targetY - pointer.current.sy) * ease
      const px = pointer.current.sx
      const py = pointer.current.sy
      lettersRef.current.forEach((node, i) => {
        if (!node) return
        const box = node.getBoundingClientRect()
        if (!box.width) return
        const hostBox = host.getBoundingClientRect()
        const cx = (box.left - hostBox.left + box.width / 2) / hostBox.width
        const cy = (box.top - hostBox.top + box.height / 2) / hostBox.height
        let power = pointer.current.active ? Math.max(0, 1 - Math.hypot(cx - px, cy - py) / Math.max(0.05, pointerInfluence)) : 0
        for (const c of clicks.current) {
          const age = (now - c.start) / 1000
          if (age < 1.4) power += Math.max(0, 1 - Math.abs(Math.hypot(cx - c.x, cy - c.y) - age * 0.5) / 0.12) * (1 - age / 1.4) * 0.8
        }
        const ambient = Math.sin(clock * 1.2 + i * 0.45) * warpStrength * 1.15
        const strength = ambient + power * pointerStrength
        const dir = cx < px ? -1 : 1
        const sx = 1 + strength * (lens === 'pinch' ? -0.5 : 0.75)
        const sy = 1 + strength * 0.45
        const skew = lens === 'swirl' ? strength * 18 : dir * strength * 8
        node.style.transform = `translate3d(${strength * 12 * dir}px, ${strength * -8}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) skewX(${skew.toFixed(2)}deg)`
        node.style.filter = `${chromatic ? `drop-shadow(${strength * 4}px 0 rgba(255,60,60,${0.15 + strength * 0.3})) drop-shadow(${-strength * 4}px 0 rgba(40,120,255,${0.12 + strength * 0.28}))` : ''} ${strength > 0.25 ? `blur(${strength * 0.4}px)` : ''}`
        node.style.opacity = ready ? '1' : '0'
      })
      clicks.current = clicks.current.filter((c) => now - c.start < 1400)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointerdown', click)
    }
  }, [chromatic, clickRipple, idleDrift, intro, lens, pointerInfluence, pointerStrength, ready, speed, warpStrength])

  return (
    <div ref={hostRef} className={`warp-text ${className}`.trim()} role="img" aria-label={text}
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color, fontFamily, fontWeight, fontSize, letterSpacing, lineHeight, userSelect: 'none', ...style }}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex} aria-hidden="true" style={{ display: 'block', whiteSpace: 'pre', textAlign: 'center' }}>
          {Array.from(line).map((char) => {
            const i = index++
            return <span key={i} ref={(node) => { lettersRef.current[i] = node }} style={{ display: 'inline-block', transformOrigin: '50% 50%', willChange: 'transform, filter', transition: ready ? 'opacity .8s ease' : undefined }}>{char === ' ' ? '\u00A0' : char}</span>
          })}
        </span>
      ))}
      <span className="sr-only">{text}</span>
    </div>
  )
}
