import React, { useEffect, useRef, useState } from 'react'
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl'

const VERTEX = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const FRAGMENT = `
precision highp float;
uniform sampler2D uText;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uActive;
uniform float uTime;
uniform float uStrength;
uniform float uRadius;
uniform float uScale;
uniform float uChromatic;
uniform float uReveal;
uniform float uLens;
uniform vec2 uClick;
uniform float uClickTime;
uniform vec3 uColor;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = uPointer;
  vec2 delta = uv - p;
  delta.x *= aspect;
  float dist = length(delta);
  float influence = smoothstep(uRadius, 0.0, dist) * uActive;
  vec2 dir = dist > 0.0001 ? normalize(vec2(delta.x / aspect, delta.y)) : vec2(0.0);

  float power = influence * uStrength;
  vec2 source = uv;
  if (uLens > 1.5) {
    float angle = power * 1.55;
    mat2 rotate = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
    vec2 turned = rotate * delta;
    source = p + vec2(turned.x / aspect, turned.y);
  } else {
    float zoom = uLens > 0.5 ? 1.0 - power * 0.55 : 1.0 + power * 0.55;
    source += dir * power * 0.018;
    source = p + vec2(delta.x / aspect, delta.y) * zoom;
  }

  float ripple = sin(dist * 28.0 - uTime * 4.4) * 0.5 + 0.5;
  source += dir * (ripple - 0.5) * influence * 0.0025;

  float age = uTime - uClickTime;
  if (age > 0.0 && age < 1.7) {
    vec2 clickDelta = uv - uClick;
    clickDelta.x *= aspect;
    float clickDist = length(clickDelta);
    float ring = exp(-pow((clickDist - age * 0.72) / 0.075, 2.0)) * (1.0 - age / 1.7);
    source -= normalize(clickDelta + 0.0001) * ring * 0.045;
  }

  vec2 drift = vec2(sin(uv.y * 10.0 + uTime * 0.7), cos(uv.x * 8.0 - uTime * 0.55)) * 0.0014 * uScale;
  vec2 sampleUv = clamp(source + drift, vec2(0.001), vec2(0.999));

  vec2 split = vec2(uChromatic * 0.0055, 0.0);
  vec4 red = texture2D(uText, sampleUv + split);
  vec4 green = texture2D(uText, sampleUv);
  vec4 blue = texture2D(uText, sampleUv - split);
  float alpha = max(red.a, max(green.a, blue.a));
  vec3 channel = vec3(red.a, green.a, blue.a);
  float core = green.a;
  vec3 color = mix(uColor * core, channel * uColor, clamp(uChromatic, 0.0, 1.0) * 0.6) * uReveal;
  gl_FragColor = vec4(color * alpha, alpha * uReveal);
}
`

function parseColor(color) {
  if (!color || color === 'currentColor' || color === 'inherit') return [0.95, 0.94, 0.9]
  const value = color.trim()
  if (value.startsWith('#')) {
    const hex = value.length === 4
      ? value.slice(1).split('').map((c) => c + c).join('')
      : value.slice(1)
    return [parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255]
  }
  const match = value.match(/rgba?\(([^)]+)\)/)
  if (match) {
    const [r, g, b] = match[1].split(',').map((n) => parseFloat(n) / 255)
    return [r, g, b]
  }
  return [0.95, 0.94, 0.9]
}

function drawText(canvas, text, container, { fontFamily, fontWeight, letterSpacing, lineHeight, color }) {
  const width = Math.max(1, container.clientWidth)
  const height = Math.max(1, container.clientHeight)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.floor(width * dpr))
  canvas.height = Math.max(1, Math.floor(height * dpr))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  const style = window.getComputedStyle(container)
  const family = fontFamily !== 'inherit' ? fontFamily : style.fontFamily
  let px = parseFloat(style.fontSize) || height * 0.34
  ctx.font = `${fontWeight} ${px}px ${family}`
  const spacing = letterSpacing === 'normal' ? 0 : (parseFloat(letterSpacing) / 100) * px
  const lines = String(text).split('\n')
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width + spacing * Math.max(0, line.length - 1)))
  if (widest > width * 0.89) {
    px *= (width * 0.89) / widest
    ctx.font = `${fontWeight} ${px}px ${family}`
  }
  const lh = px * (typeof lineHeight === 'number' ? lineHeight : 0.92)
  const start = height / 2 - (lh * (lines.length - 1)) / 2
  ctx.fillStyle = '#ffffff'
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, start + index * lh)
  })
}

export default function WarpText({
  text = 'Bend the moment',
  color = 'currentColor',
  warpStrength = 0.08,
  warpScale = 1.7,
  speed = 0.55,
  pointerInfluence = 0.42,
  pointerStrength = 0.38,
  refraction = 0.018,
  chromatic = 0.35,
  ripple = true,
  clickRipple = true,
  idleDrift = 0.2,
  lens = 'bulge',
  intro = true,
  fontSize = 'clamp(3rem, 10vw, 9rem)',
  fontWeight = 800,
  fontFamily = 'inherit',
  letterSpacing = '-0.06em',
  lineHeight = 0.9,
  className = '',
  style,
}) {
  const hostRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    let renderer
    try {
      renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2), webgl: 2 })
    } catch (error) {
      console.warn('WarpText: WebGL unavailable', error)
      setFailed(true)
      return undefined
    }
    const gl = renderer.gl
    gl.clearColor(0, 0, 0, 0)
    const glCanvas = gl.canvas
    glCanvas.style.position = 'absolute'
    glCanvas.style.inset = '0'
    glCanvas.style.width = '100%'
    glCanvas.style.height = '100%'
    glCanvas.style.display = 'block'
    glCanvas.setAttribute('aria-hidden', 'true')
    host.appendChild(glCanvas)

    const textCanvas = document.createElement('canvas')
    const texture = new Texture(gl, { generateMipmaps: false, premultiplyAlpha: true, minFilter: gl.LINEAR, magFilter: gl.LINEAR, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.CLAMP_TO_EDGE, flipY: true })
    const program = new Program(gl, {
      vertex: VERTEX,
      fragment: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uText: { value: texture },
        uResolution: { value: new Float32Array([1, 1]) },
        uPointer: { value: new Float32Array([0.5, 0.5]) },
        uActive: { value: 0 },
        uTime: { value: 0 },
        uStrength: { value: pointerStrength },
        uRadius: { value: pointerInfluence },
        uScale: { value: warpScale },
        uChromatic: { value: chromatic },
        uReveal: { value: 1 },
        uLens: { value: lens === 'swirl' ? 2 : lens === 'pinch' ? 1 : 0 },
        uClick: { value: new Float32Array([0.5, 0.5]) },
        uClickTime: { value: -10 },
        uColor: { value: new Float32Array(parseColor(color)) },
      },
    })
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program })
    const pointer = { x: 0.5, y: 0.5, active: 0, target: 0 }
    let last = performance.now()
    let clock = 0
    let raf = 0
    let visible = true
    let reveal = 1
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const rasterize = () => {
      drawText(textCanvas, text, host, { fontFamily, fontWeight, letterSpacing, lineHeight, color })
      texture.image = textCanvas
      texture.needsUpdate = true
      program.uniforms.uColor.value = new Float32Array(parseColor(color))
    }

    const resize = () => {
      const width = Math.max(1, host.clientWidth)
      const height = Math.max(1, host.clientHeight)
      renderer.setSize(width, height)
      program.uniforms.uResolution.value[0] = gl.drawingBufferWidth
      program.uniforms.uResolution.value[1] = gl.drawingBufferHeight
      rasterize()
      renderer.render({ scene: mesh })
    }

    const tick = (now) => {
      raf = 0
      if (!visible) return
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      clock += dt * (reduce ? 0 : speed)
      reveal = Math.min(1, reveal + dt * 2.2)
      const activeTarget = pointer.target > 0.02 ? 1 : Math.min(1, idleDrift * 1.5)
      pointer.active += (activeTarget - pointer.active) * (1 - Math.exp(-dt / 0.18))
      const idleX = 0.5 + Math.sin(clock * 0.65) * 0.22 * idleDrift
      const idleY = 0.5 + Math.cos(clock * 0.88) * 0.14 * idleDrift
      const targetX = pointer.target > 0.02 ? pointer.x : idleX
      const targetY = pointer.target > 0.02 ? pointer.y : idleY
      program.uniforms.uPointer.value[0] += (targetX - program.uniforms.uPointer.value[0]) * (1 - Math.exp(-dt / 0.14))
      program.uniforms.uPointer.value[1] += (targetY - program.uniforms.uPointer.value[1]) * (1 - Math.exp(-dt / 0.14))
      program.uniforms.uActive.value = pointer.active
      program.uniforms.uTime.value = clock
      program.uniforms.uReveal.value = reveal
      renderer.render({ scene: mesh })
      raf = requestAnimationFrame(tick)
    }

    const move = (event) => {
      const box = glCanvas.getBoundingClientRect()
      pointer.x = (event.clientX - box.left) / Math.max(1, box.width)
      pointer.y = 1 - (event.clientY - box.top) / Math.max(1, box.height)
      pointer.target = 1
    }
    const leave = () => { pointer.target = 0 }
    const click = (event) => {
      if (!clickRipple) return
      const box = glCanvas.getBoundingClientRect()
      program.uniforms.uClick.value[0] = (event.clientX - box.left) / Math.max(1, box.width)
      program.uniforms.uClick.value[1] = 1 - (event.clientY - box.top) / Math.max(1, box.height)
      program.uniforms.uClickTime.value = clock
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }, { threshold: 0.05 })
    visibility.observe(host)
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    host.addEventListener('pointerdown', click)
    resize()
    raf = requestAnimationFrame(tick)
    document.fonts?.ready.then(() => { rasterize(); renderer.render({ scene: mesh }) })

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      visibility.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointerdown', click)
      texture.dispose?.()
      program.dispose?.()
      mesh.geometry?.dispose?.()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      if (glCanvas.parentNode === host) host.removeChild(glCanvas)
    }
  }, [text, color, fontSize, fontWeight, fontFamily, letterSpacing, lineHeight, chromatic, lens, intro, warpScale, pointerInfluence, pointerStrength, clickRipple, idleDrift, speed])

  return (
    <div ref={hostRef} className={`warp-text ${className}`.trim()} role="img" aria-label={text}
      style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', overflow: 'hidden', color, fontFamily, fontWeight, fontSize, letterSpacing, lineHeight, userSelect: 'none', touchAction: 'pan-y', ...style }}>
      {failed ? <span aria-hidden="true" style={{ position: 'relative', zIndex: 1, textAlign: 'center', whiteSpace: 'pre-line' }}>{text}</span> : null}
      <span className="sr-only">{text}</span>
    </div>
  )
}
