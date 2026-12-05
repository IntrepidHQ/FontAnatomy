import React, { useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Download,
  Droplets,
  Grid2X2,
  Plus,
  Stamp,
  Type,
  Wand2,
  Zap,
} from 'lucide-react'
import {
  DRY_INK_PARAMS,
  EFFECT_DEFS,
  FONTS,
} from '../data'
import {
  Button,
  Segmented,
  Switch,
  useToast,
} from '../components/Ui.jsx'
import {
  ExportGuard,
  StudioHeader,
  StudioLinkBar,
} from '../components/Studio.jsx'
import EffectCanvas from '../components/EffectCanvas.jsx'

const EFFECT_ICONS = {
  glitch: Zap,
  pixel: Grid2X2,
  stamp: Stamp,
  dryInk: Droplets,
  letterpress: Type,
}

function EffectIcon({ id }) {
  const Icon = EFFECT_ICONS[id] || Wand2
  return <Icon size={14} aria-hidden="true" />
}

function pointsFor(effects, lite) {
  const extra = effects.reduce((sum, effect) => {
    if (!effect.enabled) return sum
    return sum + effect.intensity * (effect.id === 'dryInk' ? 2500 : 1100)
  }, 0)
  return Math.round(3412 + extra * (lite ? 0.45 : 1))
}

function sizeFor(effects, lite) {
  const extra = effects.reduce((sum, effect) => {
    if (!effect.enabled) return sum
    return sum + effect.intensity * (effect.id === 'dryInk' ? 92 : 28)
  }, 0)
  return Math.round(188 + extra * (lite ? 0.55 : 1))
}

export default function Effects() {
  const { show } = useToast()
  const [source, setSource] = useState('owned')
  const [importedName, setImportedName] = useState('Neue Haas Grotesk (local file, OFL 1.1)')
  const [importError, setImportError] = useState('')
  const [effects, setEffects] = useState(() => EFFECT_DEFS.map((effect) => ({ ...effect, enabled: effect.id === 'dryInk' })))
  const [selectedId, setSelectedId] = useState('dryInk')
  const [dryInkParams, setDryInkParams] = useState(() => Object.fromEntries(DRY_INK_PARAMS.map((param) => [param.id, param.value])))
  const [seed, setSeed] = useState(4417)
  const [previewMode, setPreviewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth > 900 ? 'side' : 'after'))
  const [scope, setScope] = useState('proof')
  const [applyTo, setApplyTo] = useState('all')
  const [lite, setLite] = useState(false)
  const [guardOpen, setGuardOpen] = useState(false)
  const [stackOpen, setStackOpen] = useState(true)
  const dropRef = useRef(null)

  const selected = effects.find((effect) => effect.id === selectedId) || effects[0]
  const points = pointsFor(effects, lite)
  const fileSize = sizeFor(effects, lite)
  const enabledCount = effects.filter((effect) => effect.enabled).length
  const afterLabel = effects.find((effect) => effect.enabled)?.name || 'SOURCE'
  const font = { cssFamily: FONTS[0].family.replace(/'/g, ''), weight: 400 }
  const isImported = source === 'imported'

  const toggleEffect = (id, enabled) => {
    setEffects((current) => current.map((effect) => (effect.id === id ? { ...effect, enabled } : effect)))
    setSelectedId(id)
  }

  const updateIntensity = (id, intensity) => {
    setEffects((current) => current.map((effect) => (effect.id === id ? { ...effect, intensity } : effect)))
  }

  const moveEffect = (id, direction) => {
    setEffects((current) => {
      const index = current.findIndex((effect) => effect.id === id)
      const nextIndex = index + direction
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current
      const next = [...current]
      const [entry] = next.splice(index, 1)
      next.splice(nextIndex, 0, entry)
      return next
    })
  }

  const newSeed = () => {
    const next = Math.floor(1000 + Math.random() * 8999)
    setSeed(next)
    setEffects((current) => current.map((effect) => ({ ...effect, seed: next })))
  }

  const handleFile = (file) => {
    if (!file) return
    if (!/\.(otf|ttf|woff2)$/i.test(file.name)) {
      setImportError(`${file.name} — unsupported file. Use OTF, TTF, or WOFF2.`)
      return
    }
    setImportError('')
    setSource('imported')
    setImportedName(`${file.name} (local file, OFL 1.1)`)
    show(`${file.name} loaded as an imported source for preview.`)
  }

  const selectedParams = useMemo(() => DRY_INK_PARAMS.map((param) => ({
    ...param,
    value: dryInkParams[param.id],
  })), [dryInkParams])

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Kessel / Effects Lab"
        statuses={['failed']}
        actions={(
          <div className="studio-top-actions">
            <span className="proof-pill">PROOF SET · A–Z, 0–9</span>
            <Button variant="light" size="sm" onClick={() => setGuardOpen(true)}>
              Export static font <Download size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="effects-page">
        <div className="effects-fx-banner"><span>NEW FONT FX</span><p>Squeeze X/Y, Bloat and Extrude now live in Base → FX and Type Bench → Glyph FX.</p><a className="text-link" href="/studio/remix">Open Font FX</a></div>
        <div className="effects-grid">
          <aside className="effects-left">
            <section className="effects-panel source-card" aria-labelledby="source-title">
              <p className="eyebrow" id="source-title">SOURCE</p>
              <h2>{source === 'owned' ? 'Kessel Regular' : 'Imported source'}</h2>
              <p className={isImported ? 'license-line is-blocked' : 'license-line'}>
                {isImported ? 'Imported source — preview only' : 'Craydl-owned — commercial export allowed'}
              </p>
              <div className="source-meta"><span>{isImported ? 'Local file · OFL 1.1' : 'TrueType outlines · UPM 1,000'}</span><button type="button" className="text-link" onClick={() => window.alert('License text is not bundled in this prototype.')}>View license</button></div>
              {isImported ? (
                <button type="button" className="text-link source-reset" onClick={() => { setSource('owned'); setImportError('') }}>
                  Use Craydl source instead
                </button>
              ) : null}
            </section>

            <section className="effects-panel import-card" aria-labelledby="import-title">
              <p className="eyebrow" id="import-title">IMPORT A SOURCE</p>
              <div
                ref={dropRef}
                className="drop-zone"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  handleFile(event.dataTransfer.files?.[0])
                }}
              >
                <span>Drop OTF / TTF / WOFF2</span>
                <small>or choose a file · installed fonts if Local Font Access exists</small>
                <label className="drop-file-label" htmlFor="font-file">Choose file</label>
                <input
                  id="font-file"
                  type="file"
                  accept=".otf,.ttf,.woff2"
                  onChange={(event) => handleFile(event.target.files?.[0])}
                />
              </div>
              <div className="import-buttons">
                <Button variant="dark-secondary" size="sm" onClick={() => document.getElementById('font-file')?.click()}>Choose file</Button>
                <Button variant="dark-secondary" size="sm" onClick={() => { setSource('imported'); setImportedName('Neue Haas Grotesk (installed font, OFL 1.1)'); setImportError('') }}>Installed font</Button>
              </div>
              {importError ? <p className="import-error">{importError}</p> : null}
            </section>

            <section className="effects-panel scope-card" aria-labelledby="scope-title">
              <p className="eyebrow" id="scope-title">GLYPH-SET SCOPE</p>
              <label className={`scope-option ${scope === 'proof' ? 'is-selected' : ''}`}>
                <input type="radio" name="scope" checked={scope === 'proof'} onChange={() => setScope('proof')} />
                <span className="radio-dot" aria-hidden="true" />
                <span><strong>Proof set — A–Z, 0–9</strong><small>36 glyphs · one preset · same QA as a full font</small></span>
              </label>
              <label className={`scope-option ${scope === 'full' ? 'is-selected' : ''}`}>
                <input type="radio" name="scope" checked={scope === 'full'} onChange={() => setScope('full')} />
                <span className="radio-dot" aria-hidden="true" />
                <span><strong>Full character set</strong><small>418 glyphs · runs the whole library</small></span>
              </label>
              <div className="proof-status">
                <div className="proof-status-head"><span className="eyebrow">PROOF STATUS</span><strong className="is-failed">QA failed</strong></div>
                <p>A proof never runs the full library silently. Promote when the proof passes.</p>
                <Button variant="dark-secondary" size="sm" disabled title="QA failed — fix warnings before promotion" className="promote-button">Promote to full set</Button>
              </div>
            </section>
          </aside>

          <section className="effects-center">
            <div className="before-after-toolbar">
              <Segmented
                label="Preview mode"
                value={previewMode}
                onChange={setPreviewMode}
                options={[{ value: 'before', label: 'Before' }, { value: 'after', label: 'After' }, { value: 'side', label: 'Side by side' }]}
                size="sm"
              />
              <span className="preview-claim">PREVIEW IS VECTOR OUTLINES — NOT A FILTER</span>
              <span className="preview-zoom">100%</span>
            </div>
            <div className={`effect-preview effect-preview-${previewMode}`}>
              {previewMode !== 'after' ? (
                <div className="preview-pane">
                  <div className="preview-pane-head"><span>BEFORE — SOURCE OUTLINES</span><span>3,412 PTS</span></div>
                  <EffectCanvas mode="before" font={font} text="Rg" effects={effects} dryInkParams={dryInkParams} label="Rg source outlines before effects" />
                </div>
              ) : null}
              {previewMode !== 'before' ? (
                <div className="preview-pane">
                  <div className="preview-pane-head"><span>AFTER — {afterLabel}</span><span>{points.toLocaleString()} PTS</span></div>
                  <div className="preview-relative">
                    <EffectCanvas mode="after" font={font} text="Rg" effects={effects} dryInkParams={dryInkParams} label={`Rg with ${afterLabel} effects`} />
                    <div className="zoom-inset" aria-hidden="true">
                      <span>R</span>
                      <small>400% · WORN EDGE</small>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="preview-caption">
              <span>{enabledCount} effect{enabledCount === 1 ? '' : 's'} on · seed {seed}</span>
              <span>Static outlines only · no variable version</span>
            </div>
          </section>

          <aside className="effects-right">
            <section className="effects-panel stack-card" aria-labelledby="stack-title">
              <div className="stack-head">
                <div><p className="eyebrow" id="stack-title">EFFECT STACK</p><span>NON-DESTRUCTIVE</span></div>
                <button type="button" className="stack-collapse" onClick={() => setStackOpen((current) => !current)} aria-expanded={stackOpen} aria-label={stackOpen ? 'Collapse effect stack' : 'Expand effect stack'}>
                  {stackOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              </div>
              {stackOpen ? (
                <div className="effect-list">
                  {effects.map((effect, index) => (
                    <div className={`effect-row ${selectedId === effect.id ? 'is-selected' : ''} ${effect.enabled ? 'is-enabled' : ''}`} key={effect.id}>
                      <Switch checked={effect.enabled} onChange={(next) => toggleEffect(effect.id, next)} label={`Toggle ${effect.name}`} />
                      <button type="button" className="effect-name" onClick={() => setSelectedId(effect.id)}>
                        <EffectIcon id={effect.id} /> {effect.name}
                      </button>
                      <span className="effect-meta"><span className="effect-intensity">{effect.intensity.toFixed(2)}</span><span className="effect-seed">seed {effect.seed}</span></span>
                      <div className="effect-actions">
                        <button type="button" onClick={() => moveEffect(effect.id, -1)} disabled={index === 0} aria-label={`Move ${effect.name} up`}><ChevronUp size={12} /></button>
                        <button type="button" onClick={() => moveEffect(effect.id, 1)} disabled={index === effects.length - 1} aria-label={`Move ${effect.name} down`}><ChevronDown size={12} /></button>
                        <button type="button" onClick={() => updateIntensity(effect.id, Math.max(0, effect.intensity - 0.05))} aria-label={`Decrease ${effect.name} intensity`}>−</button>
                        <button type="button" onClick={() => updateIntensity(effect.id, Math.min(1, effect.intensity + 0.05))} aria-label={`Increase ${effect.name} intensity`}>+</button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="seed-row">
                <span className="eyebrow">SEED</span>
                <input aria-label="Effect seed" value={seed} onChange={(event) => {
                  const next = Number(event.target.value.replace(/\D/g, '')) || 0
                  setSeed(next)
                  setEffects((current) => current.map((effect) => ({ ...effect, seed: next })))
                }} inputMode="numeric" />
                <span>reproducible</span>
                <button type="button" className="text-link" onClick={newSeed}>New seed</button>
              </div>
              <div className="apply-row">
                <span className="eyebrow">APPLY TO</span>
                <Segmented
                  label="Apply effects to"
                  value={applyTo}
                  onChange={setApplyTo}
                  options={[{ value: 'all', label: 'All glyphs' }, { value: 'selected', label: 'Selected 1' }]}
                  size="sm"
                />
              </div>
              <p className="override-note">Per-glyph override: 1 glyph diverges — marked • in the grid.</p>
            </section>

            <section className="effects-panel params-card" aria-labelledby="effect-params-title">
              <div className="effect-params-head">
                <div><p className="eyebrow" id="effect-params-title">{selected.name.toUpperCase()} — PARAMETERS</p><span>STATIC OUTLINES ONLY · NO VARIABLE VERSION</span></div>
              </div>
              {selected.id === 'dryInk' ? (
                <div className="effect-params-grid">
                  {selectedParams.map((param) => (
                    <div className="effect-param" key={param.id}>
                      <div className="effect-param-head"><label htmlFor={`fx-${param.id}`}>{param.label}</label><output htmlFor={`fx-${param.id}`}>{param.value.toFixed(2)}{param.unit ? ` ${param.unit}` : ''}</output></div>
                      <input
                        id={`fx-${param.id}`}
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={param.value}
                        onChange={(event) => setDryInkParams((current) => ({ ...current, [param.id]: Number(event.target.value) }))}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="effect-params-grid">
                  <div className="effect-param">
                    <div className="effect-param-head"><label htmlFor="fx-intensity">Intensity</label><output htmlFor="fx-intensity">{selected.intensity.toFixed(2)}</output></div>
                    <input id="fx-intensity" type="range" min="0" max="1" step="0.01" value={selected.intensity} onChange={(event) => updateIntensity(selected.id, Number(event.target.value))} />
                  </div>
                  <p className="effect-params-note">This prototype exposes the effect intensity and seed. The production pass renders the same effect once, in Python, so the proof and the shipped font cannot drift.</p>
                </div>
              )}
            </section>

            <section className="effects-panel budgets-card" aria-labelledby="budgets-title">
              <p className="eyebrow" id="budgets-title">BUDGETS & QA</p>
              <div className="budget-row"><div><span>OUTLINE POINTS</span><strong>{points.toLocaleString()} / 8,000</strong></div><div className="budget-bar"><i style={{ width: `${Math.min(100, (points / 8000) * 100)}%` }} /></div></div>
              <div className="budget-row"><div><span>WOFF2 SIZE</span><strong>{fileSize} KB / 250 KB</strong></div><div className="budget-bar"><i style={{ width: `${Math.min(100, (fileSize / 250) * 100)}%` }} /></div></div>
              <div className="lite-row">
                <div><span>Lite</span><small>drops effect metadata</small></div>
                <Switch checked={lite} onChange={setLite} label="Lite effect export" />
              </div>
              <div className="qa-line"><span className="qa-warning">!</span><span>QA failed — 2 warnings · fontbakery / OTS</span><button type="button" className="text-link" onClick={() => window.alert('Proof PDF generation is not wired in this prototype.')}>Proof PDF</button></div>
              <p className="budget-note">RGB split is specimen/export only — not an installable single-color font.</p>
            </section>
          </aside>
        </div>
      </main>
      <ExportGuard
        open={guardOpen}
        onClose={() => setGuardOpen(false)}
        source={isImported ? 'imported' : 'owned'}
        onExport={() => show(isImported ? 'Export for sale queued (demo). The licence confirmation is recorded in this prototype.' : 'Export static font queued (demo). QA remains failed until human review.')}
      />
    </div>
  )
}
