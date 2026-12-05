import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Pause, Play, Repeat2, Sparkles } from 'lucide-react'
import { STYLE_GROUPS, STYLES, STYLES_BY_ID } from '../data/styles.js'
import { buildGlyph } from '../engine/glyphs.js'
import { pointsToPathData } from '../engine/geometry.js'
import { Button, Eyebrow, Switch } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const FIGURES = '0123456789 -.'

function glyphPath(char, params) {
  try {
    const glyph = buildGlyph(char, params)
    return { ...glyph, d: pointsToPathData(glyph.contours) }
  } catch {
    return { char, advanceWidth: 600, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 }, contours: [], d: '' }
  }
}

function GlyphArt({ char, params, className = '', label = true }) {
  const glyph = useMemo(() => glyphPath(char, params), [char, params])
  return (
    <svg className={className} viewBox="0 0 1000 1000" role={label ? 'img' : undefined} aria-label={label ? char : undefined} aria-hidden={label ? undefined : 'true'}>
      <g transform="translate(40 800) scale(1 -1)"><path d={glyph.d} fill="currentColor" fillRule="nonzero" /></g>
    </svg>
  )
}

function WordArt({ text, params, className = '', label = true }) {
  const glyphs = useMemo(() => [...text].map((char) => glyphPath(char, params)), [text, params])
  const width = glyphs.reduce((sum, glyph) => sum + glyph.advanceWidth, 0) + 40
  let offset = 0
  return (
    <svg className={className} viewBox={`0 0 ${Math.max(1, width)} 1000`} role={label ? 'img' : undefined} aria-label={label ? text : undefined} aria-hidden={label ? undefined : 'true'}>
      <g transform="translate(20 800) scale(1 -1)">
        {glyphs.map((glyph, index) => {
          const x = offset
          offset += glyph.advanceWidth
          return <path key={`${glyph.char}-${index}`} d={glyph.d} transform={`translate(${x} 0)`} fill="currentColor" fillRule="nonzero" />
        })}
      </g>
    </svg>
  )
}

function blendParams(a, b, value) {
  const out = { ...a }
  for (const key of Object.keys(a)) {
    if (typeof a[key] === 'number' && typeof b[key] === 'number') {
      out[key] = a[key] + (b[key] - a[key]) * value
    } else if (b[key] !== undefined) {
      out[key] = value < 0.5 ? a[key] : b[key]
    }
  }
  for (const key of Object.keys(b)) {
    if (out[key] === undefined) out[key] = b[key]
  }
  return out
}

function Endpoint({ slot, style, active, onClick }) {
  return (
    <button type="button" className={`morph-endpoint ${active ? 'is-active' : ''}`} onClick={onClick} aria-pressed={active}>
      <span>{slot}</span>
      <strong>{style.label}</strong>
    </button>
  )
}

export default function StyleMorph() {
  const [group, setGroup] = useState('serif')
  const [fromId, setFromId] = useState('didone')
  const [toId, setToId] = useState('geometric')
  const [slot, setSlot] = useState('to')
  const [amount, setAmount] = useState(52)
  const [playing, setPlaying] = useState(false)
  const [construction, setConstruction] = useState(true)
  const playRef = useRef(null)
  const from = STYLES_BY_ID[fromId]
  const to = STYLES_BY_ID[toId]
  const activeGroup = STYLE_GROUPS.find((item) => item.id === group) || STYLE_GROUPS[0]
  const visibleStyles = STYLES.filter((style) => style.group === group)
  const params = useMemo(() => blendParams(from.params, to.params, amount / 100), [from, to, amount])

  useEffect(() => {
    document.title = 'Style Atlas — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  useEffect(() => {
    if (!playing) {
      if (playRef.current) window.clearInterval(playRef.current)
      return undefined
    }
    playRef.current = window.setInterval(() => {
      setAmount((current) => {
        if (current >= 100) {
          setPlaying(false)
          return 100
        }
        return Math.min(100, current + 2)
      })
    }, 85)
    return () => {
      if (playRef.current) window.clearInterval(playRef.current)
    }
  }, [playing])

  const chooseStyle = (style) => {
    if (slot === 'from') setFromId(style.id)
    else setToId(style.id)
  }

  const swap = () => {
    setFromId(toId)
    setToId(fromId)
    setAmount(100 - amount)
  }

  const setEndpoint = (id) => {
    if (id === 'from') setSlot('from')
    if (id === 'to') setSlot('to')
  }

  const selectSlotStyle = (event) => {
    const style = STYLES_BY_ID[event.target.value]
    if (!style) return
    if (slot === 'from') setFromId(style.id)
    else setToId(style.id)
  }

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Style Atlas"
        statuses={['ready']}
        actions={(
          <div className="studio-top-actions">
            <Button as={Link} to="/studio/bench" variant="dark-secondary" size="sm">Type Bench</Button>
            <Button as={Link} to="/studio/build" variant="light" size="sm">Build proof <ArrowRight size={14} aria-hidden="true" /></Button>
          </div>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="morph-page">
        <div className="morph-head">
          <div>
            <Eyebrow>STYLE ATLAS — VECTOR MORPH</Eyebrow>
            <h1>Morph the alphabet.</h1>
            <p>
              Pick two styles, then move between them. This is not a filter: every glyph is rebuilt
              from the interpolated construction values, so the whole typeset shifts as one material.
            </p>
          </div>
          <div className="morph-head-meta">
            <span>VARIABLE · LIVE</span>
            <span>{STYLES.length} STYLE RECIPES</span>
            <span>65 GLYPHS FOLLOW</span>
          </div>
        </div>

        <div className="legacy-banner" role="note">
          <span>EXPERIMENTAL CONSTRUCTION LAB</span>
          <p>
            These recipes still use the older primitive drawing engine. The production catalog and the base-remix workflow have moved on. 
            <Link to="/studio/remix">Remix an OFL base</Link> or <Link to="/studio/motion">see the finished specimens move</Link>.
          </p>
        </div>
        <div className="morph-grid">
          <aside className="morph-library" aria-labelledby="morph-library-title">
            <div className="morph-card-head">
              <p className="eyebrow" id="morph-library-title">STYLE LIBRARY</p>
              <span>{visibleStyles.length}</span>
            </div>
            <div className="morph-group-tabs" role="group" aria-label="Style categories">
              {STYLE_GROUPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === group ? 'is-active' : ''}
                  aria-pressed={item.id === group}
                  onClick={() => setGroup(item.id)}
                >
                  <span>{item.label}</span>
                  <small>{STYLES.filter((style) => style.group === item.id).length}</small>
                </button>
              ))}
            </div>
            <p className="morph-group-note">{activeGroup.note}</p>
            <div className="morph-style-grid" role="group" aria-label={`${activeGroup.label} styles`}>
              {visibleStyles.map((style) => {
                const isFrom = from.id === style.id
                const isTo = to.id === style.id
                return (
                  <button
                    type="button"
                    key={style.id}
                    className={`morph-style ${isFrom ? 'is-from' : ''} ${isTo ? 'is-to' : ''}`}
                    aria-pressed={slot === 'from' ? isFrom : isTo}
                    onClick={() => chooseStyle(style)}
                  >
                    <div className="morph-style-sample"><WordArt text="Ag" params={style.params} label={false} /></div>
                    <span>{style.label}</span>
                    {isFrom ? <small>A</small> : null}
                    {isTo ? <small>B</small> : null}
                  </button>
                )
              })}
            </div>
            <div className="morph-capabilities">
              <div><span className="morph-live-dot" aria-hidden="true" /><strong>VARIABLE</strong><small>This lab</small></div>
              <div><span className="morph-next-dot" aria-hidden="true" /><strong>COLOR</strong><small>Next build</small></div>
            </div>
          </aside>

          <section className="morph-main" aria-labelledby="morph-stage-title">
            <div className="morph-stage-head">
              <div><p className="eyebrow" id="morph-stage-title">MORPH STAGE</p><span>{from.label} → {to.label} · {amount}%</span></div>
              <label className="morph-construction"><Switch checked={construction} onChange={setConstruction} label="Show construction guides" /><span>Construction</span></label>
            </div>

            <div className={`morph-stage ${construction ? 'has-construction' : ''}`}>
              <div className="morph-stage-endpoints">
                <span>A · {from.label}</span>
                <span>B · {to.label}</span>
              </div>
              <div className="morph-glyph-wrap">
                <div className="morph-glyph">
                  <GlyphArt char="R" params={params} className="morph-glyph-art" />
                  <span>R</span>
                </div>
                <div className="morph-word">
                  <WordArt text="Aa Bb Cc Dd" params={params} className="morph-word-art" />
                  <span>THE WHOLE WORD</span>
                </div>
              </div>
              {construction ? (
                <div className="morph-construction-marks" aria-hidden="true">
                  <i style={{ top: '24%' }} /><i style={{ top: '50%' }} /><i style={{ top: '76%' }} />
                  <span style={{ top: '22%' }}>CAP</span><span style={{ top: '48%' }}>X-HEIGHT</span><span style={{ top: '74%' }}>BASELINE</span>
                </div>
              ) : null}
              <div className="morph-stage-foot">
                <span>VECTOR OUTLINES · REBUILT AT EVERY STEP</span>
                <span>{params.stem.toFixed(0)} STEM · {params.serifAxis.toFixed(2)} SERIF · {params.roundness.toFixed(2)} ROUND</span>
              </div>
            </div>

            <div className="morph-amount-row">
              <span>A</span>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={amount}
                aria-label="Morph amount"
                onChange={(event) => { setAmount(Number(event.target.value)); setPlaying(false) }}
              />
              <span>B</span>
              <strong>{amount}%</strong>
            </div>

            <div className="morph-alphabet" aria-label="The whole alphabet at the current morph">
              {[UPPER, LOWER, FIGURES].map((row) => (
                <div className="morph-alphabet-row" key={row}>
                  {[...row].map((char) => (
                    <div className="morph-alphabet-cell" key={char} role="img" aria-label={char === ' ' ? 'space' : char}>
                      <GlyphArt char={char} params={params} className="morph-alphabet-art" label={false} />
                      <span aria-hidden="true">{char === ' ' ? '·' : char}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="morph-typeset-line"><WordArt text="Aa Bb Cc Dd over 0123456789" params={params} className="morph-typeset-art" /></div>
          </section>

          <aside className="morph-controls" aria-labelledby="morph-controls-title">
            <div className="morph-card-head"><p className="eyebrow" id="morph-controls-title">MORPH CONTROL</p><span>{amount}%</span></div>
            <div className="morph-endpoints">
              <Endpoint slot="A" style={from} active={slot === 'from'} onClick={() => setEndpoint('from')} />
              <Endpoint slot="B" style={to} active={slot === 'to'} onClick={() => setEndpoint('to')} />
            </div>
            <button type="button" className="morph-swap" onClick={swap}><Repeat2 size={13} aria-hidden="true" /> Swap A / B</button>
            <label className="morph-select">
              <span className="sr-only">Set {slot} endpoint style</span>
              <select value={slot === 'from' ? from.id : to.id} onChange={selectSlotStyle}>
                {STYLES.map((style) => <option key={style.id} value={style.id}>{style.label}</option>)}
              </select>
            </label>
            <p className="morph-slot-note">Selecting a tile sets <strong>{slot === 'from' ? 'A' : 'B'}</strong>. Switch the endpoint above to choose the other side.</p>

            <div className="morph-play-row">
              <Button variant="light" size="sm" onClick={() => setPlaying((current) => !current)}>
                {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                {playing ? 'Pause morph' : 'Play morph'}
              </Button>
              <button type="button" className="text-link" onClick={() => { setAmount(50); setPlaying(false) }}>50 / 50</button>
            </div>

            <div className="morph-recipe" aria-label="Interpolated construction values">
              <p className="eyebrow">VECTOR RECIPE</p>
              {[
                ['Serif amount', params.serifAxis.toFixed(2)],
                ['Serif length', params.serifLength.toFixed(2)],
                ['Contrast', params.contrast.toFixed(2)],
                ['Width', `${Math.round(params.width)}%`],
                ['Roundness', params.roundness.toFixed(2)],
                ['Stencil gap', params.stencil.toFixed(2)],
                ['Slant', `${Math.round(params.slant)}°`],
              ].map(([label, value]) => (
                <div key={label}><span>{label}</span><strong>{value}</strong></div>
              ))}
            </div>

            <div className="morph-note">
              <Sparkles size={13} aria-hidden="true" />
              <p>Outlines are regenerated from interpolated construction values. Use Type Bench for direct handles, or Custom Font to download the result.</p>
            </div>

            <div className="morph-links">
              <Button as={Link} to="/studio/bench" variant="dark-secondary" size="sm">Open Type Bench</Button>
              <Button as={Link} to="/studio/custom" variant="dark-secondary" size="sm">Custom font</Button>
            </div>
          </aside>
        </div>

        <p className="morph-closing">
          The categories are a public design vocabulary, not a font library. Each end point is an original Craydl recipe.
          A morph is a coordinate between recipes — a vector system, not a visual effect.
        </p>
      </main>
    </div>
  )
}
