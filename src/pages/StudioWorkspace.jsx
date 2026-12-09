import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, ChevronUp, Download, Eye, EyeOff, Grid3X3, Hand, Image, Keyboard, Lock, MousePointer2, Pause, Play, Plus, Redo2, RotateCcw, RotateCw, Sparkles, Trash2, Type, Undo2, Unlock, X, ZoomIn, ZoomOut } from 'lucide-react'
import { ShaderCanvas } from '../components/editor/ShaderCanvas.jsx'
import { Button, Eyebrow, Segmented } from '../components/Ui.jsx'
import { ParamRow, StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { DynamicAnatomyStage } from '../components/DynamicAnatomyStage.jsx'
import { BASE_FONTS, getBaseById, restoreCustomBases } from '../engine/base-fonts.js'
import { MATRIX_BY_ID, nearestMatrixFont } from '../data/matrix-fonts.js'
import { ALL_FONTS } from '../data/packs.js'
import { DEFAULT_REMIX_PARAMS, REMIX_GROUPS, REMIX_PARAMETERS } from '../project/params.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

// Panels (Dec 9): Start + Font merged into one "Base font" panel — picking
// a base is one job. Spacing lives in the right inspector now. Preview was
// the canvas again, so it is gone — the canvas IS the preview, and it plays.
const PANELS = [
  ['basefont', 'Base font', Sparkles],
  ['glyphs', 'Letters', Type],
  ['anatomy', 'Parts', Grid3X3],
  ['export', 'Save', Download],
]

const PERSONALITIES = [
  { id: 'Classical', label: 'Strong', base: 'libre-baskerville', family: "'Libre Baskerville'", note: 'Baskerville' },
  { id: 'Minimal', label: 'Plain', base: 'inter', family: "'Inter'", note: 'Inter' },
  { id: 'Playful', label: 'Fun', base: 'anybody', family: "'Anybody'", note: 'Anybody' },
]

// Motion presets for the timeline widget (Dec 9). The widget lists the
// MotionLab effects (the internal library at /studio/motion), each as a
// transform pose the canvas type layer can actually do — the same pose math
// drives the canvas and the widget previews, so a preview shows exactly
// what the canvas will do. The full MotionLab components stay in the
// library; these are their movement, not their rendering.
// step > 0 quantises the motion (CountUp ticks, Pixelate steps).
const MOTION_PRESETS = {
  none: { label: 'Still', x: 0, y: 0, rot: 0, scale: 0, blur: 0, opacity: 0, xFreq: 1, yFreq: 0.8, step: 0 },
  pressure: { label: 'Pressure', x: 0, y: 0, rot: 0, scale: 0.07, blur: 0, opacity: 0, xFreq: 0.5, yFreq: 0.5, step: 0 },
  proximity: { label: 'Proximity', x: 0, y: -8, rot: 0, scale: 0.03, blur: 0, opacity: 0, xFreq: 0.7, yFreq: 0.7, step: 0 },
  focus: { label: 'True focus', x: 0, y: 0, rot: 0, scale: 0.02, blur: 3, opacity: 0, xFreq: 0.6, yFreq: 0.6, step: 0 },
  countup: { label: 'CountUp', x: 0, y: 18, rot: 0, scale: 0, blur: 0, opacity: 0, xFreq: 1, yFreq: 1, step: 6 },
  velocity: { label: 'Velocity', x: 70, y: 0, rot: 1.5, scale: 0, blur: 0, opacity: 0, xFreq: 0.35, yFreq: 1, step: 0 },
  decrypt: { label: 'Decrypt', x: 4, y: 2, rot: 0.5, scale: 0, blur: 0, opacity: 0.25, xFreq: 7, yFreq: 9, step: 0 },
  curve: { label: 'Curved loop', x: 12, y: 14, rot: 8, scale: 0.01, blur: 0, opacity: 0, xFreq: 0.5, yFreq: 0.5, step: 0 },
  warp: { label: 'Warp', x: 0, y: 12, rot: 0, scale: 0.05, blur: 0, opacity: 0, xFreq: 1, yFreq: 1.4, step: 0 },
  tech: { label: 'Tech text', x: 0, y: 0, rot: 0, scale: 0.015, blur: 0, opacity: 0.08, xFreq: 0.4, yFreq: 0.4, step: 0 },
  pixelate: { label: 'Pixelate', x: 10, y: 10, rot: 0, scale: 0, blur: 0, opacity: 0, xFreq: 1, yFreq: 1, step: 8 },
}
const MOTION_LEGACY = { drift: 'velocity', wave: 'curve', sway: 'proximity', pulse: 'pressure', bounce: 'velocity' }
const MOTION_SPEEDS = [0.25, 0.5, 1, 2, 3]

// One preset's transform at a given phase — shared by the canvas and the
// widget previews, so a preview shows exactly what the canvas will do.
function motionPose(presetId, phase, drift) {
  const def = MOTION_PRESETS[presetId] || MOTION_PRESETS.none
  const quantize = (value) => (def.step ? Math.round(value / def.step) * def.step : value)
  return {
    x: quantize(Math.sin(phase * def.xFreq) * def.x * drift),
    y: quantize(Math.cos(phase * def.yFreq) * def.y * drift),
    rotation: Math.sin(phase) * def.rot * drift,
    scale: 1 + Math.sin(phase * 1.3) * def.scale * drift,
    blur: Math.abs(Math.sin(phase * def.yFreq)) * def.blur * drift,
    opacity: 1 - Math.abs(Math.sin(phase * 3)) * def.opacity * drift,
  }
}

// First-line baseline offset of a type layer, from the layer box centre,
// in artboard units (unscaled — the caller multiplies by layer.scale).
// The text is top-aligned in its box at 118px / 0.9 line-height; the ascent
// is measured on a scratch canvas so it follows the actual font.
let baselineCanvas = null
function layerBaselineOffset(node) {
  const textEl = node?.querySelector('.editor-type-text')
  if (!textEl) return 0
  const cs = window.getComputedStyle(textEl)
  const fontSize = parseFloat(cs.fontSize) || 118
  const lineHeight = parseFloat(cs.lineHeight) || fontSize * 0.9
  let ascent = fontSize * 0.8
  try {
    if (!baselineCanvas) baselineCanvas = document.createElement('canvas')
    const ctx = baselineCanvas.getContext('2d')
    ctx.font = `${cs.fontWeight || ''} ${fontSize}px ${cs.fontFamily}`
    const m = ctx.measureText('Hg')
    if (m.actualBoundingBoxAscent) ascent = m.actualBoundingBoxAscent
  } catch { /* keep the estimate */ }
  const boxH = node.offsetHeight || lineHeight
  const firstBaselineFromTop = (lineHeight - fontSize) / 2 + ascent
  return firstBaselineFromTop - boxH / 2
}


const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const FIGURES = '0123456789'
const FX_FIELDS = REMIX_PARAMETERS.filter((param) => param.group === 'FX' && param.type !== 'select')
const FX_TARGET = REMIX_PARAMETERS.find((param) => param.id === 'fxTarget')
const TARGET_OPTIONS = [{ value: 'stroke', label: 'Stroke' }, { value: 'outline', label: 'Outline' }, { value: 'counter', label: 'Counter' }]

function Collapsible({ title, children, open = true }) {
  const [expanded, setExpanded] = useState(open)
  return (
    <section className={`workspace-section ${expanded ? 'is-open' : ''}`}>
      <button type="button" className="workspace-section-head" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
        <span>{title}</span><ChevronDown size={13} aria-hidden="true" />
      </button>
      {expanded ? <div className="workspace-section-body">{children}</div> : null}
    </section>
  )
}

// A preset's live mini-preview: an "Aa" in the project font, animated by the
// same pose math as the canvas, on its own clock so it moves even while the
// timeline is paused.
function MotionPreview({ preset, speed, drift, family }) {
  const ref = useRef(null)
  useEffect(() => {
    let frame = 0
    const started = performance.now()
    const tick = (now) => {
      const t = (now - started) / 1000
      const phase = (t * speed / 4) * Math.PI * 2
      const pose = motionPose(preset, phase, drift)
      const el = ref.current
      if (el) {
        el.style.transform = `translate(${(pose.x * 0.22).toFixed(1)}px, ${(pose.y * 0.22).toFixed(1)}px) rotate(${pose.rotation.toFixed(2)}deg) scale(${(1 + (pose.scale - 1) * 3).toFixed(3)})`
        el.style.filter = pose.blur ? `blur(${(pose.blur * 0.3).toFixed(2)}px)` : ''
        el.style.opacity = pose.opacity.toFixed(3)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [preset, speed, drift])
  return <span ref={ref} className="motion-preview-aa" style={{ fontFamily: family }}>Aa</span>
}

// Number field with a draft, so typing "0.25" does not get reset mid-type
// by the formatted value (the same reason ParamRow uses NumberInput).
function MotionNumber({ value, min, max, step, onCommit, ariaLabel }) {
  const [draft, setDraft] = useState(value.toFixed(2))
  const [focused, setFocused] = useState(false)
  useEffect(() => { if (!focused) setDraft(value.toFixed(2)) }, [value, focused])
  return (
    <input
      className="motion-value-number"
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      aria-label={ariaLabel}
      onFocus={() => setFocused(true)}
      onBlur={() => { setFocused(false); const n = Number(draft); if (Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, n))) }}
      onChange={(event) => { setDraft(event.target.value); const n = Number(event.target.value); if (event.target.value !== '' && Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, n))) }}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }}
    />
  )
}

export default function StudioWorkspace() {
  const { project, base, chooseBase, updateParam, updateProject, setGlyphEffects, resetGlyphEdit, setMergeSource, undo, redo, canUndo, canRedo, saveVersion, setName } = useTypeProject()
  const { family, buffer, stats, status } = useProjectFont(project)
  const [params, setParams] = useSearchParams()
  // Old panel ids (?panel=brief|base|spacing|preview) still arrive from
  // bookmarks, deep-links and other pages — they all mean the merged
  // Base font panel now.
  const rawPanel = params.get('panel') || 'basefont'
  const panel = ['brief', 'base', 'spacing', 'preview'].includes(rawPanel) ? 'basefont' : rawPanel
  const [text, setText] = useState('Type has a voice.')
  const [matrix, setMatrix] = useState({ x: 0.28, y: 0.30 })
  const [selected, setSelected] = useState('R')
  const [caseMode, setCaseMode] = useState('upper')
  const [serifAnatomy, setSerifAnatomy] = useState(false)
  const [pair, setPair] = useState('AV')
  const [pairValue, setPairValue] = useState(-40)
  const [helpOpen, setHelpOpen] = useState(false)
  const [shortcutMessage, setShortcutMessage] = useState('')
  const [renaming, setRenaming] = useState(false)
  // Text-box sizes (width/height) persist per layer id in local storage, so
  // a resized box survives a reload and a panel switch. Layers themselves are
  // still session state; only the box size is stored.
  const TYPE_BOX_KEY = 'craydl-canvas-type-box-v1'
  const loadBoxSizes = () => {
    try { return JSON.parse(window.localStorage.getItem(TYPE_BOX_KEY) || '{}') || {} } catch { return {} }
  }
  const initialLayers = [
    { id: 'shader', name: 'Shader', kind: 'shader', visible: true, locked: true },
    { id: 'grid', name: 'Grid', kind: 'grid', visible: true, locked: true },
    { id: 'type', name: 'Type', kind: 'type', visible: true, locked: false, text: 'Type has a voice.', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, w: null, h: null },
  ]
  const [layers, setLayers] = useState(() => {
    const saved = loadBoxSizes()
    return initialLayers.map((entry) => (entry.kind === 'type' && saved[entry.id]
      ? { ...entry, w: saved[entry.id].w ?? null, h: saved[entry.id].h ?? null }
      : entry))
  })
  useEffect(() => {
    try {
      const sizes = {}
      for (const entry of layers) if (entry.kind === 'type' && (entry.w != null || entry.h != null)) sizes[entry.id] = { w: entry.w ?? null, h: entry.h ?? null }
      window.localStorage.setItem(TYPE_BOX_KEY, JSON.stringify(sizes))
    } catch { /* storage unavailable — the box still resizes for this visit */ }
  }, [layers])
  const [selectedLayerId, setSelectedLayerId] = useState('type')
  const [tool, setTool] = useState('select')
  const [zoom, setZoom] = useState(0.72)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [motion, setMotion] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('craydl-canvas-motion-v1') || 'null')
      if (saved) {
        // Pre-Dec-9 pose ids (drift/wave/sway/pulse/bounce) map to their
        // nearest MotionLab effect; unknown ids fall back to Velocity.
        const id = MOTION_PRESETS[saved.preset] ? saved.preset : (MOTION_LEGACY[saved.preset] || 'velocity')
        return { preset: id, speed: Number(saved.speed) || 1, drift: saved.drift ?? 1 }
      }
    } catch { /* ignore */ }
    return { preset: 'proximity', speed: 1, drift: 1 }
  })
  useEffect(() => {
    try { window.localStorage.setItem('craydl-canvas-motion-v1', JSON.stringify(motion)) } catch { /* ignore */ }
  }, [motion])
  const duration = 4
  const viewportRef = useRef(null)
  const gestureRef = useRef(null)
  const selectedLayer = layers.find((entry) => entry.id === selectedLayerId) || layers.find((entry) => entry.kind === 'type')
  const typeLayers = layers.filter((entry) => entry.kind === 'type')
  const updateLayer = (id, patch) => setLayers((current) => current.map((entry) => entry.id === id ? { ...entry, ...patch } : entry))
  // Editing the type in place updates the layer AND the project text the
  // preview, poster and export use — one text, not a dead local copy.
  const updateSelectedText = (value) => {
    const target = selectedLayer?.kind === 'type' ? selectedLayer : typeLayers[0]
    if (!target) return
    updateLayer(target.id, { text: value })
    setText(value)
  }
  const fitArtboard = () => {
    const box = viewportRef.current?.getBoundingClientRect()
    if (!box) return
    const next = Math.min((box.width - 44) / 900, (box.height - 44) / 600, 1)
    setZoom(Math.max(0.28, Number(next.toFixed(2))))
    setPan({ x: 0, y: 0 })
  }
  useEffect(() => {
    const timer = window.setTimeout(fitArtboard, 60)
    return () => window.clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!playing) return undefined
    let frame = 0
    const started = performance.now() - time * 1000
    const tick = (now) => {
      setTime((((now - started) / 1000) % duration + duration) % duration)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, duration])
  const matrixRef = useRef(null)
  const dragging = useRef(false)
  const matrixTimer = useRef(null)
  const lastMatrixBase = useRef(null)
  const editStartText = useRef('')
  const caretOffset = useRef(null)
  const [editingLayerId, setEditingLayerId] = useState(null)
  // Baseline snap guide while dragging a type layer: { x, y } in artboard
  // coords, or null. Rendered as lines inside the artboard.
  const [snapGuide, setSnapGuide] = useState(null)

  // The dot follows the active base when the base changes elsewhere
  // (Base strip, personalities, deep-link) — never while dragging, and
  // never for a base the matrix doesn't know (custom uploads, merges).
  useEffect(() => {
    if (dragging.current || project.merge) return
    const entry = MATRIX_BY_ID[base.id]
    if (entry) setMatrix({ x: entry.x, y: entry.y })
  }, [base.id, project.merge])

  // The picker remembers the last font it applied, so dragging inside one
  // font's region doesn't re-apply (and re-commit) the same base.
  useEffect(() => { lastMatrixBase.current = base.id }, [base.id])

  // Entering edit mode focuses the text box and puts the caret at the end,
  // so typing works straight away. A plain click only made the box editable
  // — it never focused it, so keystrokes went nowhere.
  useEffect(() => {
    if (!editingLayerId) return
    caretOffset.current = null
    const node = document.querySelector('.editor-type-text[contenteditable="true"]')
    if (!node) return
    node.focus()
    const range = document.createRange()
    range.selectNodeContents(node)
    range.collapse(false)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }, [editingLayerId])

  // Typing re-renders the editable box on every keystroke (the layer text
  // is React state), and React resetting the text node drops the caret to
  // the start — which typed backwards. Restore the caret after each render.
  useEffect(() => {
    if (!editingLayerId || caretOffset.current == null) return
    const node = document.querySelector('.editor-type-text[contenteditable="true"]')
    if (!node) return
    const textNode = node.firstChild
    const offset = textNode ? Math.min(caretOffset.current, (textNode.textContent || '').length) : 0
    const range = document.createRange()
    if (textNode) range.setStart(textNode, offset)
    else range.setStart(node, 0)
    range.collapse(true)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  })
  const fontFamily = family ? `'${family}', '${base.name}'` : `'${base.name}'`
  const displayName = project.familyName || project.name.replace(/^Kessel Study$/i, 'Funnel Display Study')
  const selectedEffects = project.glyphEdits?.[selected]?.effects || {}
  const kerning = project.kerning || {}

  const deepLinkHandled = useRef(false)

  // Old-route deep-links (?packFont=, ?base=, ?a=&b=) land here via the App
  // redirects, which now preserve the query string. Apply once, then strip
  // the params from the URL so a refresh doesn't re-apply them.
  const stripDeepLinkParams = () => {
    const next = new URLSearchParams(window.location.search)
    next.delete('packFont'); next.delete('base'); next.delete('a'); next.delete('b')
    const qs = next.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }

  useEffect(() => {
    if (deepLinkHandled.current) return
    deepLinkHandled.current = true
    const query = new URLSearchParams(window.location.search)
    const packFont = ALL_FONTS.find((entry) => entry.id === query.get('packFont'))
    if (packFont) {
      const packBase = getBaseById(packFont.baseId)
      if (packBase) {
        chooseBase(packBase.id, { keepParams: false, name: packFont.name })
        updateProject({ params: { ...DEFAULT_REMIX_PARAMS, ...(packFont.remix || {}) } })
        setShortcutMessage(`${packFont.name} loaded — ${packBase.name} base with the ${packFont.name} remix.`)
      }
      stripDeepLinkParams()
      return
    }
    const requestedBase = query.get('base')
    if (requestedBase) {
      const found = getBaseById(requestedBase)
      if (found) {
        chooseBase(found.id, { keepParams: true, name: `${found.name} Study` })
        setShortcutMessage(`Suggested base loaded: ${found.name}.`)
      } else if (requestedBase.startsWith('custom-')) {
        // Custom bases restore from IndexedDB async; retry once they're back.
        restoreCustomBases().then(() => {
          const restored = getBaseById(requestedBase)
          if (restored) {
            chooseBase(restored.id, { keepParams: true, name: `${restored.name} Study` })
            setShortcutMessage(`Suggested base loaded: ${restored.name}.`)
          }
        })
      }
      stripDeepLinkParams()
      return
    }
    const aId = query.get('a')
    const bId = query.get('b')
    if (aId && bId) {
      const aBase = getBaseById(aId)
      const bBase = getBaseById(bId)
      if (aBase && bBase) {
        setMergeSource({ aId, bId, blend: 0.5, mode: 'outline', familyName: project.familyName || project.name })
        setShortcutMessage(`Merged ${aBase.name} with ${bBase.name}.`)
      }
      stripDeepLinkParams()
    }
  }, [])

  const setPanel = (id) => {
    const next = new URLSearchParams(params)
    next.set('panel', id)
    setParams(next, { replace: true })
  }

  // The picker: the dot picks the nearest font, which becomes the project
  // base (keepParams so the tweaks stay). No blends, no dead zones — every
  // point resolves to a complete font.
  const applyMatrix = (x = matrix.x, y = matrix.y) => {
    const picked = nearestMatrixFont(x, y)
    if (!picked || picked.id === lastMatrixBase.current) return
    lastMatrixBase.current = picked.id
    chooseBase(picked.id, { keepParams: true, name: project.name })
  }

  // While dragging, apply at most once per 120ms — the compile is debounced
  // downstream, but each apply also commits a project version (undo entry).
  const scheduleMatrixApply = (x, y) => {
    if (matrixTimer.current) window.clearTimeout(matrixTimer.current)
    matrixTimer.current = window.setTimeout(() => { matrixTimer.current = null; applyMatrix(x, y) }, 120)
  }

  const matrixPoint = (event) => {
    const box = matrixRef.current?.getBoundingClientRect()
    if (!box) return null
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    }
  }

  const onMatrixPointer = (event) => {
    const point = matrixPoint(event)
    if (!point) return
    setMatrix(point)
    if (!dragging.current) return
    scheduleMatrixApply(point.x, point.y)
  }

  const downloadFont = () => {
    if (!buffer) return
    const blob = new Blob([buffer], { type: 'font/otf' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Craydl-${(displayName || 'Workspace').replace(/\s+/g, '-')}.otf`
    a.click()
    URL.revokeObjectURL(url)
  }

  const downloadPoster = async () => {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 1500
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#f2f0e8'
    ctx.fillRect(0, 0, 1200, 1500)
    ctx.fillStyle = '#111'
    ctx.font = `400 154px ${fontFamily}`
    ctx.fillText(text, 72, 560)
    ctx.font = '400 24px Inter, sans-serif'
    ctx.fillStyle = '#6b6b61'
    ctx.fillText(`${displayName.toUpperCase()} / WORKSPACE SPECIMEN`, 72, 620)
    ctx.font = '400 20px Inter, sans-serif'
    ctx.fillText(`${base.name} · TEST FONT`, 72, 1420)
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `Craydl-${(displayName || 'Workspace').replace(/\s+/g, '-')}-poster.png`
    a.click()
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target
      const typing = target?.closest?.('input, textarea, select, [contenteditable="true"]')
      if (typing) return
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      if (mod && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) { redo(); setShortcutMessage('Redo') } else { undo(); setShortcutMessage('Undo') }
        return
      }
      if ((mod && key === 'y') || (mod && event.shiftKey && key === 'z')) {
        event.preventDefault(); redo(); setShortcutMessage('Redo'); return
      }
      if (mod && key === 's') {
        event.preventDefault(); saveVersion(); setShortcutMessage('Version saved'); return
      }
      if (mod && key === 'e') {
        event.preventDefault(); setPanel('export'); setShortcutMessage('Export panel'); return
      }
      if (mod && /^[1-4]$/.test(key)) {
        event.preventDefault(); setPanel(PANELS[Number(key) - 1][0]); return
      }
      if (event.altKey && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault()
        const index = PANELS.findIndex(([id]) => id === panel)
        const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + PANELS.length) % PANELS.length
        setPanel(PANELS[next][0]); return
      }
      if (event.key === '[' || event.key === ']') {
        event.preventDefault()
        const delta = event.key === '[' ? -0.005 : 0.005
        updateParam('tracking', Math.min(0.1, Math.max(-0.05, Number(((project.params?.tracking || 0) + delta).toFixed(3)))))
        setShortcutMessage(`Tracking ${delta > 0 ? '+' : ''}${delta} em`)
        return
      }
      if (event.key === '?') {
        event.preventDefault(); setHelpOpen(true); return
      }
      if (event.key === 'Escape') setHelpOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [panel, project.params?.tracking, redo, undo, saveVersion, updateParam, setPanel])

  const onToggleKey = (event, current, setter) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    setter(event.key === 'ArrowRight' || event.key === 'ArrowDown')
  }

  const pairKey = pair.toUpperCase()
  const applyKerning = () => updateProject({ kerning: { ...(project.kerning || {}), [pairKey]: Number(pairValue) } })

  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)))
  // The Parts diagram uses the same font object in the left panel and on
  // the canvas (Dec 9: the diagram lives on the canvas, full size).
  const anatomyFont = serifAnatomy ? { id: 'serif-anatomy', name: 'Libre Baskerville', family: "'Libre Baskerville'", file: '/fonts/base/LibreBaskerville-Variable.ttf' } : { ...base, buffer }

  // Add a type layer. A picked letter lands below the main type on its own
  // line (same baseline row as the other letters); a drop lands where you
  // release it. Positions are artboard coords; the layer is centred on them.
  const addTypeLayer = (text = 'New type', at = null) => {
    const id = `type-${Date.now()}`
    setLayers((current) => {
      const main = current.find((entry) => entry.id === 'type' && entry.kind === 'type')
      const siblings = current.filter((entry) => entry.kind === 'type').length
      const isLetter = text.length <= 2
      const position = at || (isLetter && main
        ? { x: -320 + (siblings % 6) * 110, y: main.y + 190 }
        : { x: 30, y: 20 })
      return [{ id, name: isLetter ? `Letter ${text}` : `Type ${siblings + 1}`, kind: 'type', visible: true, locked: false, text, x: position.x, y: position.y, scale: 1, rotation: 0, opacity: 1, w: null, h: null }, ...current]
    })
    setSelectedLayerId(id)
  }

  const removeLayer = (id) => {
    setLayers((current) => current.filter((entry) => entry.id !== id || entry.kind !== 'type'))
    if (selectedLayerId === id) setSelectedLayerId('type')
  }

  const moveLayer = (id, direction) => {
    setLayers((current) => {
      const index = current.findIndex((entry) => entry.id === id)
      const next = index + direction
      if (index < 0 || next < 0 || next >= current.length) return current
      const copy = [...current]
      const [entry] = copy.splice(index, 1)
      copy.splice(next, 0, entry)
      return copy
    })
  }

  const animatedLayer = (layer) => {
    if (layer.kind !== 'type') return layer
    if (motion.preset === 'none') return layer
    const phase = (time * motion.speed / duration) * Math.PI * 2
    const pose = motionPose(motion.preset, phase, motion.drift)
    return {
      ...layer,
      x: layer.x + pose.x,
      y: layer.y + pose.y,
      rotation: layer.rotation + pose.rotation,
      scale: layer.scale * pose.scale,
      opacity: layer.opacity * pose.opacity,
      blur: pose.blur,
    }
  }

  const beginGesture = (event) => {
    const target = event.target
    // While editing text, pointer events inside the editable text belong to
    // the text cursor — they must not start a move gesture.
    if (editingLayerId && target.closest?.('[contenteditable="true"]')) return
    const handle = target.closest?.('[data-handle]')?.dataset.handle
    const layerNode = target.closest?.('[data-layer-id]')
    const layerId = layerNode?.dataset.layerId
    if (tool === 'hand') {
      gestureRef.current = { mode: 'pan', startX: event.clientX, startY: event.clientY, panX: pan.x, panY: pan.y }
      event.currentTarget.setPointerCapture?.(event.pointerId)
      return
    }
    if (!layerId) {
      setSelectedLayerId(null)
      return
    }
    const layer = layers.find((entry) => entry.id === layerId)
    if (!layer || layer.locked) { setSelectedLayerId(layerId); return }
    setSelectedLayerId(layerId)
    const rect = layerNode.getBoundingClientRect()
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    if (handle) {
      const startDistance = Math.max(1, Math.hypot(event.clientX - center.x, event.clientY - center.y))
      const startAngle = Math.atan2(event.clientY - center.y, event.clientX - center.x)
      const resize = ['e', 'w', 'n', 's'].includes(handle)
      gestureRef.current = {
        mode: handle === 'rotate' ? 'rotate' : resize ? 'resize' : 'scale',
        layerId, center, startDistance, startAngle, startScale: layer.scale, startRotation: layer.rotation,
        handle,
        startX: event.clientX, startY: event.clientY,
        // offsetWidth/offsetHeight are layout sizes in artboard units — the
        // CSS transform does not affect them, so they are the true box size
        // even when the layer is scaled or rotated.
        startW: layer.w ?? layerNode.offsetWidth,
        startH: layer.h ?? layerNode.offsetHeight,
      }
    } else {
      // A plain click (no drag) on the selected type layer's text enters
      // edit mode; a drag moves the layer instead (decided on pointerup).
      const maybeEdit = selectedLayerId === layerId && layer.kind === 'type' && target.closest?.('.editor-type-text') ? layerId : null
      gestureRef.current = { mode: 'move', layerId, startX: event.clientX, startY: event.clientY, x: layer.x, y: layer.y, maybeEdit }
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const moveGesture = (event) => {
    const gesture = gestureRef.current
    if (!gesture) return
    if (gesture.mode === 'pan') {
      setPan({ x: gesture.panX + event.clientX - gesture.startX, y: gesture.panY + event.clientY - gesture.startY })
      return
    }
    if (gesture.mode === 'move') {
      let x = gesture.x + (event.clientX - gesture.startX) / zoom
      let y = gesture.y + (event.clientY - gesture.startY) / zoom
      const guide = {}
      const layer = layers.find((entry) => entry.id === gesture.layerId)
      if (layer?.kind === 'type') {
        const node = document.querySelector(`[data-layer-id="${gesture.layerId}"]`)
        const offset = layerBaselineOffset(node) * layer.scale
        const myBaseline = y + offset
        for (const other of layers) {
          if (other.id === gesture.layerId || other.kind !== 'type' || !other.visible) continue
          const otherNode = document.querySelector(`[data-layer-id="${other.id}"]`)
          const otherBaseline = other.y + layerBaselineOffset(otherNode) * other.scale
          if (Math.abs(myBaseline - otherBaseline) <= 10) {
            y = otherBaseline - offset
            guide.y = otherBaseline
            break
          }
        }
        for (const other of layers) {
          if (other.id === gesture.layerId || !other.visible) continue
          if (Math.abs(x - other.x) <= 10) { x = other.x; guide.x = other.x; break }
        }
      }
      updateLayer(gesture.layerId, { x, y })
      setSnapGuide(Object.keys(guide).length ? guide : null)
      return
    }
    if (gesture.mode === 'resize') {
      // Pointer delta in artboard units, rotated back into the layer's local
      // axes (the layer may be rotated), then un-scaled to box units. The box
      // grows around its centre, which is the layer's x/y anchor.
      const dx = (event.clientX - gesture.startX) / zoom
      const dy = (event.clientY - gesture.startY) / zoom
      const theta = (gesture.startRotation * Math.PI) / 180
      const localX = (dx * Math.cos(theta) + dy * Math.sin(theta)) / gesture.startScale
      const localY = (-dx * Math.sin(theta) + dy * Math.cos(theta)) / gesture.startScale
      const patch = {}
      if (gesture.handle === 'e') patch.w = clamp(Math.round(gesture.startW + localX), 80, 900)
      if (gesture.handle === 'w') patch.w = clamp(Math.round(gesture.startW - localX), 80, 900)
      if (gesture.handle === 's') patch.h = clamp(Math.round(gesture.startH + localY), 40, 600)
      if (gesture.handle === 'n') patch.h = clamp(Math.round(gesture.startH - localY), 40, 600)
      updateLayer(gesture.layerId, patch)
      return
    }
    const distance = Math.hypot(event.clientX - gesture.center.x, event.clientY - gesture.center.y)
    const angle = Math.atan2(event.clientY - gesture.center.y, event.clientX - gesture.center.x)
    if (gesture.mode === 'scale') updateLayer(gesture.layerId, { scale: clamp(gesture.startScale * (distance / gesture.startDistance), 0.2, 4) })
    if (gesture.mode === 'rotate') updateLayer(gesture.layerId, { rotation: gesture.startRotation + ((angle - gesture.startAngle) * 180) / Math.PI })
  }

  const endGesture = (event) => {
    const gesture = gestureRef.current
    gestureRef.current = null
    setSnapGuide(null)
    if (gesture?.maybeEdit && event) {
      const moved = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY)
      if (moved < 5) {
        const layer = layers.find((entry) => entry.id === gesture.maybeEdit)
        if (layer && !layer.locked) {
          editStartText.current = layer.text || ''
          setPlaying(false)
          setEditingLayerId(gesture.maybeEdit)
        }
      }
    }
  }
  const zoomBy = (delta) => setZoom((value) => clamp(value + delta, 0.2, 2))
  const fit = () => fitArtboard()

  // A letter button: click puts the letter on the canvas as its own layer,
  // drag drops it where you release it (the viewport handles the drop).
  const glyphButton = (char) => (
    <button
      type="button"
      key={char}
      draggable
      className={selected === char ? 'is-active' : ''}
      onClick={() => { setSelected(char); addTypeLayer(char) }}
      onDragStart={(event) => { event.dataTransfer.setData('text/plain', char); event.dataTransfer.effectAllowed = 'copy' }}
      title={`Add ${char} to the canvas`}
    >{char}</button>
  )

  const panelContent = useMemo(() => {
    const pickedMatrix = nearestMatrixFont(matrix.x, matrix.y)
    if (panel === 'basefont') {
      return (
        <div className="workspace-basefont">
          <div className="workspace-personalities">
            {PERSONALITIES.map((entry) => (
              <button key={entry.id} type="button" className={base.id === entry.base ? 'is-active' : ''} aria-pressed={base.id === entry.base} onClick={() => chooseBase(entry.base, { keepParams: true, name: `${entry.label} Study` })}>
                <span style={{ fontFamily: entry.family }}>Aa</span>
                <strong>{entry.label}</strong>
              </button>
            ))}
          </div>
          <div className="matrix-endpoints" aria-hidden="true"><span><b style={{ fontFamily: "'Inter'" }}>Aa</b>SIMPLE</span><span><b style={{ fontFamily: "'Libre Baskerville'" }}>Aa</b>FANCY</span></div>
          <div className="workspace-matrix" ref={matrixRef} onPointerDown={(event) => { dragging.current = true; onMatrixPointer(event) }} onPointerMove={onMatrixPointer} onPointerUp={(event) => { const point = matrixPoint(event); dragging.current = false; if (matrixTimer.current) { window.clearTimeout(matrixTimer.current); matrixTimer.current = null } if (point) { setMatrix(point); applyMatrix(point.x, point.y) } }} onPointerCancel={() => { dragging.current = false; if (matrixTimer.current) { window.clearTimeout(matrixTimer.current); matrixTimer.current = null } }} role="application" aria-label="Font picker. Horizontal is simple to fancy. Vertical is calm at the top to loud at the bottom. Move across it to change fonts.">
            <span className="matrix-label top">CALM</span>
            <span className="matrix-label bottom">LOUD</span>
            <span className="matrix-label left">SIMPLE</span>
            <span className="matrix-label right">FANCY</span>
            <span className="matrix-point" style={{ left: `${matrix.x * 100}%`, top: `${matrix.y * 100}%` }} />
          </div>
          <div className="matrix-picked" aria-live="polite"><b style={{ fontFamily: `'${pickedMatrix?.name || base.name}'` }}>Aa</b><strong>{pickedMatrix?.name || base.name}</strong><span>{(pickedMatrix?.categories || []).join(' · ')}</span></div>
          <div className="matrix-readout" aria-live="polite"><span>SIMPLE {Math.round((1 - matrix.x) * 100)}%</span><span>FANCY {Math.round(matrix.x * 100)}%</span><span>CALM {Math.round((1 - matrix.y) * 100)}%</span><span>LOUD {Math.round(matrix.y * 100)}%</span></div>
          <p className="workspace-note">Move around the matrix — the font changes as you move. No points, no snapping: wherever the dot rests, the nearest font becomes your base. Pick it, tweak it, export it.</p>
          <div className="workspace-row">
            <Button size="sm" variant="dark-secondary" onClick={() => { if (matrixTimer.current) { window.clearTimeout(matrixTimer.current); matrixTimer.current = null } setMatrix({ x: 0.10, y: 0.15 }); chooseBase('inter', { keepParams: true }) }}>Start over</Button>
          </div>
          <Collapsible title="BASE FONTS" open>
            <div className="workspace-base-grid">
              {BASE_FONTS.map((entry) => (
                <button key={entry.id} type="button" className={entry.id === base.id ? 'is-active' : ''} onClick={() => chooseBase(entry.id, { keepParams: true, name: `${entry.name} Study` })}>
                  <b style={{ fontFamily: `'${entry.name}'` }}>Aa</b>
                  <strong>{entry.name}</strong>
                  <small>{entry.note}</small>
                </button>
              ))}
            </div>
          </Collapsible>
        </div>
      )
    }
    if (panel === 'glyphs') {
      return (
        <div className="workspace-glyphs">
          <div className="workspace-glyph-tabs">
            <span>UPPERCASE</span>
            {UPPER.split('').map(glyphButton)}
            <span>LOWERCASE</span>
            {LOWER.split('').map(glyphButton)}
            <span>FIGURES</span>
            {FIGURES.split('').map(glyphButton)}
          </div>
          <div className="workspace-glyph-preview" style={{ fontFamily }}>{selected}</div>
          <p className="workspace-note">Click a letter to put it on the canvas — or drag it there. Its effects live in the right panel under Glyph FX.</p>
        </div>
      )
    }
    if (panel === 'anatomy') {
      return (
        <div className="workspace-anatomy">
          <div className="workspace-anatomy-controls">
            <Segmented label="Case" size="sm" value={caseMode} onChange={setCaseMode} options={[{ value: 'upper', label: 'Uppercase' }, { value: 'lower', label: 'Lowercase' }]} />
            <button type="button" className={`workspace-toggle ${serifAnatomy ? 'is-active' : ''}`} aria-pressed={serifAnatomy} onClick={() => setSerifAnatomy((value) => !value)} onKeyDown={(event) => onToggleKey(event, serifAnatomy, setSerifAnatomy)}><Check size={12} aria-hidden="true" /> Show serifs</button>
            <Link className="text-link" to="/studio/anatomy">Full atlas + notes</Link>
          </div>
          <p className="workspace-note">Every part of this font is drawn on the canvas — hover a label to highlight its part.</p>
        </div>
      )
    }
    return (
      <div className="workspace-export">
        <Eyebrow>SAVE YOUR FONT</Eyebrow>
        <h2>{displayName}</h2>
        <p>{stats?.charCount || 65} letters. Test font only.</p>
        <div className="workspace-row"><Button size="sm" variant="light" onClick={downloadFont}><Download size={12} aria-hidden="true" /> Download OTF</Button><Button size="sm" variant="dark-secondary" onClick={downloadPoster}><Image size={12} aria-hidden="true" /> Download poster</Button><Button as={Link} to="/studio/settings" size="sm" variant="dark-secondary">Project settings</Button></div>
      </div>
    )
  }, [panel, base, project, family, matrix, selected, caseMode, serifAnatomy, text, pair, pairValue, kerning, stats, displayName, buffer])

  return (
    <div className="studio-shell studio-workspace-shell">
      <div className="workspace-gradient" aria-hidden="true" />
      <StudioHeader breadcrumb="Type Lab" hideWordmark actions={<div className="workspace-shortcuts-top"><button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Cmd/Ctrl+Z)"><Undo2 size={13} /></button><button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Cmd/Ctrl+Shift+Z)"><Redo2 size={13} /></button><button type="button" onClick={() => setHelpOpen(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)"><Keyboard size={14} /></button><Button as={Link} to="/projects" variant="light" size="sm">Projects</Button></div>} />
      <StudioLinkBar />
      <main id="main" className="workspace">
        <div className="workspace-topline">
          <div><Eyebrow>MAKE A FONT</Eyebrow>{renaming ? <input className="workspace-rename" autoFocus defaultValue={displayName} aria-label="Rename project" onBlur={(event) => { const value = event.target.value.trim(); if (value) setName(value); setRenaming(false) }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') setRenaming(false) }} /> : <h1 onDoubleClick={() => setRenaming(true)} title="Double-click to rename">{displayName}</h1>}</div>
          <div className="workspace-tabs">
            {PANELS.map(([id, label, Icon], index) => <button key={id} type="button" className={panel === id ? 'is-active' : ''} onClick={() => setPanel(id)} onKeyDown={(event) => { if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return; event.preventDefault(); const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + PANELS.length) % PANELS.length; setPanel(PANELS[next][0]); event.currentTarget.parentElement?.querySelectorAll('button')?.[next]?.focus() }} aria-keyshortcuts="ArrowLeft ArrowRight"><Icon size={12} aria-hidden="true" />{label}</button>)}
          </div>
        </div>

        <section className="workspace-canvas editor-canvas">
          <div className="editor-toolbar">
            <div className="editor-tools" role="toolbar" aria-label="Canvas tools">
              <button type="button" className={tool === 'select' ? 'is-active' : ''} aria-pressed={tool === 'select'} onClick={() => setTool('select')} aria-label="Select tool"><MousePointer2 size={14} /></button>
              <button type="button" className={tool === 'hand' ? 'is-active' : ''} aria-pressed={tool === 'hand'} onClick={() => setTool('hand')} aria-label="Hand tool"><Hand size={14} /></button>
              <span className="editor-toolbar-divider" />
              <button type="button" className={playing ? 'is-active' : ''} aria-pressed={playing} onClick={() => setPlaying((value) => !value)} aria-label={playing ? 'Pause animation' : 'Play animation'} title="Play the animation on the canvas"><Play size={14} /></button>
              <button type="button" onClick={() => addTypeLayer()} aria-label="Add text layer"><Plus size={14} /></button>
            </div>
            <div className="editor-toolbar-center"><span>CANVAS / 900 × 600</span></div>
            <div className="editor-zoom" role="group" aria-label="Canvas zoom">
              <button type="button" onClick={() => zoomBy(-0.1)} aria-label="Zoom out"><ZoomOut size={13} /></button>
              <button type="button" onClick={fit} aria-label="Fit canvas">{Math.round(zoom * 100)}%</button>
              <button type="button" onClick={() => zoomBy(0.1)} aria-label="Zoom in"><ZoomIn size={13} /></button>
            </div>
          </div>
          <div
            className="artboard-viewport"
            ref={viewportRef}
            onPointerDown={beginGesture}
            onPointerMove={moveGesture}
            onPointerUp={endGesture}
            onPointerCancel={endGesture}
            onWheel={(event) => { event.preventDefault(); zoomBy(event.deltaY > 0 ? -0.04 : 0.04) }}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }}
            onDrop={(event) => {
              event.preventDefault()
              const char = event.dataTransfer.getData('text/plain')
              if (!char) return
              const artboard = event.currentTarget.querySelector('.editor-artboard')
              const box = artboard?.getBoundingClientRect()
              if (!box) return
              const x = Math.round(((event.clientX - box.left) / box.width) * 900 - 450)
              const y = Math.round(((event.clientY - box.top) / box.height) * 600 - 300)
              addTypeLayer(char, { x, y })
            }}
          >
            {panel === 'anatomy' ? (
              <div className="editor-anatomy-view" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
                <DynamicAnatomyStage font={anatomyFont} selectedPart="Counter" onSelect={() => {}} caseMode={caseMode} showSerif={serifAnatomy || base.kind === 'serif'} />
              </div>
            ) : (
            <div className="artboard-center" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
              <div className="editor-artboard">
                {layers.slice().reverse().map((layer) => layer.visible ? (
                  <React.Fragment key={layer.id}>
                    {layer.kind === 'shader' ? <ShaderCanvas time={time} visible={layer.visible} intensity={0.92} /> : null}
                    {layer.kind === 'grid' ? <div className="editor-grid" aria-hidden="true" /> : null}
                    {layer.kind === 'type' ? (() => {
                      const animated = animatedLayer(layer)
                      const active = selectedLayerId === layer.id
                      return (
                        <div
                          key={layer.id}
                          data-layer-id={layer.id}
                          className={`editor-type-layer ${active ? 'is-selected' : ''}`}
                          style={{
                            transform: `translate(-50%, -50%) translate(${animated.x}px, ${animated.y}px) rotate(${animated.rotation}deg) scale(${animated.scale})`,
                            opacity: animated.opacity,
                            filter: animated.blur ? `blur(${animated.blur.toFixed(2)}px)` : undefined,
                            fontFamily,
                            zIndex: layers.length - layers.indexOf(layer) + 2,
                            width: layer.w ?? undefined,
                            height: layer.h ?? undefined,
                            maxWidth: layer.w ? 'none' : undefined,
                          }}
                        >
                          <div
                            className="editor-type-text"
                            contentEditable={editingLayerId === layer.id}
                            suppressContentEditableWarning
                            spellCheck={false}
                            onDoubleClick={(event) => {
                              event.stopPropagation()
                              if (layer.locked) return
                              setSelectedLayerId(layer.id)
                              editStartText.current = layer.text || ''
                              setPlaying(false)
                              setEditingLayerId(layer.id)
                            }}
                            onInput={(event) => {
                              if (editingLayerId !== layer.id) return
                              const node = event.currentTarget
                              const selection = window.getSelection()
                              const range = selection?.rangeCount ? selection.getRangeAt(0) : null
                              caretOffset.current = range && node.firstChild && range.endContainer === node.firstChild
                                ? range.endOffset
                                : (node.textContent || '').length
                              updateSelectedText(node.textContent || '')
                            }}
                            onBlur={(event) => {
                              if (editingLayerId !== layer.id) return
                              const next = (event.currentTarget.textContent || '').trim()
                              if (!next) updateSelectedText(editStartText.current || 'Type has a voice.')
                              else if (next !== layer.text) updateSelectedText(next)
                              setEditingLayerId(null)
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.blur() }
                              if (event.key === 'Escape') { event.preventDefault(); event.currentTarget.blur() }
                            }}
                          >{layer.text}</div>
                          {active && !layer.locked && editingLayerId !== layer.id ? (
                            <div className="editor-selection" aria-label={`Selected ${layer.name}`}>
                              <span className="editor-selection-label">{layer.name}</span>
                              {['nw', 'ne', 'sw', 'se'].map((corner) => <button key={corner} type="button" data-handle={corner} className={`selection-handle ${corner}`} aria-label={`Scale ${corner}`} />)}
                              {['e', 'w', 'n', 's'].map((edge) => <button key={edge} type="button" data-handle={edge} className={`selection-handle ${edge}`} aria-label={`${edge === 'e' || edge === 'w' ? 'Change width' : 'Change height'} (${edge === 'e' ? 'right' : edge === 'w' ? 'left' : edge === 'n' ? 'top' : 'bottom'} edge)`} />)}
                              <button type="button" data-handle="rotate" className="selection-rotate" aria-label="Rotate layer"><RotateCw size={11} /></button>
                            </div>
                          ) : null}
                        </div>
                      )
                    })() : null}
                  </React.Fragment>
                ) : null)}
                {snapGuide?.y != null ? <div className="snap-guide snap-guide-h" style={{ top: `${300 + snapGuide.y}px` }} aria-hidden="true" /> : null}
                {snapGuide?.x != null ? <div className="snap-guide snap-guide-v" style={{ left: `${450 + snapGuide.x}px` }} aria-hidden="true" /> : null}
              </div>
            </div>
            )}
          </div>
          <div className="editor-timeline">
            <div className="timeline-head">
              <div className="timeline-play"><button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? 'Pause timeline' : 'Play timeline'}>{playing ? <Pause size={14} /> : <Play size={14} />}</button><span>{time.toFixed(2)} / {duration.toFixed(2)}s</span></div>
              <input type="range" min={0} max={duration} step={0.01} value={time} onChange={(event) => setTime(Number(event.target.value))} aria-label="Timeline position" />
              <button type="button" className="timeline-fit" onClick={() => { setTime(0); setPlaying(false) }}>Reset time</button>
            </div>
            <div className="timeline-tracks">
              <div className="timeline-track-row"><span>Type</span><div className="timeline-track"><i /><i /><i /></div></div>
              <div className="timeline-track-row"><span>Shader</span><div className="timeline-track"><i /><i /><i /></div></div>
              <div className="timeline-playhead" style={{ left: `${(time / duration) * 100}%` }} />
            </div>
            <div className="motion-widget" aria-label="Motion">
              <div className="motion-widget-head"><span>MOTION</span><small>Pick an animation — the previews move. Every effect from the motion library.</small></div>
              <div className="motion-widget-body">
                <div className="motion-presets">
                  {Object.entries(MOTION_PRESETS).map(([id, def]) => (
                    <button key={id} type="button" className={`motion-preset ${motion.preset === id ? 'is-active' : ''}`} onClick={() => setMotion((value) => ({ ...value, preset: id }))} aria-pressed={motion.preset === id}>
                      <span className="motion-preview-stage"><MotionPreview preset={id} speed={motion.speed} drift={motion.drift} family={fontFamily} /></span>
                      <strong>{def.label}</strong>
                    </button>
                  ))}
                </div>
                <div className="motion-values">
                  <label className="motion-value-row"><span>Speed</span><select value={motion.speed} onChange={(event) => setMotion((value) => ({ ...value, speed: Number(event.target.value) }))} aria-label="Animation speed">{MOTION_SPEEDS.map((value) => <option key={value} value={value}>{value}×</option>)}</select></label>
                  <div className="motion-value-row"><span>Drift</span><MotionNumber value={motion.drift} min={0} max={1} step={0.01} ariaLabel="Drift amount" onCommit={(value) => setMotion((current) => ({ ...current, drift: value }))} /><input type="range" min={0} max={1} step={0.01} value={motion.drift} aria-label="Drift amount slider" onChange={(event) => setMotion((current) => ({ ...current, drift: Number(event.target.value) }))} /></div>
                </div>
              </div>
            </div>
          </div>
          <div className="workspace-canvas-foot"><span>Aa Bb Cc Dd Ee Ff Gg</span><span>{base.name}</span></div>
        </section>

        <div className="workspace-lower">
          <aside className="workspace-panel-list">
            <section className="editor-layers" aria-labelledby="layers-title">
              <div className="editor-layers-head"><span id="layers-title">LAYERS</span><button type="button" onClick={() => addTypeLayer()} aria-label="Add text layer"><Plus size={13} /></button></div>
              <div className="editor-layer-list">
                {layers.map((layer, index) => (
                  <div key={layer.id} className={`editor-layer ${selectedLayerId === layer.id ? 'is-active' : ''}`}>
                    <button type="button" onClick={() => updateLayer(layer.id, { visible: !layer.visible })} aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.name}`}>{layer.visible ? <Eye size={12} /> : <EyeOff size={12} />}</button>
                    <button type="button" onClick={() => updateLayer(layer.id, { locked: !layer.locked })} aria-label={`${layer.locked ? 'Unlock' : 'Lock'} ${layer.name}`}>{layer.locked ? <Lock size={11} /> : <Unlock size={11} />}</button>
                    <button type="button" className="editor-layer-name" onClick={() => setSelectedLayerId(layer.id)}><Type size={11} /> {layer.name}</button>
                    <button type="button" onClick={() => moveLayer(layer.id, -1)} aria-label={`Move ${layer.name} up`}><ChevronUp size={11} /></button>
                    <button type="button" onClick={() => moveLayer(layer.id, 1)} aria-label={`Move ${layer.name} down`}><ChevronDown size={11} /></button>
                    {layer.kind === 'type' ? <button type="button" onClick={() => removeLayer(layer.id)} aria-label={`Delete ${layer.name}`}><Trash2 size={11} /></button> : null}
                  </div>
                ))}
              </div>
            </section>
            <Collapsible title={PANELS.find(([id]) => id === panel)?.[1] || 'Tools'}>
              {panelContent}
            </Collapsible>
          </aside>
          <aside className="workspace-inspector">
            <div className="workspace-inspector-head"><p className="eyebrow">TYPE CONTROLS</p></div>
            <div className="workspace-param-grid">
              {['weight', 'width', 'contrast', 'tracking'].map((id) => { const param = REMIX_PARAMETERS.find((entry) => entry.id === id); const simple = { weight: 'Thickness', width: 'Width', contrast: 'Thick / thin', tracking: 'Letter space' }[id]; return <ParamRow key={id} param={{ ...param, label: simple }} value={project.params[id] ?? param.value} onChange={updateParam} /> })}
            </div>
            {/* Dec 9: the font controls live here now — right is for
                controlling and editing, left is only for picking things
                to put on the canvas. */}
            {REMIX_GROUPS.map((group) => group === 'Detail' ? (
              <Collapsible key="Detail" title="Detail" open={false}>
                <div className="workspace-param-grid">
                  {REMIX_PARAMETERS.filter((param) => param.group === 'Detail' && param.id !== 'curve' && param.id !== 'seed').map((param) => <ParamRow key={param.id} param={param} value={project.params[param.id] ?? param.value} onChange={updateParam} />)}
                </div>
                <Collapsible title="Chasing an ugly font" open={false}>
                  <p className="workspace-note">Only reach for these when a font is fighting you — the seed picks the jitter pattern, curve tension bends the curves.</p>
                  <div className="workspace-param-grid">
                    {REMIX_PARAMETERS.filter((param) => param.id === 'curve' || param.id === 'seed').map((param) => <ParamRow key={param.id} param={param} value={project.params[param.id] ?? param.value} onChange={updateParam} />)}
                  </div>
                </Collapsible>
              </Collapsible>
            ) : group === 'Spacing' ? (
              <Collapsible key="Spacing" title="Spacing" open={false}>
                <p className="workspace-note">Tight makes the letters close. Loose gives them room.</p>
                <div className="spacing-presets"><button type="button" onClick={() => { updateParam('tracking', -0.01); updateParam('wordSpace', -0.02) }}>Tight</button><button type="button" onClick={() => { updateParam('tracking', 0); updateParam('wordSpace', 0) }}>Normal</button><button type="button" onClick={() => { updateParam('tracking', 0.02); updateParam('wordSpace', 0.03) }}>Loose</button></div>
                <div className="workspace-param-grid">
                  {REMIX_PARAMETERS.filter((param) => param.group === 'Spacing').map((param) => <ParamRow key={param.id} param={param} value={project.params[param.id]} onChange={updateParam} />)}
                </div>
                <Collapsible title="Pair spacing" open={false}>
                  <p className="workspace-note">Make one pair of letters closer or farther apart.</p>
                  <div className="spacing-pair-chips" aria-label="Common letter pairs">{['AV', 'To', 'Wa', 'Yo', 'r.'].map((item) => <button key={item} type="button" className={pairKey === item ? 'is-active' : ''} onClick={() => setPair(item)}>{item}</button>)}</div>
                  <div className="workspace-pair">
                    <label><span>PAIR</span><input value={pair} maxLength={2} onChange={(event) => setPair(event.target.value.toUpperCase())} /></label>
                    <label><span>VALUE</span><input type="number" value={pairValue} onChange={(event) => setPairValue(Number(event.target.value))} /></label>
                    <Button size="sm" variant="light" onClick={applyKerning}>Set pair</Button>
                  </div>
                  <div className="workspace-pair-list">{Object.entries(kerning).map(([key, value]) => <span key={key}>{key} <b>{value}</b></span>)}</div>
                  <p className="workspace-note">Letter space {project.params?.tracking || 0} · word space {project.params?.wordSpace || 0}</p>
                </Collapsible>
              </Collapsible>
            ) : group === 'FX' ? (
              <Collapsible key="FX" title="Effects" open={false}>
                <ParamRow param={FX_TARGET} value={project.params.fxTarget} onChange={updateParam} />
                {FX_FIELDS.map((param) => <ParamRow key={param.id} param={param} value={project.params[param.id] ?? param.value} onChange={updateParam} />)}
              </Collapsible>
            ) : (
              <Collapsible key={group} title={group} open={group === 'Base'}>
                <div className="workspace-param-grid">
                  {REMIX_PARAMETERS.filter((param) => param.group === group).map((param) => param.type === 'select'
                    ? <ParamRow key={param.id} param={param} value={project.params[param.id]} onChange={updateParam} />
                    : <ParamRow key={param.id} param={param} value={project.params[param.id] ?? param.value} onChange={updateParam} />)}
                </div>
              </Collapsible>
            ))}
            {panel === 'glyphs' ? (
              <Collapsible title={`GLYPH FX / ${selected}`} open>
                <ParamRow param={FX_TARGET} value={selectedEffects.target ?? project.params.fxTarget} onChange={(id, value) => setGlyphEffects(selected, { [id]: value })} />
                {FX_FIELDS.map((param) => <ParamRow key={param.id} param={param} value={selectedEffects[param.id] ?? project.params[param.id]} onChange={(id, value) => setGlyphEffects(selected, { [id]: value })} />)}
                <Button size="sm" variant="dark-secondary" onClick={() => resetGlyphEdit(selected)}><RotateCcw size={12} aria-hidden="true" /> Reset {selected}</Button>
              </Collapsible>
            ) : null}
            {selectedLayer?.kind === 'type' ? (
              <Collapsible title="SELECTED LAYER">
                {/* Job 5 (Pryzm rows): same label | value | slider row as ParamRow.
                    Width/Height sliders stay live when the box is Auto —
                    dragging one sets a real value; the number field still
                    shows Auto until then. */}
                <div className="transform-rows">
                  {[['x', 'X', -450, 450, 1], ['y', 'Y', -300, 300, 1], ['scale', 'Scale', 0.2, 4, 0.01], ['rotation', 'Rotate', -180, 180, 1], ['opacity', 'Opacity', 0, 1, 0.01]].map(([key, label, min, max, step]) => (
                    <div className="param-row" key={key}>
                      <span className="param-label">{label}</span>
                      <span className="param-value"><input type="number" className="param-number" min={min} max={max} step={step} value={Number(selectedLayer[key] ?? 0).toFixed(key === 'opacity' || key === 'scale' ? 2 : 0)} onChange={(event) => updateLayer(selectedLayer.id, { [key]: Number(event.target.value) })} /></span>
                      <input type="range" className="param-slider" min={min} max={max} step={step} value={Number(selectedLayer[key] ?? 0)} onChange={(event) => updateLayer(selectedLayer.id, { [key]: Number(event.target.value) })} aria-label={`${label} slider`} />
                    </div>
                  ))}
                  {[['w', 'Width', 80, 900, 1], ['h', 'Height', 40, 600, 1]].map(([key, label, min, max, step]) => (
                    <div className="param-row" key={key}>
                      <span className="param-label">{label}</span>
                      <span className="param-value"><input type="number" className="param-number" min={min} max={max} step={step} placeholder="Auto" value={selectedLayer[key] ?? ''} onChange={(event) => updateLayer(selectedLayer.id, { [key]: event.target.value === '' ? null : clamp(Number(event.target.value) || 0, min, max) })} /></span>
                      <input type="range" className="param-slider" min={min} max={max} step={step} value={selectedLayer[key] ?? min} onChange={(event) => updateLayer(selectedLayer.id, { [key]: clamp(Number(event.target.value), min, max) })} aria-label={`${label} slider`} />
                    </div>
                  ))}
                </div>
                <p className="workspace-note">Select the type on the canvas. Drag to move. Use a corner to scale, an edge to change the width or height. Use the top dot to rotate.</p>
              </Collapsible>
            ) : null}
            <button type="button" className="workspace-download" onClick={downloadFont}><Download size={13} aria-hidden="true" /> Download test font</button>
            <p className="workspace-note">These controls change your font everywhere.</p>
            <p className="workspace-note">Test font only. Do not sell it.</p>
          </aside>
        </div>
      </main>
      <nav className="workspace-dock" aria-label="Type Lab panels">
        {PANELS.map(([id, label, Icon]) => (
          <button key={id} type="button" className={panel === id ? 'is-active' : ''} aria-current={panel === id ? 'page' : undefined} onClick={() => { setPanel(id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="workspace-live" role="status" aria-live="polite">{shortcutMessage}</div>
      {helpOpen ? (
        <div className="shortcut-overlay" role="dialog" aria-modal="true" aria-labelledby="shortcut-title">
          <div className="shortcut-dialog">
            <div className="shortcut-head"><div><p className="eyebrow">WORKSPACE</p><h2 id="shortcut-title">Keyboard shortcuts</h2></div><button type="button" aria-label="Close shortcuts" onClick={() => setHelpOpen(false)}><X size={16} /></button></div>
            <dl>
              <div><dt>Cmd / Ctrl + Z</dt><dd>Undo</dd></div>
              <div><dt>Cmd / Ctrl + Shift + Z</dt><dd>Redo</dd></div>
              <div><dt>Cmd / Ctrl + Y</dt><dd>Redo</dd></div>
              <div><dt>Cmd / Ctrl + S</dt><dd>Save version</dd></div>
              <div><dt>Cmd / Ctrl + E</dt><dd>Open Export</dd></div>
              <div><dt>Cmd / Ctrl + 1–4</dt><dd>Switch workspace panels</dd></div>
              <div><dt>Alt + ← / →</dt><dd>Previous / next panel</dd></div>
              <div><dt>← / → on a toggle</dt><dd>Switch a toggle or segmented choice</dd></div>
              <div><dt>↑ / ↓ on a parameter</dt><dd>Adjust the focused value; Shift changes faster</dd></div>
              <div><dt>[ / ]</dt><dd>Decrease / increase tracking</dd></div>
              <div><dt>?</dt><dd>Show this sheet</dd></div>
              <div><dt>Esc</dt><dd>Close this sheet</dd></div>
            </dl>
          </div>
        </div>
      ) : null}
    </div>
  )
}
