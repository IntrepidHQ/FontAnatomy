import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  Grid3X3,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  DECK_PARAMETERS,
  FONTS,
  fontDefaults,
  GLYPH_METRICS,
  GLYPH_SET,
  STYLES,
} from '../data'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'
import {
  Button,
  IconButton,
  Modal,
  Segmented,
  Switch,
  useToast,
} from '../components/Ui.jsx'
import {
  ExportGuard,
  ParamRow,
  StudioHeader,
  StudioLinkBar,
} from '../components/Studio.jsx'

function glyphLabel(char) {
  return `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`
}

function Parameters({ params, onChange, lock, setLock }) {
  const groups = ['Structure', 'Stroke', 'Detail', 'Spacing']
  const [mapOpen, setMapOpen] = useState(false)
  return (
    <section className="params-panel" aria-labelledby="params-title">
      <div className="params-head">
        <div>
          <p className="eyebrow" id="params-title">PARAMETERS</p>
          <span className="params-meta">14 OF 14 EDITABLE</span>
        </div>
        <label className="lock-control">
          <Switch checked={lock} onChange={setLock} label="Optical Harmony Lock" />
          <span>Optical Harmony Lock</span>
        </label>
      </div>
      <p className="params-note">Holds stem weight and sidebearings in proportion across the six styles — one change propagates to all, reversible at any time.</p>
      <div className="params-grid">
        {groups.map((group) => (
          <div className="param-group" key={group}>
            <div className="param-group-head"><span>{group.toUpperCase()}</span><span>{DECK_PARAMETERS.filter((param) => param.group === group).length}</span></div>
            {DECK_PARAMETERS.filter((param) => param.group === group).map((param) => (
              <ParamRow
                key={param.id}
                param={param}
                value={params[param.id]}
                onChange={onChange}
                disabled={lock && ['stem', 'sidebearing'].includes(param.id)}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="params-foot">
        <button type="button" className="text-link" onClick={() => onChange('reset', null)}><RotateCcw size={13} aria-hidden="true" /> Reset to preset</button>
        <button type="button" className="text-link" onClick={() => onChange('undo', null)}>Undo</button>
        <button type="button" className="text-link" aria-expanded={mapOpen} onClick={() => setMapOpen((current) => !current)}>Keyboard map</button>
        <span>Changes are non-destructive — the preset is never overwritten.</span>
      </div>
      {mapOpen ? <p className="params-keyboard-note">Keyboard map: arrows nudge values, Shift changes the increment, Home / End jump to the range limits.</p> : null}
    </section>
  )
}

function InspectorContent({ font, glyph, setGlyph, style, proofActive, proofStats }) {
  const metrics = GLYPH_METRICS[glyph] || GLYPH_METRICS.default
  return (
    <div className="inspector-content">
      <div className="inspector-head">
        <div>
          <p className="eyebrow">GLYPH INSPECTOR</p>
          <span className="inspector-code">{glyphLabel(glyph)} · {glyph}</span>
          {proofActive ? <span className="inspector-proof-note">LIVE PROOF · reference metrics</span> : null}
        </div>
      </div>
      <div className="inspector-glyph-wrap">
        <div className="inspector-metrics" aria-hidden="true">
          <span style={{ top: '8%' }}>ASCENDER 750</span>
          <span style={{ top: '22%' }}>CAP HEIGHT 700</span>
          <span style={{ top: '41%' }}>X-HEIGHT 512</span>
          <span style={{ top: '74%' }}>BASELINE 0</span>
          <span style={{ top: '88%' }}>DESCENDER −250</span>
        </div>
        <div
          className="inspector-glyph"
          style={{ fontFamily: font.family, fontWeight: style.weight, fontStyle: style.italic ? 'italic' : 'normal' }}
        >
          {glyph}
        </div>
        <div className="inspector-rules" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      </div>
      <dl className="inspector-rows">
        <div><dt>Advance width</dt><dd>{metrics.advance}</dd></div>
        <div><dt>Left sidebearing</dt><dd>{metrics.lsb}</dd></div>
        <div><dt>Right sidebearing</dt><dd>{metrics.rsb}</dd></div>
        <div><dt>Contours</dt><dd>{metrics.contours}</dd></div>
        <div><dt>Points</dt><dd>{metrics.points} <span>({metrics.on} on / {metrics.off} off)</span></dd></div>
        <div><dt>Extremes</dt><dd>{metrics.extremes}</dd></div>
      </dl>
      <p className="inspector-compatible">{proofActive ? '● Live proof — one master, no interpolation yet' : '✓ Masters compatible — Light / Regular / Bold + Italics interpolate'}</p>
      <div className="inspector-grid-label"><span>{proofActive ? `PROOF SET — ${proofStats?.glyphCount || 66} GLYPHS` : 'GLYPH SET — 418 OF 420'}</span></div>
      <div className="inspector-grid" role="group" aria-label="Select a glyph">
        {GLYPH_SET.map((char) => (
          <button
            key={char}
            type="button"
            className={glyph === char ? 'is-selected' : ''}
            aria-pressed={glyph === char}
            aria-label={`Inspect ${char}`}
            onClick={() => setGlyph(char)}
          >
            {char}
          </button>
        ))}
      </div>
      <p className="inspector-foot">{proofActive ? '1,000 units per em · generated CFF outlines' : '2,048 units per em · sidebearing grid aligned'}</p>
    </div>
  )
}

export default function ControlDeck() {
  const { show } = useToast()
  const [fontId, setFontId] = useState('kessel')
  const [weight, setWeight] = useState(400)
  const [italic, setItalic] = useState(false)
  const [params, setParams] = useState(() => fontDefaults(FONTS[0]))
  const [previewText, setPreviewText] = useState('Aa Bb Cc Dd')
  const [size, setSize] = useState(96)
  const [canvasTheme, setCanvasTheme] = useState('dark')
  const [outline, setOutline] = useState(false)
  const [metrics, setMetrics] = useState(false)
  const [sidebearings, setSidebearings] = useState(false)
  const [lock, setLock] = useState(true)
  const [glyph, setGlyph] = useState('R')
  const [exportOpen, setExportOpen] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [paramsOpen, setParamsOpen] = useState(false)
  const [liveProof, setLiveProof] = useState(true)
  const [proofFamily, setProofFamily] = useState(null)
  const [proofState, setProofState] = useState('idle')
  const [proofStats, setProofStats] = useState(null)
  const proofAssets = useRef({ face: null, url: null, family: null })
  const proofSequence = useRef(0)

  const font = FONTS.find((entry) => entry.id === fontId) || FONTS[0]
  const style = { weight, italic }
  const proofActive = liveProof && Boolean(proofFamily)
  const displayFamily = proofActive ? `'${proofFamily}', ${font.family}` : font.family
  const displayStyle = proofActive ? { weight: 400, italic: false } : style

  useEffect(() => {
    document.title = 'Studio — Control Deck'
    try {
      const savedParams = window.localStorage.getItem('craydl-params')
      if (savedParams) {
        const saved = JSON.parse(savedParams)
        if (saved.fontId) setFontId(saved.fontId)
        if (saved.weight) setWeight(saved.weight)
        if (typeof saved.italic === 'boolean') setItalic(saved.italic)
        setParams((current) => ({ ...current, ...saved }))
      } else {
        const raw = window.localStorage.getItem('craydl-dna')
        if (raw) {
          const dna = JSON.parse(raw)
          setParams((current) => ({
            ...current,
            serifAxis: dna.tension?.x ?? current.serifAxis,
            contrast: dna.tension?.y ?? current.contrast,
            serifLength: dna.serifLength ?? current.serifLength,
            bracket: dna.bracket ?? current.bracket,
            terminal: dna.terminal ?? current.terminal,
          }))
        }
      }
    } catch { /* no-op */ }
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem('craydl-params', JSON.stringify({ ...params, fontId, weight, italic }))
    } catch { /* no-op */ }
  }, [params, fontId, weight, italic])

  useEffect(() => {
    if (!liveProof) {
      const old = proofAssets.current
      if (old.face) document.fonts.delete(old.face)
      if (old.url) URL.revokeObjectURL(old.url)
      proofAssets.current = { face: null, url: null, family: null }
      setProofFamily(null)
      setProofStats(null)
      setProofState('idle')
      return undefined
    }
    let cancelled = false
    let timer = window.setTimeout(async () => {
      setProofState('rendering')
      try {
        const engine = await import('../engine/proof-font.js')
        if (cancelled) return
        const built = engine.generateProofFont({ ...params, weight, italic })
        const family = `Craydl Live ${proofSequence.current += 1}`
        const loaded = await engine.loadGeneratedFont(built.buffer, family)
        if (cancelled) {
          document.fonts.delete(loaded.face)
          URL.revokeObjectURL(loaded.url)
          return
        }
        const old = proofAssets.current
        if (old.face) document.fonts.delete(old.face)
        if (old.url) URL.revokeObjectURL(old.url)
        proofAssets.current = { face: loaded.face, url: loaded.url, family }
        setProofFamily(family)
        setProofStats(built.checks)
        setProofState('ready')
      } catch {
        if (!cancelled) setProofState('error')
      }
    }, 220)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [liveProof, params, weight, italic])

  useEffect(() => () => {
    const old = proofAssets.current
    if (old.face) document.fonts.delete(old.face)
    if (old.url) URL.revokeObjectURL(old.url)
  }, [])

  const selectFont = (nextFont) => {
    setFontId(nextFont.id)
    setParams(fontDefaults(nextFont))
    setWeight(400)
    setItalic(nextFont.style === 'italic')
  }

  const updateParam = (id, value) => {
    if (id === 'reset' || id === 'undo') {
      setParams(fontDefaults(font))
      setWeight(400)
      setItalic(font.style === 'italic')
      return
    }
    setParams((current) => ({ ...current, [id]: value }))
  }

  const displayWeight = useMemo(() => {
    const adjusted = weight + (Number(params.stem) - 78) * 1.4
    return Math.max(200, Math.min(900, Math.round(adjusted)))
  }, [weight, params.stem])

  const specimenStyle = {
    fontFamily: displayFamily,
    fontWeight: proofActive ? 400 : displayWeight,
    fontStyle: proofActive ? 'normal' : italic ? 'italic' : params.slant > 0 ? `oblique ${params.slant}deg` : 'normal',
    fontStretch: proofActive ? 'normal' : `${params.width}%`,
    letterSpacing: `${params.tracking}em`,
  }

  const canExport = true

  return (
    <div className="studio-shell deck-root">
      <StudioHeader
        breadcrumb={`${font.name} — ${font.desc}`}
        statuses={['ready']}
        actions={(
          <div className="studio-top-actions">
            <span className="studio-saved">Draft saved</span>
            <Button as={Link} to="/studio/build" variant="dark-secondary" size="sm">Build proof</Button>
            <Button variant="light" size="sm" onClick={() => setExportOpen(true)}>
              Export family <Download size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="deck-page">
        <div className="deck-shell">
          <aside className="preset-rail" aria-label="Family presets">
            <p className="eyebrow rail-label">FAMILY — 6 PRESETS</p>
            <div className="preset-list">
              {FONTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`preset-item ${entry.id === font.id ? 'is-active' : ''}`}
                  onClick={() => selectFont(entry)}
                >
                  <span className="preset-num">{entry.num}</span>
                  <span className="preset-copy"><strong>{entry.name}</strong><small>{entry.desc}</small></span>
                </button>
              ))}
            </div>
            <div className="rail-meta">
              <p className="eyebrow">STYLES</p>
              <p>6 per family · 36 total</p>
              <p>1,000 UPM · cap 700</p>
            </div>
            <button type="button" className="rail-new" onClick={() => { selectFont(FONTS[0]); show('New preset started from Kessel.') }}>+ New preset</button>
          </aside>

          <section className="deck-main">
            <div className="deck-toolbar">
              <Segmented
                label="Master style"
                value={String(weight)}
                onChange={(value) => setWeight(Number(value))}
                options={[{ value: '300', label: 'Light' }, { value: '400', label: 'Regular' }, { value: '700', label: 'Bold' }]}
                size="sm"
              />
              <button type="button" className={`toolbar-toggle ${italic ? 'is-on' : ''}`} aria-pressed={italic} onClick={() => setItalic((current) => !current)}>Italic</button>
              <div className="preview-field">
                <label htmlFor="preview-text" className="sr-only">Preview text</label>
                <input id="preview-text" value={previewText} onChange={(event) => setPreviewText(event.target.value)} />
                <span>editable</span>
              </div>
              <div className="toolbar-size">
                <label htmlFor="preview-size" className="sr-only">Preview size</label>
                <input id="preview-size" type="number" min="24" max="180" value={size} onChange={(event) => setSize(Number(event.target.value))} />
                <span>px</span>
              </div>
              <div className="toolbar-theme">
                <Segmented
                  label="Canvas theme"
                  value={canvasTheme}
                  onChange={setCanvasTheme}
                  options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]}
                  size="sm"
                />
              </div>
              <button type="button" className="toolbar-icon" onClick={() => setParamsOpen(true)} aria-label="Open parameters">
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Parameters</span>
              </button>
              <button type="button" className="toolbar-icon" onClick={() => setInspectorOpen(true)} aria-label="Open glyph inspector">
                <Grid3X3 size={16} aria-hidden="true" />
                <span>Inspector</span>
              </button>
            </div>

            <section className={`specimen-canvas ${canvasTheme === 'light' ? 'is-light' : ''}`} aria-labelledby="specimen-label">
              <div className="canvas-head">
                <div className="canvas-label"><span className="eyebrow" id="specimen-label">SPECIMEN — VECTOR CANVAS</span><Link to="/studio/anatomy" className="canvas-anatomy-link">Type anatomy</Link></div>
                <div className="canvas-toggles">
                  <label className="live-proof-control">
                    <Switch checked={liveProof} onChange={setLiveProof} label="Use generated proof font" />
                    <span>Live proof</span>
                    <em className={`live-state is-${proofState}`} aria-live="polite">{proofState === 'ready' ? 'LIVE' : proofState === 'rendering' ? 'RENDERING' : proofState === 'error' ? 'ERROR' : 'STAND-IN'}</em>
                  </label>
                  <label><input type="checkbox" checked={outline} onChange={(event) => setOutline(event.target.checked)} /> Outline</label>
                  <label><input type="checkbox" checked={metrics} onChange={(event) => setMetrics(event.target.checked)} /> Metrics</label>
                  <label><input type="checkbox" checked={sidebearings} onChange={(event) => setSidebearings(event.target.checked)} /> Sidebearings</label>
                </div>
              </div>
              <div className="specimen-stage">
                {metrics ? (
                  <div className="specimen-metrics" aria-hidden="true">
                    <span style={{ top: '8%' }}>ASCENDER 750</span>
                    <span style={{ top: '22%' }}>CAP 700</span>
                    <span style={{ top: '40%' }}>X-HEIGHT 512</span>
                    <span style={{ top: '74%' }}>BASELINE 0</span>
                    <span style={{ top: '90%' }}>DESCENDER −250</span>
                  </div>
                ) : null}
                {sidebearings ? <div className="sidebearings" aria-hidden="true"><i className="left" /><i className="right" /></div> : null}
                <div
                  className={`specimen-text ${outline ? 'is-outline' : ''}`}
                  style={{ ...specimenStyle, fontSize: `min(${Math.min(size, 150)}px, 9vw)` }}
                >
                  {previewText || 'Aa Bb Cc Dd'}
                </div>
              </div>
              <div className="canvas-meta">
                <div><span>UPM</span><strong>1,000</strong></div>
                <div><span>CAP</span><strong>700</strong></div>
                <div><span>X-HEIGHT</span><strong>{proofActive ? Math.round(params.xHeight) : '512'}</strong></div>
                <div><span>ASCENDER</span><strong>750</strong></div>
                <div><span>DESCENDER</span><strong>−250</strong></div>
                <div><span>GLYPHS</span><strong>{proofActive && proofStats ? proofStats.glyphCount : '418'}</strong></div>
                <div><span>KERNING PAIRS</span><strong>{proofActive && proofStats ? proofStats.kernPairs : '1,284'}</strong></div>
              </div>
              <div className="canvas-foot"><span>{proofActive && proofStats ? `LIVE OUTLINES — ${proofStats.totalContours} CONTOURS · ${proofStats.totalPoints.toLocaleString()} POINTS` : 'OUTLINES — NOT A RASTER PREVIEW · 5,268 PATHS'}</span><span>{proofActive && proofStats ? `${proofStats.glyphCount} / ${proofStats.glyphCount} PROOF GLYPHS` : '418 / 420 GLYPHS DRAWN'}</span></div>
            </section>

            <section className="waterfall" aria-label="Waterfall">
              <div className="waterfall-row"><span>72</span><p style={specimenStyle}>{previewText || 'Aa Bb Cc Dd'}</p></div>
              <div className="waterfall-row"><span>36</span><p style={specimenStyle}>The quick brown fox jumps</p></div>
              <div className="waterfall-row"><span>18</span><p style={specimenStyle}>Oat cake chocolate bar jujubes sweet roll</p></div>
              <div className="waterfall-row"><span>12</span><p style={specimenStyle}>{proofActive ? `${font.name} — 1,000 UPM · live proof · ${proofStats?.kernPairs || INJECTED_KERN_PAIRS} kern pairs` : `${font.name} Regular — 1,000 UPM · kerning and hinted TTF included.`}</p></div>
            </section>

            <div className="deck-params-desktop">
              <Parameters params={params} onChange={updateParam} lock={lock} setLock={setLock} />
            </div>
          </section>

          <aside className="inspector-panel" aria-label="Glyph inspector">
            <InspectorContent font={{ ...font, family: displayFamily }} glyph={glyph} setGlyph={setGlyph} style={displayStyle} proofActive={proofActive} proofStats={proofStats} />
          </aside>
        </div>
      </main>

      <Modal open={paramsOpen} onClose={() => setParamsOpen(false)} title="Parameters" eyebrow="14 EDITABLE" dark size="lg" className="mobile-sheet">
        <Parameters params={params} onChange={updateParam} lock={lock} setLock={setLock} />
      </Modal>
      <Modal open={inspectorOpen} onClose={() => setInspectorOpen(false)} title="Glyph inspector" eyebrow="U+0052 · R" dark size="lg" className="mobile-sheet">
        <InspectorContent font={{ ...font, family: displayFamily }} glyph={glyph} setGlyph={setGlyph} style={displayStyle} />
      </Modal>
      <ExportGuard
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        source="owned"
        onExport={() => show(canExport ? 'Export queued for Kessel — static OTF, TTF, WOFF2 (demo).' : 'QA must pass before export.')}
      />
    </div>
  )
}
