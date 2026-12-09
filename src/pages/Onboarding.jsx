import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, HelpCircle, RotateCcw, Sparkles } from 'lucide-react'
import {
  Button,
  Eyebrow,
  NumberStepper,
} from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { BASE_BY_ID } from '../engine/base-fonts.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { dnaToProject } from '../project/dna.js'

const VOICES = [
  {
    id: 'editorial',
    name: 'Editorial',
    baseId: 'bodoni-moda',
    seed: '0.62 · 0.74',
    tension: { x: 0.62, y: 0.74 },
    family: "'Bodoni Moda'",
    style: 'italic',
    weight: 500,
  },
  {
    id: 'technical',
    name: 'Technical',
    baseId: 'funnel-display',
    seed: '0.18 · 0.40',
    tension: { x: 0.18, y: 0.4 },
    family: "'Funnel Display'",
    style: 'normal',
    weight: 400,
  },
  {
    id: 'warm',
    name: 'Warm',
    baseId: 'nunito-sans',
    seed: '0.55 · 0.28',
    tension: { x: 0.55, y: 0.28 },
    family: "'Nunito Sans'",
    style: 'italic',
    weight: 700,
  },
]

function TensionField({ value, onChange, id = 'tension-field' }) {
  const fieldRef = useRef(null)
  const updateFromPointer = (event) => {
    const rect = fieldRef.current.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height))
    onChange({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) })
  }

  const onKeyDown = (event) => {
    const amount = event.shiftKey ? 0.1 : 0.02
    let next = null
    if (event.key === 'ArrowLeft') next = { x: Math.max(0, value.x - amount), y: value.y }
    if (event.key === 'ArrowRight') next = { x: Math.min(1, value.x + amount), y: value.y }
    if (event.key === 'ArrowUp') next = { x: value.x, y: Math.min(1, value.y + amount) }
    if (event.key === 'ArrowDown') next = { x: value.x, y: Math.max(0, value.y - amount) }
    if (next) {
      event.preventDefault()
      onChange({ x: Number(next.x.toFixed(2)), y: Number(next.y.toFixed(2)) })
    }
  }

  return (
    <div
      ref={fieldRef}
      id={id}
      className="tension-field"
      role="group"
      aria-label="Structural tension field. Use arrow keys to move the point, or use the numeric fields below."
      tabIndex={0}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        updateFromPointer(event)
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) updateFromPointer(event)
      }}
      onKeyDown={onKeyDown}
    >
      <span className="field-axis field-axis-top">HIGH</span>
      <span className="field-axis field-axis-bottom">LOW</span>
      <span className="field-axis field-axis-left">SANS / GROTESQUE</span>
      <span className="field-axis field-axis-right">SERIF / FLARED</span>
      <span className="field-point" style={{ left: `${value.x * 100}%`, top: `${(1 - value.y) * 100}%` }} aria-hidden="true" />
      <span className="field-grid" aria-hidden="true" />
    </div>
  )
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { chooseBase, updateParams, updateProject } = useTypeProject()
  const [step, setStep] = useState(0)
  const [voice, setVoice] = useState('editorial')
  const [tension, setTension] = useState(VOICES[0].tension)
  const [serifLength, setSerifLength] = useState(0.58)
  const [bracket, setBracket] = useState(0.34)
  const [readoutVisible, setReadoutVisible] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [liveSvg, setLiveSvg] = useState(null)
  const [liveStatus, setLiveStatus] = useState('idle')

  const selectedVoice = VOICES.find((entry) => entry.id === voice) || VOICES[0]
  const terminal = Math.round(20 + serifLength * 20 + bracket * 18)
  // The readout shows the project these answers will actually build —
  // the same dnaToProject mapping Enter the Studio applies.
  const mapped = useMemo(() => dnaToProject({ voice, tension, serifLength, bracket }), [voice, tension, serifLength, bracket])
  const readout = useMemo(() => ({
    serifAxis: tension.x,
    contrast: tension.y,
    thickness: mapped.params.thickness,
    width: mapped.params.width,
    xHeight: Math.round(512 * mapped.params.xHeight / 100),
    terminal,
    slant: mapped.params.slant,
  }), [tension, terminal, mapped])


  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLiveStatus('rendering')
      try {
        const remix = await import('../engine/remix.js')
        const { font } = await remix.loadBaseFont(selectedVoice.baseId)
        const base = BASE_BY_ID[selectedVoice.baseId]
        const isSerif = base?.kind === 'serif'
        const x = tension.x
        const y = tension.y
        const built = remix.remixGlyphs(selectedVoice.baseId, font, {
          weight: selectedVoice.id === 'warm' ? 650 : selectedVoice.id === 'editorial' ? 500 : 400,
          thickness: 3 + (1 - x) * 8,
          width: 91 + x * 18,
          slant: selectedVoice.id === 'editorial' ? 2 : 0,
          xHeight: 100 + (x - 0.5) * 8,
          capHeight: 100,
          baseline: 0,
          serifLength: isSerif ? Math.round(32 + x * 46) : 0,
          serifThickness: isSerif ? Math.round(12 + bracket * 34) : 0,
          serifs: isSerif ? 0 : Math.round(Math.max(0, x - 0.22) * 88),
          contrast: Math.round(14 + y * 62),
          curve: Math.round(x * 34 + bracket * 22),
          roundness: 0,
          jitter: 0,
          seed: 7,
          tracking: 0,
          sidebearing: 0,
          chars: Array.from('Aa Bb Cc Dd'),
        })
        if (!active) return
        let xCursor = 0
        const paths = built.glyphs.map((glyph, index) => {
          const d = remix.remixPathData(glyph.contours)
          const node = <path key={`${glyph.char}-${index}`} d={d} transform={`translate(${xCursor} 0)`} fill="currentColor" fillRule="nonzero" />
          xCursor += glyph.advanceWidth
          return node
        })
        setLiveSvg(<svg viewBox={`0 0 ${Math.max(1, xCursor)} 1000`} role="img" aria-label={`Live DNA preview, ${selectedVoice.name}, serif axis ${x.toFixed(2)}, contrast ${y.toFixed(2)}`}><g transform="translate(22 800) scale(1 -1)">{paths}</g></svg>)
        setLiveStatus('ready')
      } catch (error) {
        console.error(error)
        if (active) setLiveStatus('error')
      }
    }, 80)
    return () => { active = false; window.clearTimeout(timer) }
  }, [selectedVoice, tension, serifLength, bracket])

  useEffect(() => {
    document.title = 'Studio — DNA onboarding'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  const saveAndEnter = () => {
    const dna = { voice, tension, serifLength, bracket, ...readout }
    chooseBase(mapped.baseId)
    updateParams(mapped.params)
    updateProject({ name: mapped.name, familyName: '', merge: null })
    try {
      window.localStorage.setItem('craydl-dna', JSON.stringify({ ...dna, appliedToProject: true }))
      window.localStorage.setItem('craydl-dna-applied', new Date().toISOString())
    } catch { /* no-op */ }
    navigate('/studio/remix')
  }

  const back = () => {
    if (step === 0) navigate('/')
    else setStep((current) => Math.max(0, current - 1))
  }

  const next = () => {
    if (step < 2) setStep((current) => current + 1)
    else saveAndEnter()
  }

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="New typeface / DNA preset"
        statuses={['draft']}
        actions={(
          <div className="studio-top-actions">
            <span className="studio-badge">DRAFT</span>
            <button type="button" className="studio-help" aria-label="Help" aria-expanded={helpOpen} onClick={() => setHelpOpen((current) => !current)}><HelpCircle size={15} /></button>
          </div>
        )}
      />
      <StudioLinkBar />
      {helpOpen ? <p className="onboarding-help-note">Choose a voice, set structural tension, then press the counters. Every value remains editable in the deck.</p> : null}
      <main id="main" className="onboarding-page">
        <div className="onboarding-inner">
          <div className="onboarding-head">
            <div>
              <Eyebrow>ONBOARDING — DNA PRESET</Eyebrow>
              <h1>Draw the skeleton. Shape the voice.</h1>
            </div>
            <div className="onboarding-progress">
              <span className="progress-current">{String(step + 1).padStart(2, '0')} / 03</span>
              <div className="progress-dots" aria-hidden="true">
                {[0, 1, 2].map((index) => <span key={index} className={index <= step ? 'is-active' : ''} />)}
              </div>
              <button type="button" className="text-link" onClick={back}>Back</button>
              <button type="button" className="text-link" onClick={() => navigate('/studio/remix')}>Skip</button>
            </div>
          </div>

          <div className="onboarding-layout">
            <section className="onboarding-panel" aria-labelledby="step-question">
              <div className="step-head">
                <span className="eyebrow">{step === 0 ? 'VOICE' : step === 1 ? 'TENSION' : 'INTENT'}</span>
                <span className="step-count">{String(step + 1).padStart(2, '0')} / 03</span>
              </div>

              {step === 0 ? (
                <>
                  <h2 id="step-question">What should it sound like?</h2>
                  <div className="voice-options" role="radiogroup" aria-labelledby="step-question">
                    {VOICES.map((entry) => (
                      <label key={entry.id} className={`voice-option ${voice === entry.id ? 'is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="voice"
                          checked={voice === entry.id}
                          onChange={() => {
                            setVoice(entry.id)
                            setTension(entry.tension)
                          }}
                        />
                        <span className="voice-radio" aria-hidden="true">{voice === entry.id ? '●' : '○'}</span>
                        <span className="voice-name">{entry.name}</span>
                        <span className="voice-seed">{entry.seed}</span>
                        <span
                          className="voice-specimen"
                          style={{ fontFamily: entry.family, fontStyle: entry.style, fontWeight: entry.weight }}
                        >
                          Aa Bb Cc
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="step-note">One choice sets a starting point, nothing is locked. Every later parameter stays editable.</p>
                </>
              ) : null}

              {step === 1 ? (
                <>
                  <h2 id="step-question">Pick a point in the field.</h2>
                  <TensionField value={tension} onChange={setTension} />
                  <div className="tension-fields">
                    <div>
                      <span className="eyebrow">SERIF AXIS</span>
                      <NumberStepper
                        id="tension-x"
                        label="Serif axis"
                        value={tension.x}
                        decimals={2}
                        step={0.01}
                        min={0}
                        max={1}
                        onChange={(value) => setTension((current) => ({ ...current, x: value }))}
                      />
                      <small>sans ↔ serif</small>
                    </div>
                    <div>
                      <span className="eyebrow">CONTRAST</span>
                      <NumberStepper
                        id="tension-y"
                        label="Contrast"
                        value={tension.y}
                        decimals={2}
                        step={0.01}
                        min={0}
                        max={1}
                        onChange={(value) => setTension((current) => ({ ...current, y: value }))}
                      />
                      <small>low ↔ high</small>
                    </div>
                  </div>
                  <p className="step-note">Arrow keys nudge 0.02 · Shift 0.10 · Tab reaches the field · the point is never drag-only.</p>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <h2 id="step-question">Press the counters.</h2>
                  <div className="intent-control">
                    <div className="intent-head"><label htmlFor="serif-length">Serif length</label><output htmlFor="serif-length">{serifLength.toFixed(2)} em</output></div>
                    <input id="serif-length" type="range" min="0" max="1" step="0.01" value={serifLength} onChange={(event) => setSerifLength(Number(event.target.value))} />
                  </div>
                  <div className="intent-control">
                    <div className="intent-head"><label htmlFor="bracket-flare">Bracket flare</label><output htmlFor="bracket-flare">{bracket.toFixed(2)}</output></div>
                    <input id="bracket-flare" type="range" min="0" max="1" step="0.01" value={bracket} onChange={(event) => setBracket(Number(event.target.value))} />
                  </div>
                  <div className="intent-readout">
                    <span>PAIRED TENSION</span>
                    <strong>length {serifLength.toFixed(2)} · flare {bracket.toFixed(2)} → terminal {terminal}°</strong>
                  </div>
                  <div className="intent-specimen" style={{ fontFamily: "'Funnel Display'", fontWeight: 400, letterSpacing: '-0.04em' }}>
                    Funnel Display
                    <small>HIGH-CONTRAST FLARED · 6 STYLES</small>
                  </div>
                  <p className="step-note">The sliders animate to the preset once, 280ms ease-out. With reduced motion they jump instantly.</p>
                </>
              ) : null}

              <div className="onboarding-actions">
                <Button variant="dark-secondary" onClick={back}>Back</Button>
                <Button variant="light" onClick={next}>
                  {step === 2 ? 'Enter the Studio' : 'Continue'} <ArrowRight size={15} aria-hidden="true" />
                </Button>
              </div>
            </section>

            <aside className="onboarding-preview" aria-label="Live DNA preview">
              <div className="preview-topline"><span>LIVE DNA PREVIEW</span><span>SEED 0007</span></div>
              <div className={`onboarding-glyph ${liveStatus === 'rendering' ? 'is-rendering' : ''}`} style={{ fontFamily: selectedVoice.family, fontStyle: selectedVoice.style, fontWeight: selectedVoice.weight }}>
                {liveSvg || 'Aa Bb Cc'}
              </div>
              <div className="preview-live-status"><Sparkles size={12} aria-hidden="true" /> LIVE VECTOR · {liveStatus === 'ready' ? 'MORPHING' : liveStatus.toUpperCase()}</div>
              <div className="preview-meta">
                <span>{selectedVoice.name.toUpperCase()} · {tension.x.toFixed(2)} / {tension.y.toFixed(2)}</span>
                <button type="button" className="preview-reset" onClick={() => { setTension(selectedVoice.tension); setSerifLength(0.58); setBracket(0.34) }}>
                  <RotateCcw size={13} aria-hidden="true" /> Reset
                </button>
              </div>
              <div className="preview-dna">
                <div><span>SERIF AXIS</span><strong>{tension.x.toFixed(2)}</strong></div>
                <div><span>CONTRAST</span><strong>{tension.y.toFixed(2)}</strong></div>
                <div><span>THICKNESS</span><strong>{readout.thickness}</strong></div>
                <div><span>WIDTH</span><strong>{readout.width}</strong></div>
                <div><span>X-HEIGHT</span><strong>{readout.xHeight}</strong></div>
                <div><span>TERMINAL</span><strong>{terminal}°</strong></div>
              </div>
            </aside>
          </div>

          <section className="dna-readout" aria-labelledby="dna-title">
            <div className="dna-readout-head">
              <div>
                <p className="eyebrow" id="dna-title">DNA READOUT</p>
                <p className="dna-sub">{mapped.name} · seed 0007</p>
              </div>
              <button type="button" className="text-link" onClick={() => setReadoutVisible((current) => !current)}>
                {readoutVisible ? 'Hide notes' : 'How this works'}
              </button>
            </div>
            <div className="dna-values">
              <div><span>SERIF AXIS</span><strong>{readout.serifAxis.toFixed(2)}</strong></div>
              <div><span>CONTRAST</span><strong>{readout.contrast.toFixed(2)}</strong></div>
              <div><span>THICKNESS</span><strong>{readout.thickness}</strong></div>
              <div><span>WIDTH</span><strong>{readout.width}</strong></div>
              <div><span>X-HEIGHT</span><strong>{readout.xHeight}</strong></div>
              <div><span>TERMINAL</span><strong>{readout.terminal}°</strong></div>
              <div><span>SLANT</span><strong>{readout.slant}°</strong></div>
            </div>
            {readoutVisible ? (
              <p className="dna-note">
                The readout is a starting point, not a lock. Every value remains editable in Base Remix,
                and the engine keeps the six families in proportion through the Optical Harmony Lock.
              </p>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  )
}
