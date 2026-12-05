import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Asterisk, ChevronDown, Compass, Download, GitMerge, Image, LayoutTemplate, Lock, PenTool, Play, Ruler, Scan, Settings as SettingsIcon, SlidersHorizontal, Sparkles, Store, Unlock, X } from 'lucide-react'
import { Button, IconButton, Modal } from './Ui.jsx'
import { FontPeek } from './FontPeek.jsx'
import { PRICE } from '../data'

export function StudioHeader({ breadcrumb, statuses = ['draft'], actions, backTo }) {
  return (
    <header className="studio-topbar">
      <div className="studio-topbar-left">
        {backTo ? (
          <Link to={backTo} className="studio-back" aria-label="Back">
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        ) : null}
        <Link to="/" className="studio-wordmark" aria-label="Craydl Studio home">
          <strong>Craydl</strong> <span>Studio</span>
        </Link>
        {breadcrumb ? <span className="studio-breadcrumb">{breadcrumb}</span> : null}
      </div>
      <div className="studio-topbar-right">
        <div className="studio-statuses" aria-label="Build status">
          {[
            ['draft', 'DRAFT'],
            ['ready', 'READY'],
            ['building', 'BUILDING'],
            ['failed', 'QA FAILED'],
          ].map(([id, label]) => (
            <span key={id} className={`studio-status ${statuses.includes(id) ? `is-${id}` : ''}`}>
              <span aria-hidden="true">{id === 'failed' ? '!' : '·'}</span> {label}
            </span>
          ))}
        </div>
        {actions}
      </div>
    </header>
  )
}

export function StudioLinkBar() {
  const location = useLocation()
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const advancedRef = useRef(null)
  const advancedRoutes = ['/studio/merge', '/studio/bench', '/studio/motion', '/studio/effects', '/studio/anatomy', '/studio/original']
  const isAdvanced = advancedRoutes.some((route) => location.pathname.startsWith(route))

  useEffect(() => {
    setAdvancedOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!advancedOpen) return undefined
    const close = (event) => {
      if (!advancedRef.current?.contains(event.target)) setAdvancedOpen(false)
    }
    const escape = (event) => { if (event.key === 'Escape') setAdvancedOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [advancedOpen])

  return (
    <div className="studio-linkbar">
      <span className="studio-linkbar-title">Type Lab</span>
      <Link className="is-primary" to="/studio/remix"><PenTool size={11} aria-hidden="true" /> Base</Link>
      <Link className="is-primary" to="/studio/brief"><Compass size={11} aria-hidden="true" /> Brief</Link>
      <Link className="is-primary" to="/studio/preview"><Image size={11} aria-hidden="true" /> Preview</Link>
      <Link className="is-primary" to="/studio/canvas"><LayoutTemplate size={11} aria-hidden="true" /> Canvas</Link>
      <Link className="is-primary" to="/studio/build"><Download size={11} aria-hidden="true" /> Export</Link>
      <div className={`studio-advanced ${advancedOpen ? 'is-open' : ''} ${isAdvanced ? 'is-current' : ''}`} ref={advancedRef}>
        <button type="button" className="studio-advanced-trigger" aria-expanded={advancedOpen} aria-haspopup="menu" onClick={() => setAdvancedOpen((value) => !value)}>
          Advanced <ChevronDown size={11} aria-hidden="true" />
        </button>
        {advancedOpen ? (
          <div className="studio-advanced-menu" role="menu" aria-label="Advanced tools">
            <Link role="menuitem" to="/studio/merge"><GitMerge size={12} aria-hidden="true" /> Merge <small>Two parents</small></Link>
            <Link role="menuitem" to="/studio/bench"><Ruler size={12} aria-hidden="true" /> Bench <small>Point editor</small></Link>
            <Link role="menuitem" to="/studio/motion"><Play size={12} aria-hidden="true" /> Motion <small>Effect lab</small></Link>
            <Link role="menuitem" to="/studio/effects"><Sparkles size={12} aria-hidden="true" /> Effects <small>Legacy lab</small></Link>
            <Link role="menuitem" to="/studio/anatomy"><Scan size={12} aria-hidden="true" /> Anatomy <small>Vocabulary</small></Link>
            <Link role="menuitem" to="/studio/original"><Asterisk size={12} aria-hidden="true" /> Original <small>Aperture proof</small></Link>
          </div>
        ) : null}
      </div>
      <span className="studio-linkbar-divider" aria-hidden="true" />
      <Link className="is-secondary" to="/storefront"><Store size={10} aria-hidden="true" /> Storefront</Link>
      <Link className="is-secondary" to="/studio/custom"><SlidersHorizontal size={10} aria-hidden="true" /> Custom</Link>
      <Link className="is-secondary" to="/studio/settings"><SettingsIcon size={10} aria-hidden="true" /> Settings</Link>
      <FontPeek />
    </div>
  )
}

function NumberInput({ param, value, onChange }) {
  const [draft, setDraft] = React.useState(String(value))
  const [focused, setFocused] = React.useState(false)
  React.useEffect(() => { if (!focused) setDraft(String(value)) }, [value, focused])
  const commit = (next) => {
    const number = Number(next)
    if (Number.isFinite(number)) onChange(param.id, Math.min(param.max, Math.max(param.min, number)))
  }
  return (
    <input
      className="param-number"
      type="number"
      min={param.min}
      max={param.max}
      step={param.step}
      value={draft}
      aria-label={`${param.label} value`}
      onFocus={() => setFocused(true)}
      onBlur={() => { setFocused(false); commit(draft) }}
      onChange={(event) => { setDraft(event.target.value); if (event.target.value !== '') commit(event.target.value) }}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }}
    />
  )
}

// Memoized: a slider tick re-renders only the row being dragged, not all
// 23 rows — the rows are otherwise identical across ticks.
export const ParamRow = React.memo(function ParamRow({ param, value, onChange, disabled = false, locked = false, onToggleLock }) {
  const lockButton = onToggleLock ? (
    <button
      type="button"
      className={`param-lock ${locked ? 'is-locked' : ''}`}
      aria-label={`${locked ? 'Unlock' : 'Lock'} ${param.label} for randomisation`}
      aria-pressed={locked}
      title={`${locked ? 'Unlock' : 'Lock'} ${param.label} when randomising`}
      onClick={() => onToggleLock(param.id)}
    >
      {locked ? <Lock size={11} aria-hidden="true" /> : <Unlock size={11} aria-hidden="true" />}
    </button>
  ) : null
  if (param.type === 'select') {
    return (
      <div className={`param-row ${locked ? 'is-locked' : ''}`}>
        <div className="param-row-head">
          <label htmlFor={`param-${param.id}`} title={param.help || undefined}>{param.label}</label>
          {lockButton}
        </div>
        <select
          id={`param-${param.id}`}
          className="studio-select"
          value={value}
          onChange={(event) => onChange(param.id, event.target.value)}
        >
          {(param.options || [['auto', 'auto'], ['pairs', 'pairs'], ['off', 'off']]).map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
        </select>
      </div>
    )
  }
  const shown = Number(value).toFixed(param.decimals ?? 0)
  return (
    <div className={`param-row ${locked ? 'is-locked' : ''}`}>
      <div className="param-row-head">
        <label htmlFor={`param-${param.id}`}>{param.label}</label>
        <span className="param-row-side">
          <NumberInput param={param} value={value} onChange={onChange} />
          {param.unit ? <small className="param-unit">{param.unit}</small> : null}
          {lockButton}
        </span>
      </div>
      <div className="param-track">
        <input
          id={`param-${param.id}`}
          type="range"
          min={param.min}
          max={param.max}
          step={param.step}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(param.id, Number(event.target.value))}
          aria-valuetext={`${shown}${param.unit ? ` ${param.unit}` : ''}`}
        />
        <button
          type="button"
          className="param-step"
          aria-label={`Decrease ${param.label}`}
          onClick={() => onChange(param.id, Math.max(param.min, Number((Number(value) - param.step).toFixed(3))))}
        >−</button>
        <button
          type="button"
          className="param-step"
          aria-label={`Increase ${param.label}`}
          onClick={() => onChange(param.id, Math.min(param.max, Number((Number(value) + param.step).toFixed(3))))}
        >+</button>
      </div>
    </div>
  )
})

export function ExportGuard({ open, onClose, source = 'owned', onExport }) {
  const [confirmed, setConfirmed] = React.useState(false)
  const imported = source === 'imported'
  React.useEffect(() => { if (open) setConfirmed(false) }, [open, source])

  return (
    <Modal
      open={open}
      onClose={onClose}
      dark
      eyebrow={imported ? 'STATE B — IMPORTED SOURCE' : 'STATE A — CRAYDL-OWNED SOURCE'}
      title={imported ? 'Export blocked' : 'Export static font'}
      footer={(
        <div className="guard-actions">
          <Button variant="dark-secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="light"
            disabled={imported && !confirmed}
            onClick={() => {
              onExport?.()
              onClose()
            }}
          >
            {imported ? 'Export for sale' : 'Export'}
          </Button>
        </div>
      )}
    >
      {imported ? (
        <>
          <p className="guard-source">Imported source — Neue Haas Grotesk (local file, OFL 1.1)</p>
          <p className="guard-copy">Preview and personal use are allowed. Export for sale or distribution stays blocked until you confirm the license permits modification and commercial redistribution.</p>
          <div className="guard-note">
            <strong>Reserved Font Name</strong>
            <p>OFL 1.1 keeps the original name reserved. Rename the output before distributing it.</p>
          </div>
          <label className="guard-check">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
            <span>I confirm this license permits modification and commercial redistribution.</span>
          </label>
          <div className="guard-links"><button type="button" className="text-link" onClick={() => window.alert('License text is not bundled in this prototype.')}>View license</button></div>
          <p className="guard-record">Confirmation is recorded with this export.</p>
        </>
      ) : (
        <>
          <p className="guard-source">Kessel Regular — Craydl-owned source</p>
          <p className="guard-copy">Commercial export is not approved yet. Static OTF proof only; production family QA is pending.</p>
          <div className="guard-note guard-note-warning">
            <strong>QA failed — 2 warnings</strong>
            <p>A font is not sellable until human review.</p>
          </div>
          <div className="guard-proof-row"><span>Proof PDF</span><Button variant="dark-secondary" size="sm" onClick={() => window.alert('Proof PDF generation is not wired in this prototype.')}>Generate proof</Button></div>
        </>
      )}
    </Modal>
  )
}

export function StudioPageHeading({ kicker, title, description, aside }) {
  return (
    <div className="studio-page-heading">
      <div>
        <p className="eyebrow">{kicker}</p>
        <h1>{title}</h1>
        {description ? <p className="studio-page-description">{description}</p> : null}
      </div>
      {aside}
    </div>
  )
}

export function StudioFooterNote({ children }) {
  return <p className="studio-footer-note">{children}</p>
}
