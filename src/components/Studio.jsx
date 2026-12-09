import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Download, Lock, RotateCcw, Settings as SettingsIcon, Store, Unlock, X } from 'lucide-react'
import { Button, IconButton, Modal } from './Ui.jsx'
import { FontPeek } from './FontPeek.jsx'
import { PRICE } from '../data'

export function StudioHeader({ breadcrumb, statuses = ['draft'], actions, backTo, hideWordmark = false }) {
  return (
    <header className="studio-topbar">
      <div className="studio-topbar-left">
        {backTo ? (
          <Link to={backTo} className="studio-back" aria-label="Back">
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        ) : null}
        {hideWordmark ? null : (
          <Link to="/" className="studio-wordmark" aria-label="Craydl Studio home">
            <strong>Craydl</strong> <span>Studio</span>
          </Link>
        )}
        {breadcrumb ? <span className="studio-breadcrumb">{breadcrumb}</span> : null}
      </div>
      <div className="studio-topbar-right">
        {actions}
      </div>
    </header>
  )
}

export function StudioLinkBar() {
  return (
    <div className="studio-linkbar">
      <span className="studio-linkbar-title">Craydl</span>
      <Link className="is-primary" to="/studio">Type Lab</Link>
      <Link className="is-secondary" to="/projects">Projects</Link>
      <span className="studio-linkbar-divider" aria-hidden="true" />
      <Link className="is-secondary" to="/storefront"><Store size={10} aria-hidden="true" /> Storefront</Link>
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
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End"
      onFocus={() => setFocused(true)}
      onBlur={() => { setFocused(false); commit(draft) }}
      onChange={(event) => { setDraft(event.target.value); if (event.target.value !== '') commit(event.target.value) }}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }}
    />
  )
}

export function ParamRow({ param, value, onChange, disabled = false, locked = false, onToggleLock }) {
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
    // Job 5 (Pryzm rows): label left, value spans the value+slider columns.
    return (
      <div className={`param-row param-row-select ${locked ? 'is-locked' : ''}`}>
        <label className="param-label" htmlFor={`param-${param.id}`} title={param.help || undefined}>{param.label}</label>
        <select id={`param-${param.id}`} className="studio-select param-select-value" value={value} onChange={(event) => onChange(param.id, event.target.value)} disabled={disabled}>
          {(param.options || [['auto', 'auto'], ['pairs', 'pairs'], ['off', 'off']]).map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
        </select>
        <span className="param-row-actions">{lockButton}</span>
      </div>
    )
  }
  const onRowKeyDown = (event) => {
    if (event.target !== event.currentTarget) return
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1
    const step = Number(param.step) * (event.shiftKey ? 10 : 1)
    onChange(param.id, Math.min(param.max, Math.max(param.min, Number((Number(value) + direction * step).toFixed(3)))))
  }
  // Job 5 (Pryzm rows): label | value box | slider | reset+lock, one row.
  // The -/+ steppers are gone (Pryzm has none); slider, number input and
  // keyboard arrows on the row still adjust the value.
  return (
    <div className={`param-row ${locked ? 'is-locked' : ''}`} tabIndex={disabled ? -1 : 0} onKeyDown={onRowKeyDown} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown">
      <label className="param-label" htmlFor={`param-${param.id}`}>{param.label}</label>
      <span className="param-value">
        <NumberInput param={param} value={value} onChange={onChange} />
        {param.unit ? <small className="param-unit">{param.unit}</small> : null}
      </span>
      <input
        id={`param-${param.id}`}
        className="param-slider"
        type="range"
        min={param.min}
        max={param.max}
        step={param.step}
        value={value}
        disabled={disabled}
        aria-label={param.label}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End"
        onChange={(event) => onChange(param.id, Number(event.target.value))}
      />
      <span className="param-row-actions">
        {Number(value) !== Number(param.value) ? <button type="button" className="param-reset" aria-label={`Reset ${param.label}`} onClick={() => onChange(param.id, param.value)}><RotateCcw size={9} aria-hidden="true" /></button> : <span className="param-reset-placeholder" aria-hidden="true" />}
        {lockButton}
      </span>
    </div>
  )
}

export function ExportGuard({ open, onClose, source = 'owned', onExport }) {
  const [confirmed, setConfirmed] = React.useState(false)
  const imported = source === 'imported'
  React.useEffect(() => { if (open) setConfirmed(false) }, [open, source])
  return (
    <Modal open={open} onClose={onClose} title="Export proof font">
      <div className="export-guard">
        <p>This is a proof build. It has 65 characters and a basic kern table; it is not a release-ready production font.</p>
        <p>{imported ? 'The imported source is preview-only and may not be exported.' : `The export contains the current Craydl project, built from an OFL base. Keep the base attribution: ${PRICE}.`}</p>
        <label className="export-guard-confirm">
          <input type="checkbox" checked={confirmed} disabled={imported} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>I understand this is a proof and not a release.</span>
        </label>
        <div className="export-guard-actions">
          <Button variant="dark-secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="light" size="sm" disabled={!confirmed || imported} onClick={() => { if (confirmed && !imported) onExport?.() }}>Download proof <Download size={13} aria-hidden="true" /></Button>
        </div>
      </div>
    </Modal>
  )
}
