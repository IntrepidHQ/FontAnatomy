import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Download, FileText, Grid3X3, Image, LayoutTemplate, Ruler, Rows3, Type } from 'lucide-react'
import { Button, Eyebrow, Segmented } from '../components/Ui.jsx'
import { FontQa } from '../components/FontQa.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'
import { BASE_FONTS } from '../engine/base-fonts.js'

const BUILTINS = [
  ...BASE_FONTS.map((entry) => ({ id: `google-${entry.id}`, name: `Google · ${entry.name}`, family: entry.name, weight: 400, file: entry.file, status: 'GOOGLE BASE' })),
  { id: 'aperture', name: 'Craydl Aperture', family: 'Craydl Aperture', weight: 400, file: '/fonts/original/Craydl-Aperture-Regular.otf', status: 'STUDIO PROOF' },
  { id: 'kessel', name: 'Craydl Kessel', family: 'Craydl Kessel', weight: 400, file: '/fonts/craydl/founding-kessel.otf', status: 'PROOF' },
  { id: 'vellum', name: 'Craydl Vellum', family: 'Craydl Vellum', weight: 400, file: '/fonts/craydl/founding-vellum.otf', status: 'PROOF' },
  { id: 'quarto', name: 'Craydl Quarto', family: 'Craydl Quarto', weight: 400, file: '/fonts/craydl/founding-quarto.otf', status: 'PROOF' },
  { id: 'corso', name: 'Craydl Corso', family: 'Craydl Corso', weight: 400, file: '/fonts/craydl/founding-corso.otf', status: 'PROOF' },
  { id: 'miel', name: 'Craydl Miel', family: 'Craydl Miel', weight: 400, file: '/fonts/craydl/founding-miel.otf', status: 'PROOF' },
]

const TEMPLATES = [
  { id: 'poster', label: 'Poster', note: 'Big idea, tiny metadata', icon: LayoutTemplate },
  { id: 'waterfall', label: 'Waterfall', note: 'Size ladder', icon: Rows3 },
  { id: 'alphabet', label: 'Glyph set', note: 'Character grid', icon: Grid3X3 },
  { id: 'editorial', label: 'Editorial', note: 'Headline + body', icon: FileText },
  { id: 'grid', label: 'Construction', note: 'Metrics and skeleton', icon: Ruler },
  { id: 'test', label: 'Type test', note: 'Voice at three sizes', icon: Type },
  { id: 'extrude', label: '3D extrude', note: 'Layered depth', icon: Box },
]

const THEMES = {
  paper: { bg: '#f2f0e8', ink: '#111111', muted: '#6b6b61', line: 'rgba(17,17,17,0.2)', accent: '#9d6349', green: '#68755e' },
  ink: { bg: '#151513', ink: '#f2f0e8', muted: '#a4a49a', line: 'rgba(242,240,232,0.22)', accent: '#d2a083', green: '#a4b09a' },
  sage: { bg: '#dfe4da', ink: '#1a1f18', muted: '#5d6956', line: 'rgba(26,31,24,0.2)', accent: '#8f5f48', green: '#59664f' },
  clay: { bg: '#e8d8ce', ink: '#1f1916', muted: '#705c51', line: 'rgba(31,25,22,0.2)', accent: '#8f5f48', green: '#5f6b56' },
}

const FORMATS = [
  { id: 'portrait', label: '4:5', w: 1200, h: 1500 },
  { id: 'square', label: '1:1', w: 1200, h: 1200 },
  { id: 'wide', label: '16:9', w: 1600, h: 900 },
]

const LOREM = 'Typography is a system of intervals. The eye reads rhythm before it reads detail: the width of a stem, the opening of a counter, the pause after a period. A display face can be loud, but the spacing still has to be quiet. Set it large, set it small, and listen to the same system in both.'

function base64ToBuffer(value) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function fitSize(ctx, text, maxWidth, start, family, weight, style, maxHeight = Infinity) {
  let size = start
  while (size > 14) {
    ctx.font = `${style} ${weight} ${size}px "${family}"`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 2
  }
  return Math.min(size, maxHeight)
}

function draw(theme, template, canvas, family, weight, style, text, fontName) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const t = THEMES[theme]
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = t.bg
  ctx.fillRect(0, 0, w, h)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = t.ink
  const font = (size, weightOverride = weight, styleOverride = style) => { ctx.font = `${styleOverride} ${weightOverride} ${size}px "${family}"` }
  const ui = (size, color = t.muted) => { ctx.font = `${size}px "Inter", sans-serif`; ctx.fillStyle = color }
  const rule = (x, y, width, color = t.line) => { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + width, y); ctx.stroke() }

  if (template === 'poster') {
    ctx.fillStyle = t.ink
    ctx.fillRect(w * 0.06, h * 0.08, w * 0.88, 2)
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.textAlign = 'left'
    ctx.fillText('CRAYDL / SPECIMEN', w * 0.06, h * 0.075)
    ctx.textAlign = 'right'
    ctx.fillText(`${fontName.toUpperCase()} · ${weight}`, w * 0.94, h * 0.075)
    ctx.textAlign = 'left'
    const size = Math.min(h * 0.24, w * 0.18)
    const fitted = fitSize(ctx, text, w * 0.84, size, family, weight, style)
    font(fitted)
    ctx.fillStyle = t.ink
    ctx.fillText(text, w * 0.06, h * 0.48)
    ctx.fillStyle = t.accent
    ctx.fillRect(w * 0.06, h * 0.52, w * 0.22, 8)
    ui(Math.max(13, w * 0.015))
    ctx.fillText('THE TYPE IS THE PRODUCT', w * 0.06, h * 0.62)
    ctx.fillText('DISPLAY / EDITORIAL / INTERFACE', w * 0.06, h * 0.65)
    ctx.fillStyle = t.green
    ctx.fillRect(w * 0.76, h * 0.58, w * 0.18, h * 0.3)
    ctx.fillStyle = t.bg
    font(h * 0.11)
    ctx.textAlign = 'center'
    ctx.fillText('Aa', w * 0.85, h * 0.76)
    ctx.textAlign = 'left'
    ui(Math.max(10, w * 0.01))
    ctx.fillText('OFL / OTF / PROOF', w * 0.06, h * 0.92)
    ctx.textAlign = 'right'
    ctx.fillText(`${w} × ${h}`, w * 0.94, h * 0.92)
  }

  if (template === 'waterfall') {
    const col = w * 0.08
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText('SIZE LADDER / WATERFALL', col, h * 0.06)
    rule(col, h * 0.075, w * 0.84)
    const sizes = [0.12, 0.09, 0.07, 0.052, 0.038, 0.027, 0.018]
    sizes.forEach((ratio, index) => {
      const y = h * (0.17 + index * 0.115)
      const wanted = Math.max(10, h * ratio)
      const size = fitSize(ctx, 'Aa Bb Cc Dd Ee', w * 0.84, wanted, family, weight, style)
      ui(Math.max(9, w * 0.0075), t.muted)
      ctx.fillText(`${Math.round(size)} PX`, col, y - size - 8)
      font(size)
      ctx.fillStyle = t.ink
      ctx.fillText('Aa Bb Cc Dd Ee', col, y)
    })
  }

  if (template === 'alphabet') {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,-!?&@()[]:;'.slice(0, 64)
    const cols = 8
    const margin = w * 0.06
    const cell = (w - margin * 2) / cols
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText('CHARACTER SET / A–Z · a–z · 0–9 · PUNCTUATION', margin, h * 0.07)
    rule(margin, h * 0.09, w - margin * 2)
    chars.split('').forEach((char, index) => {
      const col = index % cols
      const row = Math.floor(index / cols)
      const x = margin + col * cell
      const y = h * 0.15 + row * (h * 0.105)
      ctx.strokeStyle = t.line
      ctx.strokeRect(x, y, cell, h * 0.105)
      font(Math.min(cell * 0.46, h * 0.062))
      ctx.fillStyle = t.ink
      ctx.textAlign = 'center'
      ctx.fillText(char, x + cell / 2, y + h * 0.072)
      ctx.textAlign = 'left'
    })
  }

  if (template === 'editorial') {
    const margin = w * 0.07
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText('CRAYDL EDITORIAL / 01', margin, h * 0.06)
    ctx.textAlign = 'right'
    ctx.fillText('TYPE IN CONTEXT', w - margin, h * 0.06)
    ctx.textAlign = 'left'
    rule(margin, h * 0.075, w - margin * 2)
    const size = Math.min(h * 0.115, w * 0.09)
    const fitted = fitSize(ctx, text, w * 0.8, size, family, weight, style)
    font(fitted)
    ctx.fillStyle = t.ink
    ctx.fillText(text, margin, h * 0.2)
    ctx.fillStyle = t.accent
    ctx.fillRect(margin, h * 0.225, w * 0.16, 6)
    ui(Math.max(12, w * 0.011), t.muted)
    ctx.fillText('A NEW CRAYDL DISPLAY SYSTEM', margin, h * 0.29)
    const bodySize = Math.max(15, h * 0.019)
    ctx.font = `${bodySize}px "${family}"`
    ctx.fillStyle = t.ink
    const cw = (w - margin * 2 - w * 0.04) / 2
    const allLines = wrap(ctx, LOREM, cw)
    const split = Math.ceil(allLines.length / 2)
    allLines.slice(0, split).forEach((line, i) => ctx.fillText(line, margin, h * 0.38 + i * bodySize * 1.45))
    allLines.slice(split).forEach((line, i) => ctx.fillText(line, margin + cw + w * 0.04, h * 0.38 + i * bodySize * 1.45))
    rule(margin, h * 0.84, w - margin * 2)
    ui(Math.max(10, w * 0.009), t.muted)
    ctx.fillText(`${fontName} / PROOF / 2026`, margin, h * 0.88)
    ctx.textAlign = 'right'
    ctx.fillText('CRAYDL TYPE CO.', w - margin, h * 0.88)
  }

  if (template === 'grid') {
    ctx.fillStyle = t.bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = t.line
    ctx.lineWidth = 1
    for (let x = 0; x <= w; x += w / 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
    for (let y = 0; y <= h; y += h / 10) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
    ctx.strokeStyle = t.green
    ctx.lineWidth = 2
    for (const f of [0.18, 0.34, 0.72, 0.84]) { ctx.beginPath(); ctx.moveTo(0, h * f); ctx.lineTo(w, h * f); ctx.stroke() }
    ctx.strokeStyle = t.accent
    ctx.beginPath(); ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h); ctx.stroke()
    font(h * 0.48)
    ctx.fillStyle = t.ink
    ctx.textAlign = 'center'
    ctx.fillText('Aa', w * 0.5, h * 0.7)
    ctx.textAlign = 'left'
    ui(Math.max(10, w * 0.009), t.muted)
    ctx.fillText('ASCENDER', w * 0.02, h * 0.18 - 7)
    ctx.fillText('CAP HEIGHT', w * 0.02, h * 0.34 - 7)
    ctx.fillText('X-HEIGHT', w * 0.02, h * 0.72 - 7)
    ctx.fillText('BASELINE', w * 0.02, h * 0.84 - 7)
    ctx.fillStyle = t.ink
    font(h * 0.16)
    ctx.fillText('H', w * 0.76, h * 0.84)
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText(`${fontName.toUpperCase()} / CONSTRUCTION`, w * 0.02, h * 0.05)
  }

  if (template === 'extrude') {
    const line = (text || 'Type has a voice.').split(/\n/)[0].trim() || 'Type has a voice.'
    const size = fitSize(ctx, line, w * 0.78, h * 0.30, family, weight, style, h * 0.32)
    const x = w * 0.10
    const y = h * 0.56
    const layers = 12
    const dx = size * 0.035
    const dy = size * 0.035
    ctx.textAlign = 'left'
    ctx.font = style + ' ' + weight + ' ' + size + 'px "' + family + '"'
    for (let i = layers; i >= 1; i -= 1) {
      ctx.fillStyle = i % 2 ? t.accent : t.green
      ctx.globalAlpha = 0.18 + ((layers - i) / layers) * 0.32
      ctx.fillText(line, x + dx * i, y + dy * i)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = t.ink
    ctx.fillText(line, x, y)
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText('CRAYDL / EXTRUDE', w * 0.06, h * 0.075)
    ctx.fillText(fontName.toUpperCase(), w * 0.06, h * 0.925)
    rule(w * 0.06, h * 0.90, w * 0.88)
    return
  }

  if (template === 'test') {
    const margin = w * 0.07
    ui(Math.max(12, w * 0.012), t.muted)
    ctx.fillText('TYPE TEST / THREE REGISTERS', margin, h * 0.07)
    rule(margin, h * 0.085, w - margin * 2)
    const lines = [
      [text, 'HEADLINE', Math.min(h * 0.15, w * 0.12)],
      ['The quick brown fox jumps over the lazy dog.', 'TEXT', Math.min(h * 0.055, w * 0.05)],
      ['Aa Bb Cc 0123 — AVATAR · To · LT', 'DETAIL', Math.min(h * 0.035, w * 0.03)],
    ]
    lines.forEach(([line, label, size], index) => {
      const y = h * (0.24 + index * 0.25)
      const fitted = fitSize(ctx, line, w - margin * 2, size, family, weight, style)
      ui(Math.max(10, w * 0.009), t.muted)
      ctx.fillText(label, margin, y - fitted - 8)
      font(fitted)
      ctx.fillStyle = t.ink
      ctx.textAlign = 'left'
      ctx.fillText(line, margin, y)
    })
    ctx.fillStyle = t.accent
    ctx.fillRect(margin, h * 0.9, w * 0.12, 5)
  }
}

export default function PreviewStudio() {
  const { project } = useTypeProject()
  const current = useProjectFont(project)
  const [sessionFont] = useState(() => {
    try {
      const raw = sessionStorage.getItem('craydl-preview-font')
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return parsed?.buffer ? { ...parsed, buffer: base64ToBuffer(parsed.buffer) } : null
    } catch { return null }
  })
  const [sourceId, setSourceId] = useState(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get('source')
      if (requested) return requested
    } catch { /* no-op */ }
    return sessionFont ? 'session' : 'current'
  })
  const [template, setTemplate] = useState('poster')
  const [theme, setTheme] = useState('paper')
  const [formatId, setFormatId] = useState('portrait')
  const [text, setText] = useState('Make type yours.')
  const [fontBuffer, setFontBuffer] = useState(null)
  const [sessionFamily, setSessionFamily] = useState(null)
  const [ready, setReady] = useState(false)
  const canvasRef = useRef(null)
  const sessionAsset = useRef({ face: null, url: null })

  const sources = useMemo(() => {
    const list = []
    if (current.family) list.push({ id: 'current', name: `Current · ${project.name}`, family: current.family, weight: 400, status: current.status.toUpperCase(), buffer: current.buffer })
    if (sessionFont) list.push({ id: 'session', name: `Brief · ${sessionFont.name}`, family: sessionFamily, weight: 400, status: 'GENERATED PROOF', buffer: sessionFont.buffer })
    list.push(...BUILTINS)
    return list
  }, [current.family, current.status, current.buffer, project.name, sessionFont, sessionFamily])

  const active = sources.find((entry) => entry.id === sourceId) || sources[0]
  const format = FORMATS.find((entry) => entry.id === formatId) || FORMATS[0]
  const family = active?.family || 'Craydl Kessel'
  const name = active?.name || 'Craydl'
  const weight = active?.weight || 400

  useEffect(() => {
    if (!sessionFont?.buffer) return undefined
    const blob = new Blob([sessionFont.buffer], { type: 'font/otf' })
    const url = URL.createObjectURL(blob)
    const face = new FontFace('Craydl Brief Preview', `url(${url})`)
    face.load().then(() => {
      document.fonts.add(face)
      sessionAsset.current = { face, url }
      setSessionFamily('Craydl Brief Preview')
    }).catch(() => setSessionFamily(null))
    return () => {
      if (sessionAsset.current.face) document.fonts.delete(sessionAsset.current.face)
      if (sessionAsset.current.url) URL.revokeObjectURL(sessionAsset.current.url)
    }
  }, [sessionFont])

  useEffect(() => {
    let activeRequest = true
    setReady(false)
    document.fonts.load(`${weight} 64px "${family}"`).then(() => { if (activeRequest) setReady(true) }).catch(() => { if (activeRequest) setReady(true) })
    return () => { activeRequest = false }
  }, [family, weight])

  useEffect(() => {
    if (!ready) return
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = format.w
    canvas.height = format.h
    draw(theme, template, canvas, family, weight, 'normal', text || 'Make type yours.', name.replace(/^Current · /, ''))
  }, [ready, theme, template, family, weight, text, name, format])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      let buffer = active?.buffer || null
      if (!buffer && active?.file) {
        try { buffer = await (await fetch(active.file)).arrayBuffer() } catch { buffer = null }
      }
      if (!cancelled) setFontBuffer(buffer)
    }
    load()
    return () => { cancelled = true }
  }, [active])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      const safeName = name.replace(/^Craydl\s+/i, '').replace(/[^a-z0-9]+/gi, '-')
      anchor.download = `Craydl-${safeName}-${template}.png`
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <div className="studio-shell preview-shell">
      <StudioHeader
        breadcrumb="Preview Studio"
        statuses={[ready ? 'ready' : 'draft']}
        actions={<Button variant="light" size="sm" onClick={download} disabled={!ready}><Download size={14} aria-hidden="true" /> Download PNG</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="preview-page">
        <div className="preview-head">
          <div><Eyebrow>PREVIEW STUDIO — TYPE IN CONTEXT</Eyebrow><h1>Make the specimen.<br />Not just the font.</h1><p>Export finished-looking images from any current project, merged child, brief result or Craydl proof. Seven editorial templates, four palettes, three formats.</p></div>
          <div className="preview-head-meta"><span>{name.toUpperCase()}</span><span>{template.toUpperCase()} · {format.label}</span><span>PNG · {format.w} × {format.h}</span></div>
        </div>

        <div className="preview-layout">
          <aside className="preview-controls" aria-label="Preview controls">
            <section className="preview-card">
              <div className="preview-card-head"><p className="eyebrow">FONT</p><Image size={13} aria-hidden="true" /></div>
              <label className="preview-field"><span>Source</span><select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>{sources.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
              <FontQa buffer={fontBuffer} compact label="SOURCE QA" />
            </section>

            <section className="preview-card">
              <div className="preview-card-head"><p className="eyebrow">TEMPLATE</p><span>{TEMPLATES.length}</span></div>
              <div className="preview-template-grid">
                {TEMPLATES.map((entry) => { const Icon = entry.icon; return <button key={entry.id} type="button" className={template === entry.id ? 'is-active' : ''} aria-pressed={template === entry.id} onClick={() => setTemplate(entry.id)}><Icon size={14} aria-hidden="true" /><strong>{entry.label}</strong><small>{entry.note}</small></button> })}
              </div>
            </section>

            <section className="preview-card">
              <div className="preview-card-head"><p className="eyebrow">FRAME</p><span>{format.label}</span></div>
              <label className="preview-field"><span>Preview text</span><textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} /></label>
              <div className="preview-field"><span>Palette</span><Segmented label="Preview palette" size="sm" value={theme} onChange={setTheme} options={Object.keys(THEMES).map((id) => ({ value: id, label: id[0].toUpperCase() + id.slice(1) }))} /></div>
              <div className="preview-field"><span>Format</span><Segmented label="Preview format" size="sm" value={formatId} onChange={setFormatId} options={FORMATS.map((entry) => ({ value: entry.id, label: entry.label }))} /></div>
              <Button variant="light" size="sm" onClick={download} disabled={!ready}><Download size={14} aria-hidden="true" /> Download PNG</Button>
            </section>
          </aside>

          <section className="preview-stage" aria-labelledby="preview-stage-title">
            <div className="preview-stage-head"><p className="eyebrow" id="preview-stage-title">LIVE PREVIEW</p><span>{name} · {weight} · {template}</span></div>
            <div className="preview-canvas-wrap">
              <canvas ref={canvasRef} className="preview-canvas" role="img" aria-label={`${template} preview of ${name}`} />
            </div>
            <div className="preview-stage-foot"><span>{ready ? 'RENDERED' : 'LOADING FONT'}</span><span>ALL PREVIEWS ARE PROOF IMAGES. RELEASE QA IS SEPARATE.</span></div>
          </section>
        </div>
      </main>
    </div>
  )
}
