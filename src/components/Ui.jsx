import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) window.clearTimeout(timer)
    timers.current.delete(id)
  }, [])

  const show = useCallback((message, options = {}) => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((current) => [...current, { id, message }])
    const timer = window.setTimeout(() => dismiss(id), options.duration ?? 4200)
    timers.current.set(id, timer)
  }, [dismiss])

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
  }, [])

  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div className="toast" key={toast.id} role="status">
            <span>{toast.message}</span>
            <button type="button" className="toast-close" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

export function Button({ as: Tag = 'button', variant = 'primary', size = 'md', className = '', children, ...props }) {
  return (
    <Tag className={`btn btn-${variant} btn-${size} ${className}`.trim()} {...props}>
      {children}
    </Tag>
  )
}

export function IconButton({ label, variant = 'outline', className = '', children, ...props }) {
  return (
    <button type="button" className={`icon-btn icon-btn-${variant} ${className}`.trim()} aria-label={label} {...props}>
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Small primitives                                                    */
/* ------------------------------------------------------------------ */

export function Wordmark({ as: Tag = 'span', className = '', children = 'Craydl' }) {
  return <Tag className={`wordmark ${className}`.trim()}>{children}</Tag>
}

export function Eyebrow({ children, className = '' }) {
  return <p className={`eyebrow ${className}`.trim()}>{children}</p>
}

export function Status({ tone = 'neutral', children }) {
  return <span className={`status status-${tone}`}><span className="status-dot" aria-hidden="true" />{children}</span>
}

export function Meter({ value, max = 100, label, className = '' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`meter ${className}`.trim()}>
      {label ? <div className="meter-label">{label}</div> : null}
      <div className="meter-track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label || 'Progress'}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function Segmented({ label, options, value, onChange, className = '', size = 'md' }) {
  return (
    <div className={`segmented segmented-${size} ${className}`.trim()} role="group" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          className={`segmented-item ${value === option.value ? 'is-active' : ''}`}
          aria-pressed={value === option.value}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
            event.preventDefault()
            const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
            const nextIndex = (index + direction + options.length) % options.length
            onChange(options[nextIndex].value)
            const buttons = event.currentTarget.parentElement?.querySelectorAll('button')
            buttons?.[nextIndex]?.focus()
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function FieldShell({ label, htmlFor, hint, error, children, className = '', optional }) {
  return (
    <div className={`field ${error ? 'field-error' : ''} ${className}`.trim()}>
      <div className="field-head">
        <label htmlFor={htmlFor}>{label}</label>
        {optional ? <span className="field-optional">{optional}</span> : null}
      </div>
      {children}
      {error ? <p className="field-message field-message-error" id={`${htmlFor}-error`}>{error}</p> : null}
      {!error && hint ? <p className="field-message" id={`${htmlFor}-hint`}>{hint}</p> : null}
    </div>
  )
}

export function NumberStepper({ id, label, value, onChange, min, max, step = 1, unit, decimals = 0 }) {
  const clamp = (next) => Math.min(max, Math.max(min, Number(next.toFixed(decimals))))
  return (
    <div className="number-stepper">
      <button type="button" onClick={() => onChange(clamp(value - step))} aria-label={`Decrease ${label}`}>−</button>
      <input
        id={id}
        type="number"
        value={Number(value.toFixed(decimals))}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const next = Number(event.target.value)
          if (!Number.isNaN(next)) onChange(clamp(next))
        }}
        aria-label={label}
      />
      {unit ? <span className="number-unit">{unit}</span> : null}
      <button type="button" onClick={() => onChange(clamp(value + step))} aria-label={`Increase ${label}`}>+</button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Modal + drawer                                                      */
/* ------------------------------------------------------------------ */

function useDialogFocus(open, onClose, panelRef) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusFirst = window.setTimeout(() => {
      const focusable = panelRef.current?.querySelector(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      focusable?.focus()
    }, 20)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = Array.from(
        panelRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null)
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusFirst)
      document.body.style.overflow = previousOverflow
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [open, panelRef])
}

export function Modal({ open, onClose, title, eyebrow, children, footer, dark = false, size = 'md', className = '' }) {
  const panelRef = useRef(null)
  useDialogFocus(open, onClose, panelRef)

  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div
        className={`modal modal-${size} ${dark ? 'modal-dark' : ''} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={panelRef}
      >
        <div className="modal-head">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2 id="modal-title">{title}</h2>
          </div>
          <IconButton label="Close dialog" variant={dark ? 'dark-ghost' : 'ghost'} onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, title, children, footer, side = 'right' }) {
  const panelRef = useRef(null)
  useDialogFocus(open, onClose, panelRef)
  if (!open) return null
  return createPortal(
    <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className={`drawer drawer-${side}`} role="dialog" aria-modal="true" aria-labelledby="drawer-title" ref={panelRef}>
        <div className="drawer-head">
          <h2 id="drawer-title">{title}</h2>
          <IconButton label="Close" variant="ghost" onClick={onClose}><X size={18} aria-hidden="true" /></IconButton>
        </div>
        <div className="drawer-body">{children}</div>
        {footer ? <div className="drawer-foot">{footer}</div> : null}
      </aside>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Toggle                                                             */
/* ------------------------------------------------------------------ */

export function Switch({ checked, onChange, label, id }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
      aria-label={label}
    >
      <span className="switch-thumb" aria-hidden="true" />
    </button>
  )
}
