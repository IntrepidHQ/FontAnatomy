import React, { useEffect, useRef } from 'react'

/* Downsamples the actual outline to a low-resolution alpha field, then
   expands it with nearest-neighbour sampling. The result is a pixel portrait
   of any font, not a separate pixel typeface. */
export default function PixelText({
  text = 'PIXEL',
  fontFamily = 'Funnel Display',
  fontWeight = 500,
  fontSize = 120,
  color = '#111111',
  pixelSize = 8,
  animate = true,
  speed = 1,
  className = '',
  style,
}) {
  const canvasRef = useRef(null)
  const frameRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    let active = true
    let clock = 0

    const render = () => {
      if (!active) return
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const full = document.createElement('canvas')
      full.width = width
      full.height = height
      const fullCtx = full.getContext('2d')
      const animatedPixel = animate ? Math.max(3, pixelSize + Math.sin(clock * speed) * 1.1) : pixelSize
      let size = fontSize
      fullCtx.font = `${fontWeight} ${size}px ${fontFamily}`
      while (size > 12 && fullCtx.measureText(text).width > width * 0.9) {
        size -= 2
        fullCtx.font = `${fontWeight} ${size}px ${fontFamily}`
      }
      const measured = fullCtx.measureText(text).width
      if (measured > 1 && measured < width * 0.74) {
        size = Math.min(240, size * Math.min(2.2, (width * 0.82) / measured))
        size = Math.min(size, height * 0.78)
        fullCtx.font = `${fontWeight} ${size}px ${fontFamily}`
      }
      fullCtx.fillStyle = color
      fullCtx.textAlign = 'center'
      fullCtx.textBaseline = 'middle'
      fullCtx.fillText(text, width / 2, height / 2)

      const lowWidth = Math.max(4, Math.floor(width / animatedPixel))
      const lowHeight = Math.max(4, Math.floor(height / animatedPixel))
      const low = document.createElement('canvas')
      low.width = lowWidth
      low.height = lowHeight
      const lowCtx = low.getContext('2d')
      lowCtx.imageSmoothingEnabled = false
      lowCtx.drawImage(full, 0, 0, width, height, 0, 0, lowWidth, lowHeight)

      ctx.imageSmoothingEnabled = false
      const cellWidth = width / lowWidth
      const cellHeight = height / lowHeight
      ctx.drawImage(low, 0, 0, lowWidth, lowHeight, 0, 0, cellWidth * lowWidth, cellHeight * lowHeight)
      clock += 0.016
      if (animate) frameRef.current = window.requestAnimationFrame(render)
    }

    render()
    const onResize = () => { if (active) render() }
    window.addEventListener('resize', onResize)
    return () => {
      active = false
      window.cancelAnimationFrame(frameRef.current)
      window.removeEventListener('resize', onResize)
    }
  }, [text, fontFamily, fontWeight, fontSize, color, pixelSize, animate, speed])

  return <canvas ref={canvasRef} className={`pixel-text ${className}`.trim()} style={style} role="img" aria-label={`Pixelated type: ${text}`} />
}
