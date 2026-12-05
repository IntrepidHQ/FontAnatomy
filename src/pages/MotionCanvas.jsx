import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Binary, Focus, Gauge, Grid2X2, MoveRight, Pause, Play, Plus, RotateCcw, ScanEye, ScanLine, Sparkles, Spline, Target, Timer, Type, Wand2 } from 'lucide-react'
import { Button, Eyebrow, Segmented } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import TextPressure from '../components/motion/TextPressure.jsx'
import VariableProximity from '../components/motion/VariableProximity.jsx'
import WarpText from '../components/motion/WarpLens.jsx'
import PixelText from '../components/motion/PixelText.jsx'
import { CountUp, ScrollVelocity, TrueFocus, DecryptedText, CurvedLoop, TechText } from '../components/motion/ReactBits.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

const THEMES = [
  { id: 'paper', label: 'Paper', bg: '#f2f0e8', ink: '#101010', line: 'rgba(16,16,16,0.12)', accent: '#9d6349' },
  { id: 'ink', label: 'Ink', bg: '#141412', ink: '#f2f0e8', line: 'rgba(242,240,232,0.14)', accent: '#c99478' },
  { id: 'sage', label: 'Sage', bg: '#dde2d8', ink: '#1a1f18', line: 'rgba(26,31,24,0.13)', accent: '#68755e' },
  { id: 'clay', label: 'Clay', bg: '#e8d8ce', ink: '#1f1916', line: 'rgba(31,25,22,0.13)', accent: '#8f5f48' },
]

const EFFECTS = [
  {
    id: 'pressure', name: 'Pressure', role: 'Width and weight under the hand', icon: Gauge,
    defaults: { idle: 'wave', radius: 0.55, smoothing: 0.35, width: true, weight: true, italic: true },
    controls: [
      { id: 'idle', label: 'Idle', type: 'select', options: [['wave', 'Wave'], ['pulse', 'Pulse'], ['none', 'Still']] },
      { id: 'radius', label: 'Reach', type: 'range', min: 0.2, max: 1, step: 0.05, decimals: 2 },
      { id: 'smoothing', label: 'Smoothing', type: 'range', min: 0, max: 1, step: 0.05, decimals: 2 },
      { id: 'width', label: 'Width axis', type: 'toggle' },
      { id: 'weight', label: 'Weight axis', type: 'toggle' },
      { id: 'italic', label: 'Slant pressure', type: 'toggle' },
    ],
  },
  {
    id: 'proximity', name: 'Proximity', role: 'Optical size under the pointer', icon: Target,
    defaults: { radius: 150, smoothing: 0.25, scale: 1.04, lift: 0.03, idleWave: true },
    controls: [
      { id: 'radius', label: 'Reach', type: 'range', min: 40, max: 320, step: 5 },
      { id: 'smoothing', label: 'Smoothing', type: 'range', min: 0, max: 1, step: 0.05, decimals: 2 },
      { id: 'scale', label: 'Scale', type: 'range', min: 1, max: 1.5, step: 0.01, decimals: 2 },
      { id: 'lift', label: 'Lift', type: 'range', min: 0, max: 0.2, step: 0.01, decimals: 2 },
      { id: 'idleWave', label: 'Idle wave', type: 'toggle' },
    ],
  },
  {
    id: 'velocity', name: 'Velocity', role: 'Wide display marquee', icon: MoveRight,
    defaults: { velocity: 80, skew: 12, outline: true },
    controls: [
      { id: 'velocity', label: 'Speed', type: 'range', min: 10, max: 200, step: 5 },
      { id: 'skew', label: 'Skew', type: 'range', min: 0, max: 30, step: 1, unit: '°' },
      { id: 'outline', label: 'Alternate outline', type: 'toggle' },
    ],
  },
  {
    id: 'focus', name: 'Focus', role: 'Editorial word cadence', icon: Focus,
    defaults: { focusStyle: 'brackets', blurAmount: 3, focusScale: 1.04 },
    controls: [
      { id: 'focusStyle', label: 'Frame', type: 'select', options: [['brackets', 'Brackets'], ['box', 'Box'], ['underline', 'Underline'], ['highlight', 'Highlight']] },
      { id: 'blurAmount', label: 'Blur', type: 'range', min: 0, max: 12, step: 1, unit: 'px' },
      { id: 'focusScale', label: 'Focus scale', type: 'range', min: 1, max: 1.3, step: 0.01, decimals: 2 },
    ],
  },
  {
    id: 'decrypt', name: 'Decrypt', role: 'Technical reveal texture', icon: Binary,
    defaults: { effect: 'scramble', speed: 45, sequential: true },
    controls: [
      { id: 'effect', label: 'Effect', type: 'select', options: [['scramble', 'Scramble'], ['flip', 'Flip'], ['fade', 'Fade']] },
      { id: 'speed', label: 'Step speed', type: 'range', min: 20, max: 100, step: 5, unit: 'ms' },
      { id: 'sequential', label: 'Sequential reveal', type: 'toggle' },
    ],
  },
  {
    id: 'curve', name: 'Curve', role: 'Type on a path', icon: Spline,
    defaults: { shape: 'arc', curveAmount: 160, speed: 0.7, outline: false },
    controls: [
      { id: 'shape', label: 'Path', type: 'select', options: [['arc', 'Arc'], ['wave', 'Wave'], ['circle', 'Circle'], ['line', 'Line']] },
      { id: 'curveAmount', label: 'Curve', type: 'range', min: 0, max: 300, step: 5 },
      { id: 'speed', label: 'Speed', type: 'range', min: 0.1, max: 2, step: 0.05, decimals: 2 },
      { id: 'outline', label: 'Outline', type: 'toggle' },
    ],
  },
  {
    id: 'warp', name: 'Warp', role: 'True lens refraction', icon: ScanEye,
    defaults: { lens: 'bulge', pointerStrength: 0.45, chromatic: 0.22, idleDrift: 0.2 },
    controls: [
      { id: 'lens', label: 'Lens', type: 'select', options: [['bulge', 'Bulge'], ['pinch', 'Pinch'], ['swirl', 'Swirl']] },
      { id: 'pointerStrength', label: 'Pressure', type: 'range', min: 0.1, max: 1, step: 0.05, decimals: 2 },
      { id: 'chromatic', label: 'Chromatic', type: 'range', min: 0, max: 0.6, step: 0.02, decimals: 2 },
      { id: 'idleDrift', label: 'Idle drift', type: 'range', min: 0, max: 0.6, step: 0.02, decimals: 2 },
    ],
  },
  {
    id: 'tech', name: 'Tech', role: 'Outline, metrics, specks', icon: ScanLine,
    defaults: { reveal: 'letter', specks: 12, guides: true, labels: true },
    controls: [
      { id: 'reveal', label: 'Reveal', type: 'select', options: [['letter', 'Letter'], ['area', 'Area'], ['off', 'Off']] },
      { id: 'specks', label: 'Specks', type: 'range', min: 0, max: 30, step: 1 },
      { id: 'guides', label: 'Metrics guides', type: 'toggle' },
      { id: 'labels', label: 'Measurements', type: 'toggle' },
    ],
  },
  {
    id: 'pixel', name: 'Pixelate', role: 'Any outline, sampled as blocks', icon: Grid2X2,
    defaults: { pixelSize: 8, speed: 1, animate: true },
    controls: [
      { id: 'pixelSize', label: 'Pixel size', type: 'range', min: 3, max: 24, step: 1, unit: 'px' },
      { id: 'speed', label: 'Breath speed', type: 'range', min: 0.2, max: 2, step: 0.05, decimals: 2 },
      { id: 'animate', label: 'Pixel breathing', type: 'toggle' },
    ],
  },
  {
    id: 'count', name: 'Count', role: 'Numeric countdown loop', icon: Timer,
    defaults: { direction: 'down', loop: true, duration: 2.4 },
    controls: [
      { id: 'direction', label: 'Direction', type: 'select', options: [['down', 'Count down'], ['up', 'Count up']] },
      { id: 'loop', label: 'Loop', type: 'toggle' },
      { id: 'duration', label: 'Duration', type: 'range', min: 1, max: 6, step: 0.2, decimals: 1, unit: 's' },
    ],
  },
]

const DEFAULTS = Object.fromEntries(EFFECTS.map((effect) => [effect.id, { ...effect.defaults }]))

const STATIC_FONTS = [
  { id: 'vellum', label: 'Vellum · Instrument', family: 'Craydl Vellum' },
  { id: 'vantage', label: 'Vantage · Anybody', family: 'Craydl Vantage' },
  { id: 'siren', label: 'Siren · Funnel', family: 'Craydl Siren' },
  { id: 'corso', label: 'Corso · Syne', family: 'Craydl Corso' },
  { id: 'relay', label: 'Relay · Inter', family: 'Craydl Relay' },
  { id: 'miel', label: 'Miel · Nunito', family: 'Craydl Miel' },
  { id: 'aperture', label: 'Aperture · original proof', family: 'Craydl Aperture' },
]

const VARIABLE_FONTS = [
  { id: 'kessel-vf', label: 'Kessel VF · wght/wdth', family: 'Craydl Kessel Variable', variable: true },
  { id: 'quarto-vf', label: 'Quarto VF · wght/opsz', family: 'Craydl Quarto Variable', variable: true },
  { id: 'vantage-vf', label: 'Vantage VF · wght/wdth', family: 'Craydl Vantage Variable', variable: true },
]

function Control({ control, value, onChange, disabled = false, note = null }) {
  const id = `canvas-${control.id}-${control.label.replace(/\s+/g, '-').toLowerCase()}`
  if (control.type === 'select') {
    return (
      <label className="canvas-select">
        <span>{control.label}</span>
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {control.options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
        </select>
      </label>
    )
  }
  if (control.type === 'toggle') {
    return (
      <button type="button" className={`canvas-toggle ${value ? 'is-on' : ''}`} aria-pressed={Boolean(value)} onClick={() => onChange(!value)}>
        <span aria-hidden="true" />
        {control.label}
        <em>{value ? 'ON' : 'OFF'}</em>
      </button>
    )
  }
  return (
    <label className={`canvas-control${disabled ? ' is-disabled' : ''}`} htmlFor={id}>
      <span className="canvas-control-head">
        <span>{control.label}</span>
        <output>{Number(value).toFixed(control.decimals ?? 0)}{control.unit || ''}</output>
      </span>
      <input id={id} type="range" min={control.min} max={control.max} step={control.step} value={value} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))} />
      {note ? <span className="canvas-control-note">{note}</span> : null}
    </label>
  )
}

export default function MotionCanvas() {
  const { project } = useTypeProject()
  const { family: projectFamily, status: projectStatus } = useProjectFont(project)
  const [text, setText] = useState('Make it move.')
  const [hasType, setHasType] = useState(false)
  const [effect, setEffect] = useState('pressure')
  const [settings, setSettings] = useState(DEFAULTS)
  const [fontId, setFontId] = useState('kessel-vf')
  const [fontSize, setFontSize] = useState(86)
  const [align, setAlign] = useState('center')
  const [themeId, setThemeId] = useState('paper')
  const [playing, setPlaying] = useState(false)
  const [playKey, setPlayKey] = useState(0)
  const [message, setMessage] = useState('')
  const textareaRef = useRef(null)
  const stageRef = useRef(null)

  const fonts = useMemo(() => [
    ...(projectFamily ? [{ id: 'project', label: `Current · ${project.name}`, family: projectFamily, variable: false, current: true }] : []),
    ...VARIABLE_FONTS,
    ...STATIC_FONTS,
  ], [projectFamily, project.name])
  const activeFont = fonts.find((font) => font.id === fontId) || fonts[0]
  const activeEffect = EFFECTS.find((entry) => entry.id === effect) || EFFECTS[0]
  const EffectIcon = activeEffect.icon
  const theme = THEMES.find((entry) => entry.id === themeId) || THEMES[0]
  const values = settings[effect] || DEFAULTS[effect]

  useEffect(() => {
    document.title = 'Motion Canvas — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  useEffect(() => {
    if (!fonts.some((font) => font.id === fontId)) setFontId(fonts[0].id)
  }, [fonts, fontId])

  const setValue = (id, value) => {
    setSettings((current) => ({ ...current, [effect]: { ...current[effect], [id]: value } }))
  }

  const addType = () => {
    setHasType(true)
    setPlaying(false)
    window.requestAnimationFrame(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      textareaRef.current?.focus()
      textareaRef.current?.select()
    })
  }

  const chooseEffect = (id) => {
    setEffect(id)
    setMessage(`Applied ${EFFECTS.find((entry) => entry.id === id)?.name}.`)
    if (id === 'pressure') setFontId('kessel-vf')
    if (id === 'proximity') setFontId('quarto-vf')
    // Curve renders at most 120px — bring an oversized Size down so the
    // slider and the stage agree.
    if (id === 'curve') setFontSize((current) => Math.min(current, 120))
    if (playing) setPlayKey((key) => key + 1)
  }

  const start = () => {
    if (!hasType || !text.trim()) {
      setHasType(true)
      if (!text.trim()) setText('Make it move.')
    }
    setPlaying(true)
    setPlayKey((key) => key + 1)
  }

  const pause = () => setPlaying(false)
  const restart = () => { setPlaying(true); setPlayKey((key) => key + 1) }

  const singleLine = text.replace(/\r?\n/g, ' ').trim() || 'Make it move.'
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
  const numeric = Math.max(1, Math.round(Number.parseFloat(text.replace(/[^\d.]/g, '')) || 100))
  const countHasCaption = /[^\d.\s]/.test(text)
  const effectHint = effect === 'pressure' ? 'Width and weight follow the pointer · variable axes auto-selected.' : effect === 'proximity' ? 'Optical size follows the pointer · Quarto VF auto-selected.' : effect === 'tech' ? 'Hover the type, or let Play scan it.' : effect === 'warp' ? 'Move across the type; click for a shockwave.' : effect === 'pixel' ? 'Samples the real outline into a block grid. Pixel size controls the cut.' : effect === 'count' ? 'Numeric preview: the typed value becomes the countdown target.' : playing && effect === 'curve' ? 'Preview running — drag the canvas to scrub the loop.' : 'Press Play to preview the motion.'

  const renderEffect = () => {
    const common = { key: `${effect}-${playKey}`, fontFamily: activeFont?.family || 'Craydl Kessel', color: theme.ink }
    switch (effect) {
      case 'pressure':
        return <TextPressure text={singleLine} fontFamily={common.fontFamily} width={values.width} weight={values.weight} italic={values.italic} idle={values.idle} radius={values.radius} smoothing={values.smoothing} textColor={theme.ink} pressureColor={theme.accent} minFontSize={fontSize} clickRipple />
      case 'proximity':
        return (
          <VariableProximity
            key={common.key}
            label={singleLine}
            containerRef={stageRef}
            fromFontVariationSettings="'wght' 300, 'opsz' 8"
            toFontVariationSettings="'wght' 900, 'opsz' 72"
            radius={values.radius}
            falloff="gaussian"
            smoothing={values.smoothing}
            scale={values.scale}
            lift={values.lift}
            idleWave={values.idleWave}
            fontSize={fontSize}
            style={{ fontFamily: common.fontFamily, color: theme.ink, lineHeight: 0.92, letterSpacing: '-0.04em', textAlign: align }}
          />
        )
      case 'velocity':
        return (
          <div key={common.key} className="canvas-fill">
            <ScrollVelocity texts={lines.length ? lines : [singleLine]} velocity={values.velocity} fontSize={fontSize} skewWithVelocity={values.skew} draggable separator=" ✦ " outlineAlternate={values.outline} color={theme.ink} style={{ fontFamily: common.fontFamily }} />
          </div>
        )
      case 'focus':
        return (
          <div key={common.key} className="canvas-focus" style={{ fontFamily: common.fontFamily, color: theme.ink, fontSize }}>
            <TrueFocus sentence={singleLine} focusStyle={values.focusStyle} blurAmount={values.blurAmount} focusScale={values.focusScale} borderColor={theme.ink} manualMode={false} />
          </div>
        )
      case 'decrypt':
        return (
          <div key={common.key} className="canvas-decrypt" style={{ fontFamily: common.fontFamily, color: theme.ink, fontSize }}>
            <DecryptedText text={singleLine} animateOn="view" effect={values.effect} speed={values.speed} sequential={values.sequential} scrambleColor={theme.accent} />
          </div>
        )
      case 'curve':
        return (
          <div key={common.key} className="canvas-curve" style={{ fontFamily: common.fontFamily, color: theme.ink }}>
            <CurvedLoop marqueeText={singleLine} shape={values.shape} curveAmount={values.curveAmount} speed={values.speed} fontSize={Math.min(fontSize, 120)} color={theme.ink} outline={values.outline} interactive separator=" ✦ " fitHeight />
          </div>
        )
      case 'warp':
        return (
          <div key={common.key} className="canvas-fill">
            <WarpText text={singleLine} fontFamily={common.fontFamily} fontWeight={400} fontSize={`${fontSize}px`} letterSpacing="-0.05em" color={theme.ink} lens={values.lens} pointerStrength={values.pointerStrength} chromatic={values.chromatic} idleDrift={values.idleDrift} clickRipple style={{ height: '100%' }} />
          </div>
        )
      case 'tech':
        return (
          <TechText key={common.key} text={singleLine} fontFamily={common.fontFamily} fontWeight={600} fontSize={fontSize} color={theme.ink} accentColor={theme.accent} specks={values.specks} guides={values.guides} labels={values.labels} reveal={values.reveal} autoPlay />
        )
      case 'pixel':
        return (
          <div key={common.key} className="canvas-fill">
            <PixelText text={singleLine} fontFamily={common.fontFamily} fontWeight={500} fontSize={fontSize} color={theme.ink} pixelSize={values.pixelSize} speed={values.speed} animate={values.animate} style={{ width: '100%', height: '100%' }} />
          </div>
        )
      case 'count':
        return (
          <div key={common.key} className="canvas-count" style={{ fontFamily: common.fontFamily, color: theme.ink }}>
            <CountUp from={0} to={numeric} direction={values.direction} loop={values.loop} duration={values.duration} trigger="load" />
            {countHasCaption ? <span className="canvas-count-caption">{text}</span> : null}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="studio-shell canvas-shell">
      <StudioHeader
        breadcrumb="Motion Canvas"
        statuses={[playing ? 'ready' : 'draft']}
        actions={<Button as={Link} to="/studio/custom" variant="light" size="sm">Project Library</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="canvas-page">
        <div className="canvas-head">
          <div>
            <Eyebrow>CANVAS — WRITE IT, THEN MOVE IT</Eyebrow>
            <h1>Write it. Move it.</h1>
            <p>
              A playable type canvas. Add your copy, choose a motion, tune it, then press Play.
              The canvas is the preview; the effect is applied to the text you actually wrote.
            </p>
          </div>
          <div className="canvas-head-meta">
            <span>PROJECT · {project.name}</span>
            <span>MOTION · {activeEffect.name}</span>
            <span>{playing ? 'PREVIEW RUNNING' : 'PREVIEW PAUSED'}</span>
          </div>
        </div>

        <div className="canvas-layout">
          <section className="canvas-main" aria-labelledby="canvas-stage-title">
            <div className="canvas-stage-card">
              <div className="canvas-stage-bar">
                <div className="canvas-stage-label">
                  <span>CANVAS</span>
                  <strong id="canvas-stage-title">{hasType ? `“${singleLine.slice(0, 38)}${singleLine.length > 38 ? '…' : ''}”` : 'EMPTY'}</strong>
                </div>
                <div className="canvas-stage-actions">
                  <Button variant="dark-secondary" size="sm" onClick={addType}><Type size={14} aria-hidden="true" /> {hasType ? 'Edit text' : 'Add type'}</Button>
                  {hasType ? <Button variant="dark-secondary" size="sm" onClick={restart} aria-label="Restart motion"><RotateCcw size={14} aria-hidden="true" /></Button> : null}
                  <Button variant={playing ? 'light' : 'primary'} size="sm" onClick={playing ? pause : start} disabled={!hasType && !text.trim()} className="canvas-play-button">
                    {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                    {playing ? 'Pause' : 'Play'}
                  </Button>
                </div>
              </div>

              <div
                ref={stageRef}
                className={`canvas-stage ${playing ? 'is-playing' : ''}`}
                style={{ '--canvas-bg': theme.bg, '--canvas-ink': theme.ink, '--canvas-line': theme.line, '--canvas-accent': theme.accent }}
              >
                <div className="canvas-grid" aria-hidden="true" />
                {!hasType ? (
                  <div className="canvas-empty">
                    <span className="canvas-empty-icon"><Type size={26} aria-hidden="true" /></span>
                    <p className="canvas-empty-kicker">START A COMPOSITION</p>
                    <h2>Bring up the type.</h2>
                    <p>Click the button, write a line in the inspector, and the canvas will hold it.</p>
                    <Button onClick={addType}><Plus size={15} aria-hidden="true" /> Add type</Button>
                  </div>
                ) : !playing ? (
                  <div className="canvas-static-wrap">
                    <div className="canvas-static" style={{ fontFamily: activeFont?.family, fontSize, textAlign: align, color: theme.ink }}>{text || 'Start typing in the inspector.'}</div>
                    <p className="canvas-paused-note"><Wand2 size={13} aria-hidden="true" /> {activeEffect.name} is loaded. Press Play to preview.</p>
                  </div>
                ) : (
                  <div className="canvas-effect-layer" key={playKey}>{renderEffect()}</div>
                )}
                {playing && effect === 'warp' ? <span className="canvas-corner-note">MOVE / CLICK</span> : null}
              </div>

              <div className="canvas-stage-foot">
                <span>{effectHint}</span>
                <span>{align.toUpperCase()} · {fontSize} PX · {theme.label.toUpperCase()}</span>
              </div>
            </div>

            <section className="canvas-effects-section" aria-labelledby="canvas-effects-title">
              <div className="canvas-section-head">
                <div><p className="eyebrow" id="canvas-effects-title">MOTION LIBRARY</p><h2>Apply a motion.</h2></div>
                <p>Select an effect, then press Play. Every effect is applied to the text above.</p>
              </div>
              <div className="canvas-effect-list" role="group" aria-label="Motion effects">
                {EFFECTS.map((entry, index) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={`canvas-effect-card ${entry.id === effect ? 'is-active' : ''}`}
                    aria-pressed={entry.id === effect}
                    onClick={() => chooseEffect(entry.id)}
                  >
                    <span className="canvas-effect-top"><span>{String(index + 1).padStart(2, '0')}</span><entry.icon size={14} aria-hidden="true" /></span>
                    <strong>{entry.name}</strong>
                    <small>{entry.role}</small>
                  </button>
                ))}
              </div>
            </section>
          </section>

          <aside className="canvas-inspector" aria-label="Canvas controls">
            <section className="canvas-panel">
              <div className="canvas-panel-head"><p className="eyebrow">PREVIEW TEXT</p><span>{text.trim().length} CHARS</span></div>
              <label className="canvas-text-field">
                <span className="sr-only">Preview text</span>
                <textarea
                  ref={textareaRef}
                  rows={4}
                  value={text}
                  onChange={(event) => { setText(event.target.value); if (event.target.value.trim()) setHasType(true) }}
                  placeholder="Type something…"
                />
              </label>
              <div className="canvas-quick-actions">
                <button type="button" className="text-link" onClick={addType}>Focus text <ArrowRight size={12} aria-hidden="true" /></button>
                <button type="button" className="text-link" onClick={() => { setText('Motion is a material.'); setHasType(true) }}>Use sample</button>
              </div>
            </section>

            <section className="canvas-panel">
              <div className="canvas-panel-head"><p className="eyebrow">TYPE</p><span>{activeFont?.variable ? 'VARIABLE' : 'STATIC'}</span></div>
              <label className="canvas-select">
                <span>Font</span>
                <select value={fontId} onChange={(event) => { setFontId(event.target.value); if (playing) setPlayKey((key) => key + 1) }}>
                  {fonts.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
                </select>
              </label>
              {(effect === 'pressure' || effect === 'proximity') && activeFont && !activeFont.variable ? <p className="canvas-font-note">Static font — weight and width axes need a variable font. Pick a Kessel, Quarto or Vantage VF for the full effect.</p> : null}
              <label className="canvas-control">
                <span className="canvas-control-head"><span>Size{effect === 'pressure' ? ' (minimum)' : ''}</span><output>{fontSize}px</output></span>
                <input type="range" min={32} max={effect === 'curve' ? 120 : 180} step={1} value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))} />
              </label>
              {effect === 'curve' ? <p className="canvas-font-note">Curve caps the size at 120px.</p> : null}
              {effect === 'pressure' ? <p className="canvas-font-note">Pressure fills the stage — Size is the minimum, not the size.</p> : null}
              <div className="canvas-align">
                <span>Align</span>
                <Segmented label="Text alignment" size="sm" value={align} onChange={setAlign} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }]} />
              </div>
              {effect === 'proximity' ? null : <p className="canvas-font-note">Alignment applies to Proximity and the paused preview — this effect centers its own layout.</p>}
              <div className="canvas-align">
                <span>Stage</span>
                <Segmented label="Stage theme" size="sm" value={themeId} onChange={setThemeId} options={THEMES.map((entry) => ({ value: entry.id, label: entry.label }))} />
              </div>
              {projectFamily ? <p className="canvas-font-note">Current project is available as a font. It includes your per-character edits.</p> : null}
            </section>

            <section className="canvas-panel">
              <div className="canvas-panel-head"><p className="eyebrow"><EffectIcon size={12} aria-hidden="true" /> MOTION · {activeEffect.name.toUpperCase()}</p><span>{activeEffect.controls.length} CONTROLS</span></div>
              {activeEffect.controls.map((control) => {
                const curveDead = effect === 'curve' && control.id === 'curveAmount' && (values.shape === 'circle' || values.shape === 'line')
                return <Control key={control.id} control={control} value={values[control.id]} onChange={(value) => setValue(control.id, value)} disabled={curveDead} note={curveDead ? 'Curve applies to Wave and Arc — Circle and Line ignore it.' : null} />
              })}
              <p className="canvas-font-note">{effectHint}</p>
              <div className="canvas-play-row">
                <Button onClick={playing ? pause : start} disabled={!hasType && !text.trim()} className="canvas-play-button">
                  {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />} {playing ? 'Pause preview' : 'Play preview'}
                </Button>
                <button type="button" className="canvas-reset" onClick={() => { setSettings(DEFAULTS); setMessage('Motion settings reset.') }}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
              </div>
              {message ? <p className="canvas-message" role="status">{message}</p> : null}
            </section>

            <div className="canvas-inspector-foot">
              <Sparkles size={14} aria-hidden="true" />
              <p>Play switches the canvas from static type into the selected motion. The effect settings stay attached to the composition.</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
