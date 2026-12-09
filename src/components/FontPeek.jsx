import React, { useEffect, useRef, useState } from 'react'
import { Grip, Minus, X } from 'lucide-react'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function FontPeek() {
  const { project } = useTypeProject()
  // Skip the whole compile while the peek is closed — the hook's
  // `enabled: false` branch returns early and mounts nothing. (FontPeek
  // is rendered in the StudioLinkBar on every studio page, so before this
  // it compiled a second font even while hidden.)
  const [visible, setVisible] = useState(false)
  const [closed, setClosed] = useState(false)
  const { family } = useProjectFont(project, { enabled: !closed })
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 })
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const viewRef = useRef(view)
  useEffect(() => { viewRef.current = view }, [view])
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 260)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const reset = () => setView({ scale: 1, x: 0, y: 0 })
  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 1) gesture.current = { type: 'drag', start: { x: event.clientX, y: event.clientY }, origin: { ...viewRef.current } }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current = { type: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), origin: { ...viewRef.current } }
    }
  }
  const onPointerMove = (event) => {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 1 && gesture.current?.type === 'drag') {
      const dx = event.clientX - gesture.current.start.x
      const dy = event.clientY - gesture.current.start.y
      setView({ ...gesture.current.origin, x: gesture.current.origin.x + dx, y: gesture.current.origin.y + dy })
    }
    if (pointers.current.size === 2 && gesture.current?.type === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const scale = clamp(gesture.current.origin.scale * (distance / Math.max(1, gesture.current.distance)), 0.6, 2.8)
      setView({ ...gesture.current.origin, scale })
    }
  }
  const endPointer = (event) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size === 0) gesture.current = null
    if (pointers.current.size === 1) {
      const [remaining] = [...pointers.current.values()]
      gesture.current = { type: 'drag', start: remaining, origin: { ...viewRef.current } }
    }
  }
  if (closed) {
    return (
      <button
        type="button"
        className="font-peek-reopen"
        onClick={() => setClosed(false)}
        aria-label="Show live type preview"
        style={{
          position: 'fixed', right: 16, bottom: 16, zIndex: 60,
          padding: '10px 14px', borderRadius: 999, border: '1px solid #222',
          background: '#111', color: '#f2f0e8', fontSize: 12, letterSpacing: '0.04em',
          cursor: 'pointer', boxShadow: '0 6px 24px rgba(0,0,0,0.25)',
        }}
      >
        Aa · Live type — {project.name}
      </button>
    )
  }
  return (
    <div className={`font-peek ${visible ? 'is-visible' : ''}`} aria-live="polite">
      <div className="font-peek-top">
        <span>LIVE TYPE / {project.name}</span>
        <button type="button" className="font-peek-icon" aria-label="Reset preview position" onClick={reset}><Grip size={12} aria-hidden="true" /></button>
        <button type="button" className="font-peek-icon" aria-label="Close live preview" onClick={() => setClosed(true)}><X size={12} aria-hidden="true" /></button>
      </div>
      <div
        className="font-peek-view"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onDoubleClick={reset}
        onWheel={(event) => { event.preventDefault(); setView((current) => ({ ...current, scale: clamp(current.scale - event.deltaY * 0.001, 0.6, 2.8) })) }}
      >
        <div className="font-peek-move" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, fontFamily: family ? `'${family}', 'Funnel Display'` : "'Funnel Display'" }}>
          <span>Aa</span>
          <small>{project.name}</small>
        </div>
      </div>
      <div className="font-peek-foot"><span>DRAG · PINCH · SCROLL</span><button type="button" onClick={() => setClosed(true)} aria-label="Hide live preview"><Minus size={11} aria-hidden="true" /></button></div>
    </div>
  )
}
