import React, { useEffect, useRef } from 'react'

function hash(x, y, seed) {
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 2246822519, 3266489917) ^ Math.imul(seed, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function copyData(data) {
  return new Uint8ClampedArray(data)
}

function pixelate(data, width, height, intensity, seed) {
  const out = new Uint8ClampedArray(data.length)
  const block = Math.max(2, Math.round(2 + intensity * 12))
  for (let y = 0; y < height; y += block) {
    for (let x = 0; x < width; x += block) {
      let alpha = 0
      let count = 0
      for (let by = 0; by < block && y + by < height; by += 2) {
        for (let bx = 0; bx < block && x + bx < width; bx += 2) {
          alpha += data[((y + by) * width + (x + bx)) * 4 + 3]
          count += 1
        }
      }
      alpha = count ? alpha / count : 0
      if (alpha < 18 + hash(x, y, seed) * intensity * 35) continue
      for (let by = 0; by < block && y + by < height; by += 1) {
        for (let bx = 0; bx < block && x + bx < width; bx += 1) {
          const index = ((y + by) * width + (x + bx)) * 4
          out[index] = 255
          out[index + 1] = 255
          out[index + 2] = 255
          out[index + 3] = Math.min(255, alpha * 1.06)
        }
      }
    }
  }
  return out
}

function glitch(data, width, height, intensity, seed) {
  const out = copyData(data)
  const maxShift = Math.max(2, Math.round(3 + intensity * 24))
  const density = 0.035 + intensity * 0.13
  for (let y = 0; y < height; y += 1) {
    if (hash(y, 7, seed) > density) continue
    const shift = Math.round((hash(y, 19, seed) * 2 - 1) * maxShift)
    const row = y * width * 4
    if (shift === 0) continue
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(width - 1, Math.max(0, x - shift))
      const from = row + sourceX * 4
      const to = row + x * 4
      out[to] = data[from]
      out[to + 1] = data[from + 1]
      out[to + 2] = data[from + 2]
      out[to + 3] = data[from + 3]
    }
    if (y % 5 === 0) {
      for (let x = 0; x < width; x += 1) {
        out[(row + x * 4) + 3] *= 0.35
      }
    }
  }
  return out
}

function stamp(data, width, height, intensity, seed) {
  const out = copyData(data)
  const threshold = 26 + intensity * 60
  for (let y = 0; y < height; y += 1) {
    const rowShift = Math.round((hash(y, 3, seed) - 0.5) * intensity * 2.2)
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const alpha = data[index + 3]
      if (!alpha) continue
      const n = hash(x + rowShift, y, seed)
      if (alpha < threshold && n < 0.55 + intensity * 0.2) {
        out[index + 3] = 0
      } else if (n < 0.035 * intensity) {
        out[index + 3] *= 0.2
      } else if (n > 0.985 - intensity * 0.01) {
        out[index + 3] *= 0.55
      }
    }
  }
  return out
}

function dryInk(data, width, height, intensity, params, seed) {
  const out = copyData(data)
  const speckle = params.speckle * intensity
  const streaks = params.streaks * intensity
  const coverage = params.coverage
  const worn = params.worn * intensity
  const halftone = params.halftone * intensity
  const source = copyData(data)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const alpha = source[index + 3]
      if (!alpha) continue
      const n = hash(x, y, seed)
      let next = alpha * (0.72 + coverage * 0.35)
      if (n < speckle * 0.2) next = 0
      else if (n < speckle * 0.3) next *= 0.15
      if (n > 0.985 - halftone * 0.08) next *= 0.62
      if (worn > 0) {
        const left = x > 0 ? source[index - 1] : 0
        const right = x < width - 1 ? source[index + 7] : 0
        const up = y > 0 ? source[index - width * 4 + 3] : 0
        const down = y < height - 1 ? source[index + width * 4 + 3] : 0
        if ((left + right + up + down) < 220 && hash(x + 9, y + 17, seed) < worn * 0.8) next *= 0.18
      }
      out[index + 3] = Math.max(0, Math.min(255, next))
      if (streaks > 0 && n < streaks * 0.045) {
        const length = 3 + Math.floor(hash(x, y + 3, seed) * 9 * streaks)
        for (let k = 1; k < length && x + k < width; k += 1) {
          const target = (y * width + x + k) * 4
          if (out[target + 3] < alpha * 0.55) {
            out[target] = 255
            out[target + 1] = 255
            out[target + 2] = 255
            out[target + 3] = alpha * (0.72 - k * 0.07)
          }
        }
      }
    }
  }

  const offset = Math.round(1 + params.misregistration * 12)
  if (offset > 1) {
    for (let y = 0; y < height; y += 1) {
      for (let x = width - 1; x >= offset; x -= 1) {
        const from = (y * width + x - offset) * 4
        const to = (y * width + x) * 4
        if (out[from + 3] > out[to + 3]) {
          out[to] = 255
          out[to + 1] = 255
          out[to + 2] = 255
          out[to + 3] = Math.max(out[to + 3], out[from + 3] * 0.42)
        }
      }
    }
  }
  return out
}

function letterpress(data, width, height, intensity, seed) {
  const out = copyData(data)
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4
      if (!data[index + 3]) continue
      const n = hash(x, y, seed)
      if (n < intensity * 0.06) out[index + 3] *= 0.45
      const shadow = ((y + 1) * width + (x + 1)) * 4
      if (out[shadow + 3] < data[index + 3] * 0.34) {
        out[shadow] = 255
        out[shadow + 1] = 255
        out[shadow + 2] = 255
        out[shadow + 3] = data[index + 3] * 0.22
      }
    }
  }
  return out
}

export default function EffectCanvas({ className = '', mode = 'after', effects = [], dryInkParams, text = 'Rg', font, label }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    let observer
    let raf

    const draw = () => {
      const canvas = canvasRef.current
      const wrap = wrapRef.current
      if (!canvas || !wrap || cancelled) return
      const width = Math.max(1, Math.floor(wrap.clientWidth))
      const height = Math.max(1, Math.floor(wrap.clientHeight))
      if (!width || !height) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#0A0A0A'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#FFFFFF'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const fontSize = Math.min(width * 0.47, height * 0.78)
      ctx.font = `${font?.weight || 400} ${fontSize}px "${font?.cssFamily || 'Funnel Display'}"`
      ctx.fillText(text, width / 2, height / 2 + fontSize * 0.035)

      if (mode === 'before' || !effects.length) return
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
      let data = new Uint8ClampedArray(image.data)
      const pixelWidth = canvas.width
      const pixelHeight = canvas.height
      const seed = effects[0]?.seed || 4417

      for (const effect of effects) {
        if (!effect.enabled) continue
        if (effect.id === 'pixel') data = pixelate(data, pixelWidth, pixelHeight, effect.intensity, effect.seed)
        if (effect.id === 'glitch') data = glitch(data, pixelWidth, pixelHeight, effect.intensity, effect.seed)
        if (effect.id === 'stamp') data = stamp(data, pixelWidth, pixelHeight, effect.intensity, effect.seed)
        if (effect.id === 'dryInk') data = dryInk(data, pixelWidth, pixelHeight, effect.intensity, dryInkParams, effect.seed)
        if (effect.id === 'letterpress') data = letterpress(data, pixelWidth, pixelHeight, effect.intensity, effect.seed)
      }

      const next = new ImageData(data, pixelWidth, pixelHeight)
      ctx.putImageData(next, 0, 0)
      // A soft edge pass keeps the result feeling printed rather than clipped.
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = '#0A0A0A'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      void seed
    }

    const ready = document.fonts?.ready || Promise.resolve()
    ready.then(() => {
      if (cancelled) return
      observer = new ResizeObserver(() => {
        if (raf) window.cancelAnimationFrame(raf)
        raf = window.requestAnimationFrame(draw)
      })
      if (wrapRef.current) observer.observe(wrapRef.current)
      draw()
    })

    return () => {
      cancelled = true
      if (observer) observer.disconnect()
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [mode, effects, dryInkParams, text, font])

  return (
    <div ref={wrapRef} className={`effect-canvas-wrap ${className}`.trim()}>
      <canvas ref={canvasRef} role="img" aria-label={label || `${text} specimen${mode === 'after' ? ' with vector effects' : ''}`} />
    </div>
  )
}
