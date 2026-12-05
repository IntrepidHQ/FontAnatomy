import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Download, GitMerge, Image, Shuffle, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { FontQa } from '../components/FontQa.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { DEFAULT_REMIX_PARAMS, cleanName } from '../project/params.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { TYPE_REFERENCES } from '../data/references.js'

const PERSONALITIES = [
  { id: 'Classical', note: 'Baskerville / authority', family: "'Libre Baskerville'", x: 0.92 },
  { id: 'Minimal', note: 'Inter / quiet and exact', family: "'Inter'", x: 0.18 },
  { id: 'Playful', note: 'Anybody / warm and irregular', family: "'Anybody'", x: 0.30 },
]

const SUGGESTIONS = {
  Classical: { a: 'bodoni-moda', b: 'instrument-serif', label: 'Bodoni × Instrument' },
  Elegant: { a: 'instrument-serif', b: 'funnel-display', label: 'Instrument × Funnel' },
  Minimal: { a: 'inter', b: 'funnel-display', label: 'Inter × Funnel' },
  Technical: { a: 'inter', b: 'anybody', label: 'Inter × Anybody' },
  Playful: { a: 'nunito-sans', b: 'syne', label: 'Nunito × Syne' },
  Experimental: { a: 'syne', b: 'bodoni-moda', label: 'Syne × Bodoni' },
}

const VOICE_X = { Classical: 0.92, Elegant: 0.58, Minimal: 0.2, Technical: 0.12, Playful: 0.36, Experimental: 0.5 }
const WEIGHT_Y = { Thin: 0.08, Light: 0.22, Regular: 0.42, Medium: 0.56, Bold: 0.76, Black: 0.94 }
const WEIGHT_VALUE = { Thin: 250, Light: 330, Regular: 400, Medium: 520, Bold: 680, Black: 800 }
const WIDTH_VALUE = { Condensed: 82, Standard: 100, Wide: 118 }
// What the brief answers actually do in the generated font. Contrast sets the
// stem-to-hairline ratio, Use sets letter-spacing, Optical Text lifts the
// x-height. Terminal is dropped — the proof engine has no terminal control.
const CONTRAST_VALUE = { Low: 0, Moderate: 40, High: 75 }
const USE_TRACKING = { Editorial: 0, Identity: -0.01, Interface: 0.02, Poster: -0.01, Code: 0 }
const QUESTIONS = [
  { id: 'use', label: 'Where will it live?', options: ['Editorial', 'Identity', 'Interface', 'Poster', 'Code'] },

  { id: 'weight', label: 'How heavy is the base?', options: ['Thin', 'Light', 'Regular', 'Medium', 'Bold', 'Black'] },
  { id: 'width', label: 'How much room does it need?', options: ['Condensed', 'Standard', 'Wide'] },
  { id: 'contrast', label: 'How dramatic is the thick / thin?', options: ['Low', 'Moderate', 'High'] },
  { id: 'optical', label: 'Where will it be read?', options: ['Text', 'Display'] },
]

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))

function Matrix({ value, onChange }) {
  const ref = useRef(null)
  const setFromPointer = (event) => {
    const rect = ref.current.getBoundingClientRect()
    onChange({
      x: Number(clamp((event.clientX - rect.left) / rect.width).toFixed(3)),
      y: Number(clamp(1 - (event.clientY - rect.top) / rect.height).toFixed(3)),
    })
  }
  return (
    <div
      ref={ref}
      className="brief-matrix"
      role="group"
      tabIndex={0}
      aria-label="Style and structure field. Horizontal is sans to classical serif. Vertical is monospace at the top to proportional sans at the bottom. Use arrow keys to move the point."
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setFromPointer(event) }}
      onPointerMove={(event) => { if (event.buttons === 1) setFromPointer(event) }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 0.08 : 0.02
        if (event.key === 'ArrowLeft') { event.preventDefault(); onChange({ ...value, x: clamp(value.x - step) }) }
        if (event.key === 'ArrowRight') { event.preventDefault(); onChange({ ...value, x: clamp(value.x + step) }) }
        if (event.key === 'ArrowUp') { event.preventDefault(); onChange({ ...value, y: clamp(value.y + step) }) }
        if (event.key === 'ArrowDown') { event.preventDefault(); onChange({ ...value, y: clamp(value.y - step) }) }
      }}
    >
      <span className="brief-field-label top">MONO</span>
      <span className="brief-field-label bottom">PROPORTIONAL</span>
      <span className="brief-field-label left">SANS / LEFT</span>
      <span className="brief-field-label middle">ELEGANT</span>
      <span className="brief-field-label right">CLASSICAL</span>
      <span className="brief-crosshair" aria-hidden="true" />
      <span className="brief-point" style={{ left: `${value.x * 100}%`, top: `${(1 - value.y) * 100}%` }} aria-hidden="true" />
    </div>
  )
}

export default function FontBrief() {
  const navigate = useNavigate()
  const { updateProject } = useTypeProject()
  const [name, setName] = useState('Aperture Study')
  const [text, setText] = useState('Type has a voice.')
  const [answers, setAnswers] = useState({
    use: 'Editorial', voice: 'Minimal', weight: 'Regular', width: 'Standard',
    contrast: 'Moderate', optical: 'Display', mono: false, italic: false,
  })
  const [matrix, setMatrix] = useState({ x: 0.18, y: 0.08 })
  const [weight, setWeight] = useState(WEIGHT_VALUE.Regular)
  const [fx, setFx] = useState({ squeezeX: 100, squeezeY: 100, bloat: 0 })
  const [family, setFamily] = useState(null)
  const [buffer, setBuffer] = useState(null)
  const [status, setStatus] = useState('idle')
  const assets = useRef({ face: null, url: null })
  const sequence = useRef(0)
  const timer = useRef(0)
  const displayName = cleanName(name) || 'Aperture Study'
  const familyName = `Craydl ${displayName}`

  const master = matrix.x < 0.24
    ? { id: 'inter', label: 'Inter' }
    : matrix.x < 0.38
      ? { id: 'anybody', label: 'Anybody' }
      : matrix.x < 0.7
        ? { id: 'instrument-serif', label: 'Instrument Serif' }
        : { id: 'libre-baskerville', label: 'Baskerville' }
  const stylePoint = useMemo(() => ({
    weight,
    width: WIDTH_VALUE[answers.width] + (answers.optical === 'Text' ? 2 : 0),
    mono: answers.mono || matrix.y > 0.62,
    italic: answers.italic,
    slant: answers.italic ? 8 : 0,
    contrast: CONTRAST_VALUE[answers.contrast] ?? 40,
    tracking: USE_TRACKING[answers.use] ?? 0,
    xHeight: answers.optical === 'Text' ? 104 : 100,
  }), [weight, answers.width, answers.optical, answers.mono, answers.italic, answers.contrast, answers.use, matrix.y])

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      setStatus('generating')
      try {
        const remix = await import('../engine/remix.js')
        const { font } = await remix.loadBaseFont(master.id)
        const built = remix.compileRemixFont(master.id, font, {
          familyName,
          fileName: `Craydl-${displayName.replace(/\s+/g, '-')}.otf`,
          weight: stylePoint.weight,
          width: stylePoint.width,
          mono: stylePoint.mono,
          italic: stylePoint.italic,
          slant: stylePoint.slant,
          contrast: stylePoint.contrast,
          tracking: stylePoint.tracking,
          xHeight: stylePoint.xHeight,
          squeezeX: fx.squeezeX,
          squeezeY: fx.squeezeY,
          bloat: fx.bloat,
          target: 'stroke',
        })
        built.charCount = built.glyphs.length - 1
        const alias = `Craydl Brief ${sequence.current += 1}`
        const blob = new Blob([built.buffer], { type: 'font/otf' })
        const url = URL.createObjectURL(blob)
        const face = new FontFace(alias, `url(${url})`)
        face.load().then(() => {
          document.fonts.add(face)
          const old = assets.current
          if (old.face) document.fonts.delete(old.face)
          if (old.url) URL.revokeObjectURL(old.url)
          assets.current = { face, url }
          setFamily(alias)
          setBuffer(built.buffer)
          setStatus('ready')
        }).catch((error) => { console.error(error); setStatus('error') })
      } catch (error) {
        console.error(error)
        setStatus('error')
      }
    }, 160)
    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [master.id, familyName, stylePoint, fx])

  useEffect(() => () => {
    const old = assets.current
    if (old.face) document.fonts.delete(old.face)
    if (old.url) URL.revokeObjectURL(old.url)
  }, [])

  const choose = (id, value) => {
    setAnswers((current) => ({ ...current, [id]: value }))
    if (id === 'voice') setMatrix((current) => ({ ...current, x: VOICE_X[value] ?? current.x }))
    if (id === 'use') setAnswers((current) => ({ ...current, mono: value === 'Code' }))
    if (id === 'weight') setWeight(WEIGHT_VALUE[value] ?? weight)
  }

  const randomize = () => {
    const voices = PERSONALITIES.map((entry) => entry.id)
    const weights = Object.keys(WEIGHT_Y)
    const nextVoice = voices[Math.floor(Math.random() * voices.length)]
    const nextWeight = weights[Math.floor(Math.random() * weights.length)]
    setAnswers((current) => ({
      ...current,
      use: QUESTIONS[0].options[Math.floor(Math.random() * QUESTIONS[0].options.length)],
      voice: nextVoice,
      weight: nextWeight,
      width: ['Condensed', 'Standard', 'Wide'][Math.floor(Math.random() * 3)],
      contrast: ['Low', 'Moderate', 'High'][Math.floor(Math.random() * 3)],
      optical: Math.random() > 0.5 ? 'Text' : 'Display',
      mono: Math.random() > 0.82,
      italic: Math.random() > 0.78,
    }))
    setWeight(WEIGHT_VALUE[nextWeight])
    setMatrix({ x: PERSONALITIES.find((entry) => entry.id === nextVoice)?.x ?? 0.18, y: Math.random() > 0.82 ? 0.82 : 0.08 })
  }

  const makePreview = () => {
    if (!buffer) return
    const bytes = new Uint8Array(buffer)
    let binary = ''
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
    try {
      sessionStorage.setItem('craydl-preview-font', JSON.stringify({ name: displayName, familyName, buffer: btoa(binary) }))
      navigate('/studio/preview')
    } catch (error) {
      console.error(error)
    }
  }

  const download = () => {
    if (!buffer) return
    const blob = new Blob([buffer], { type: 'font/otf' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `Craydl-${displayName.replace(/\s+/g, '-')}.otf`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const sendToBase = () => {
    updateProject((draft) => ({
      ...draft,
      baseId: master.id,
      name: displayName,
      familyName,
      params: {
        ...DEFAULT_REMIX_PARAMS,
        weight: stylePoint.weight,
        width: stylePoint.width,
        mono: stylePoint.mono,
        italic: stylePoint.italic,
        slant: stylePoint.slant,
        contrast: stylePoint.contrast,
        tracking: stylePoint.tracking,
        xHeight: stylePoint.xHeight,
        squeezeX: fx.squeezeX,
        squeezeY: fx.squeezeY,
        bloat: fx.bloat,
      },
      glyphEdits: {},
      merge: null,
    }))
    navigate('/studio/remix')
  }

  const styleLabel = matrix.x < 0.34 ? 'SANS' : matrix.x < 0.7 ? 'ELEGANT' : 'CLASSICAL'
  const suggestion = SUGGESTIONS[answers.voice] || SUGGESTIONS.Elegant
  const rangeFont = family ? `'${family}', 'Craydl Kessel'` : "'Craydl Kessel'"
  const previewFamily = family ? `'${family}', 'Craydl Kessel'` : "'Craydl Kessel'"

  return (
    <div className="studio-shell brief-shell">
      <StudioHeader
        breadcrumb="Font Brief"
        statuses={[status === 'ready' ? 'ready' : status === 'error' ? 'failed' : 'draft']}
        actions={<Button variant="light" size="sm" onClick={randomize}><Shuffle size={14} aria-hidden="true" /> Surprise me</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="brief-page">
        <div className="brief-head">
          <div>
            <Eyebrow>FONT BRIEF — ANSWER, POSITION, GENERATE</Eyebrow>
            <h1>Describe the voice.<br />Watch the face change.</h1>
            <p>
              A design brief for a display family. The matrix moves from sans to elegant hybrid to
              classical serif on the horizontal; the vertical moves from monospace at the top to
              proportional sans at the bottom. Weight is its own control.
            </p>
          </div>
          <div className="brief-head-meta">
            <span>STYLE · {styleLabel}</span>
            <span>WEIGHT · {weight} · {matrix.y > 0.62 ? 'MONO' : 'PROPORTIONAL'}</span>
            <span>REFERENCE MASTER · {master.label.toUpperCase()} · {status.toUpperCase()}</span>
          </div>
        </div>

        <div className="brief-layout">
          <section className="brief-questionnaire" aria-labelledby="brief-questions-title">
            <div className="brief-panel-head"><p className="eyebrow" id="brief-questions-title">THE BRIEF</p><span>{QUESTIONS.length + 2} QUESTIONS</span></div>
            <div className="brief-personalities" role="group" aria-label="Choose a personality">
              {PERSONALITIES.map((entry) => (
                <button key={entry.id} type="button" className={answers.voice === entry.id ? 'is-active' : ''} aria-pressed={answers.voice === entry.id} onClick={() => { choose('voice', entry.id); setMatrix((current) => ({ ...current, x: entry.x })) }}>
                  <span className="brief-personality-aa" style={{ fontFamily: entry.family }} aria-hidden="true">Aa</span>
                  <strong>{entry.id}</strong>
                  <small>{entry.note}</small>
                </button>
              ))}
            </div>
            <label className="brief-name">
              <span>FAMILY NAME</span>
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={36} />
            </label>
            {QUESTIONS.map((question) => (
              <fieldset className="brief-question" key={question.id}>
                <legend>{question.label}</legend>
                <div className="brief-options">
                  {question.options.map((option) => (
                    <button key={option} type="button" className={answers[question.id] === option ? 'is-active' : ''} aria-pressed={answers[question.id] === option} onClick={() => choose(question.id, option)}>{option}</button>
                  ))}
                </div>
              </fieldset>
            ))}
            <fieldset className="brief-question">
              <legend>Details</legend>
              <div className="brief-options">
                <button type="button" className={answers.mono ? 'is-active' : ''} aria-pressed={answers.mono} onClick={() => setAnswers((current) => ({ ...current, mono: !current.mono }))}>Monospace</button>
                <button type="button" className={answers.italic ? 'is-active' : ''} aria-pressed={answers.italic} onClick={() => setAnswers((current) => ({ ...current, italic: !current.italic }))}>Italic</button>
              </div>
            </fieldset>
            <div className="brief-suggestion">
              <div><p className="eyebrow">SUGGESTED START</p><strong>{suggestion.label}</strong><span>A skeleton · B serif/width features</span></div>
              <div className="brief-suggestion-actions">
                <Link className="text-link" to={`/studio/remix?base=${suggestion.a}`}>Open base</Link>
                <Link className="text-link" to={`/studio/merge?a=${suggestion.a}&b=${suggestion.b}`}>Open merge <GitMerge size={11} aria-hidden="true" /></Link>
              </div>
            </div>
            <div className="brief-actions">
              <Button variant="light" size="sm" onClick={makePreview} disabled={!buffer}><Image size={14} aria-hidden="true" /> Make preview</Button>
              <Button variant="light" size="sm" onClick={sendToBase}><ArrowRight size={14} aria-hidden="true" /> Send to Base</Button>
              <Button variant="dark-secondary" size="sm" onClick={download} disabled={!buffer}><Download size={14} aria-hidden="true" /> Download proof</Button>
              <button type="button" className="text-link" onClick={() => { setName('Aperture Study'); setAnswers({ use: 'Editorial', voice: 'Minimal', weight: 'Regular', width: 'Standard', contrast: 'Moderate', optical: 'Display', mono: false, italic: false }); setWeight(400); setFx({ squeezeX: 100, squeezeY: 100, bloat: 0 }); setMatrix({ x: 0.18, y: 0.08 }) }}>Reset brief</button>
            </div>
          </section>

          <section className="brief-stage" aria-labelledby="brief-stage-title">
            <div className="brief-panel-head"><p className="eyebrow" id="brief-stage-title">LIVE OUTPUT</p><span>{familyName}</span></div>
            <Matrix value={matrix} onChange={setMatrix} />
            <div className="brief-matrix-note"><span>← SANS</span><span>ELEGANT</span><span>CLASSICAL →</span></div>
            <label className="brief-weight"><span>WEIGHT <output>{weight}</output></span><input type="range" min={250} max={850} step={10} value={weight} onChange={(event) => { const next = Number(event.target.value); setWeight(next); setAnswers((current) => ({ ...current, weight: next <= 320 ? 'Light' : next >= 700 ? 'Bold' : next >= 500 ? 'Medium' : 'Regular' })) }} /></label>
            <div className="brief-fx-controls">
              <label><span>SQUEEZE X <output>{fx.squeezeX}%</output></span><input type="range" min={50} max={140} step={1} value={fx.squeezeX} onChange={(event) => setFx((current) => ({ ...current, squeezeX: Number(event.target.value) }))} /></label>
              <label><span>SQUEEZE Y <output>{fx.squeezeY}%</output></span><input type="range" min={70} max={130} step={1} value={fx.squeezeY} onChange={(event) => setFx((current) => ({ ...current, squeezeY: Number(event.target.value) }))} /></label>
              <label><span>BLOAT <output>{fx.bloat}</output></span><input type="range" min={0} max={24} step={1} value={fx.bloat} onChange={(event) => setFx((current) => ({ ...current, bloat: Number(event.target.value) }))} /></label>
            </div>
            <div className="brief-specimen" style={{ fontFamily: previewFamily }}>
              <div className="brief-word">{text}</div>
              <p>{displayName}. A {styleLabel.toLowerCase()} face with {answers.contrast.toLowerCase()} contrast and {answers.width.toLowerCase()} proportions.</p>
              <div className="brief-sample">Make type yours. Not the template’s.</div>
            </div>
            <div className="brief-range" aria-label="Sans to classical comparison">
              <div><span>INTER / SANS</span><p style={{ fontFamily: "'Inter'" }}>{text}</p></div>
              <div className="is-live"><span>YOUR LIVE BLEND</span><p style={{ fontFamily: rangeFont }}>{text}</p></div>
              <div><span>BASKERVILLE / SERIF</span><p style={{ fontFamily: "'Libre Baskerville'" }}>{text}</p></div>
            </div>
            <div className="brief-output-row">
              <span>{answers.mono ? 'MONO' : 'PROPORTIONAL'} · {answers.italic ? 'ITALIC' : 'ROMAN'}</span>
              <span>{stylePoint.weight} WEIGHT · {stylePoint.width} WIDTH</span>
              <span>{status}</span>
            </div>
            <FontQa buffer={buffer} label="BRIEF QA" />
          </section>
        </div>

        <section className="brief-reference" aria-labelledby="brief-reference-title">
          <div className="brief-reference-head"><div><p className="eyebrow" id="brief-reference-title">WHAT THE REFERENCES TEACH</p><h2>The traits behind the dials.</h2></div><p>No Envato font files are bundled. These are the observations that become design coordinates.</p></div>
          <div className="brief-reference-grid">
            {TYPE_REFERENCES.map((reference) => (
              <a key={reference.name} className="brief-reference-card" href={reference.url} target="_blank" rel="noreferrer">
                <span>{reference.category}</span>
                {reference.fontFamily ? <><div className="brief-reference-aa" style={{ fontFamily: reference.fontFamily }} aria-hidden="true">Aa</div><span className="brief-reference-study">CRAYDL REINTERPRETATION</span></> : null}
                <strong>{reference.name}</strong>
                <small>{reference.by}</small>
                <p>{reference.traits.join(' · ')}</p>
                <em>{reference.lesson}</em>
              </a>
            ))}
          </div>
        </section>

        <footer className="brief-footer">
          <Sparkles size={15} aria-hidden="true" />
          <p>This generates a Craydl proof, not a clone of any reference. The brief is the design system; the OTF is the output. Release QA is separate and currently blocked for proof-only work.</p>
        </footer>
      </main>
    </div>
  )
}
