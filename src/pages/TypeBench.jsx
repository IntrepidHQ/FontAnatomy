import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlignCenter, AlignLeft, AlignRight, Check, ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpToLine, Bookmark, Link2, Minus, Move, Redo2, RotateCcw, Save, SlidersHorizontal, Spline, Trash2, Undo2 } from 'lucide-react'
import { BASE_FONTS } from '../engine/base-fonts.js'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { ParamRow, StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { REMIX_PARAMETERS } from '../project/params.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
const FIGURES = '0123456789 -.'
const ALL = [...UPPERCASE, ...LOWERCASE, ...FIGURES]
const GLYPH_LABEL = (char) => `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`

const FX_FIELDS = REMIX_PARAMETERS.filter((entry) => entry.group === 'FX' && entry.type !== 'select')
const FX_TARGET = REMIX_PARAMETERS.find((entry) => entry.id === 'fxTarget')

const HANDLES = [
  { id: 'weight', label: 'Weight', x: '13%', y: '18%', axis: 'y', min: 100, max: 900, step: 1 },
  { id: 'width', label: 'Width', x: '82%', y: '55%', axis: 'x', min: 50, max: 150, step: 1 },
  { id: 'slant', label: 'Slant', x: '48%', y: '12%', axis: 'x', min: 0, max: 18, step: 1 },
  { id: 'xHeight', label: 'X-height', x: '36%', y: '43%', axis: 'y', min: 70, max: 130, step: 1 },
  { id: 'serifLength', label: 'Serif', x: '24%', y: '80%', axis: 'x', min: 0, max: 100, step: 1 },
  { id: 'contrast', label: 'Contrast', x: '70%', y: '76%', axis: 'x', min: 0, max: 100, step: 1 },
  { id: 'curve', label: 'Curve', x: '58%', y: '66%', axis: 'x', min: 0, max: 100, step: 1 },
]

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value)))
}

function contoursData(contours, handles = {}) {
  return (contours || []).map((contour, ci) => {
    if (!contour.length) return ''
    const control = (pi, side) => handles?.[`${ci}:${pi % contour.length}`]?.[side] || null
    let data = `M${contour[0][0].toFixed(1)} ${contour[0][1].toFixed(1)}`
    for (let i = 0; i < contour.length; i += 1) {
      const next = (i + 1) % contour.length
      const a = contour[i]
      const b = contour[next]
      const out = control(i, 'out')
      const incoming = control(next, 'in')
      if (out || incoming) {
        const c1 = out || a
        const c2 = incoming || b
        data += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
      } else {
        data += `L${b[0].toFixed(1)} ${b[1].toFixed(1)}`
      }
    }
    return `${data}Z`
  }).join('')
}

function contourBounds(contours) {
  const points = (contours || []).flat()
  if (!points.length) return { minX: 0, minY: 0, width: 1, height: 1 }
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  return { minX, minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) }
}

function SliderHandle({ handle, value, onDragStart, onStep }) {
  return (
    <button
      type="button"
      className={`bench2-handle ${handle.axis}`}
      style={{ left: handle.x, top: handle.y }}
      role="slider"
      aria-label={`${handle.label} direct handle`}
      aria-valuemin={handle.min}
      aria-valuemax={handle.max}
      aria-valuenow={Math.round(value)}
      onPointerDown={(event) => onDragStart(event, handle)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowRight') { event.preventDefault(); onStep(handle, 1) }
        if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') { event.preventDefault(); onStep(handle, -1) }
      }}
    >
      <span aria-hidden="true" />
      <strong>{handle.label}</strong>
      <small>{Math.round(value)}</small>
    </button>
  )
}

export default function TypeBench() {
  const { project, base, chooseBase, updateProject, updateParam, saveVersion, restoreVersion, resetProject, setGlyphEdit, setGlyphEdits, setGlyphEffects, resetGlyphEdit, undo, redo, canUndo, canRedo } = useTypeProject()
  const { family, status } = useProjectFont(project)
  const [selected, setSelected] = useState('R')
  const [construction, setConstruction] = useState(true)
  const [glyph, setGlyph] = useState(null)
  const [message, setMessage] = useState('')
  const [dragging, setDragging] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [points, setPoints] = useState(null)
  const [selectedPoints, setSelectedPoints] = useState(() => new Set())
  const [edited, setEdited] = useState(false)
  const [pointDragging, setPointDragging] = useState(false)
  const [linkCharacters, setLinkCharacters] = useState(false)
  const [linkedGlyphs, setLinkedGlyphs] = useState(null)
  const [handles, setHandles] = useState({})
  const [handleDrag, setHandleDrag] = useState(null)
  const stageRef = useRef(null)
  const glyphSvgRef = useRef(null)
  const pointDragRef = useRef(null)
  const handleDragRef = useRef(null)
  const pointsRef = useRef(null)
  const handlesRef = useRef({})
  const dragRef = useRef(null)
  const timer = useRef(0)

  useEffect(() => { pointsRef.current = points }, [points])
  useEffect(() => { handlesRef.current = handles }, [handles])

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      try {
        const remix = await import('../engine/remix.js')
        const { font } = await remix.loadBaseFont(project.baseId)
        const built = remix.remixGlyphs(project.baseId, font, { ...project.params, glyphEdits: project.glyphEdits || {}, chars: [selected] })
        const next = built.glyphs[0]
        setGlyph(next ? { ...next, d: remix.remixPathData(next.contours, next.handles) } : null)
        setPoints(next ? next.contours.map((contour) => contour.map(([x, y]) => [x, y])) : null)
        setHandles(next?.handles || {})
        setEdited(Boolean(project.glyphEdits?.[selected]))
      } catch (error) {
        console.error(error)
        setGlyph(null)
      }
    }, 120)
    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [project.baseId, project.params, project.glyphEdits, selected])


  useEffect(() => {
    if (!linkCharacters) { setLinkedGlyphs(null); return undefined }
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        const remix = await import('../engine/remix.js')
        const { font } = await remix.loadBaseFont(project.baseId)
        const built = remix.remixGlyphs(project.baseId, font, { ...project.params, glyphEdits: project.glyphEdits || {}, chars: ALL })
        if (active) setLinkedGlyphs(built.glyphs)
      } catch (error) {
        console.error(error)
        if (active) setLinkedGlyphs(null)
      }
    }, 180)
    return () => { active = false; window.clearTimeout(timer) }
  }, [linkCharacters, project.baseId, project.params, project.glyphEdits])

  const beginDrag = (event, handle) => {
    event.preventDefault()
    const stage = stageRef.current
    if (!stage) return
    const box = stage.getBoundingClientRect()
    dragRef.current = {
      id: handle.id,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      box,
      value: project.params[handle.id],
      pointerId: event.pointerId,
    }
    setDragging(handle.id)
  }

  const moveDrag = (event) => {
    const drag = dragRef.current
    if (!drag) return
    const { handle, box, startX, startY, value } = drag
    const span = handle.max - handle.min
    const delta = handle.axis === 'x'
      ? ((event.clientX - startX) / Math.max(1, box.width)) * span * 1.4
      : ((startY - event.clientY) / Math.max(1, box.height)) * span * 1.4
    updateParam(handle.id, clamp(value + delta, handle.min, handle.max))
  }

  const endDrag = () => {
    dragRef.current = null
    setDragging(null)
  }

  const step = (handle, direction) => {
    const stepSize = handle.max > 200 ? 10 : 1
    updateParam(handle.id, clamp(project.params[handle.id] + direction * stepSize, handle.min, handle.max))
  }

  const toFont = (event) => {
    const svg = glyphSvgRef.current
    if (!svg) return null
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const local = point.matrixTransform(svg.getScreenCTM().inverse())
    return [local.x - 70, 850 - local.y]
  }

  const selectPoint = (event, contourIndex, pointIndex) => {
    event.preventDefault()
    event.stopPropagation()
    const key = `${contourIndex}:${pointIndex}`
    setSelectedPoints((current) => {
      const next = new Set(current)
      if (event.shiftKey) { if (next.has(key)) next.delete(key); else next.add(key) } else { next.clear(); next.add(key) }
      return next
    })
    const at = toFont(event)
    if (!at) return
    const keys = new Set(selectedPoints)
    if (event.shiftKey) { if (keys.has(key)) keys.delete(key); else keys.add(key) } else { keys.clear(); keys.add(key) }
    pointDragRef.current = { last: at, moved: false, start: at, axis: null, origin: points?.map((contour) => contour.map(([x, y]) => [x, y])) || [], keys }
    setPointDragging(true)
  }

  const movePoint = (event) => {
    const drag = pointDragRef.current
    if (!drag) return
    const at = toFont(event)
    if (!at) return
    if (event.shiftKey && drag.start) {
      if (!drag.axis) drag.axis = Math.abs(at[0] - drag.start[0]) >= Math.abs(at[1] - drag.start[1]) ? 'x' : 'y'
      if (drag.axis === 'x') at[1] = drag.start[1]
      else at[0] = drag.start[0]
    }
    const dx = at[0] - drag.last[0]
    const dy = at[1] - drag.last[1]
    if (Math.abs(dx) + Math.abs(dy) < 0.01) return
    drag.last = at
    drag.moved = true
    setPoints((current) => current.map((contour, ci) => contour.map(([x, y], pi) => {
      if (!selectedPoints.has(`${ci}:${pi}`)) return [x, y]
      return [x + dx, y + dy]
    })))
    setHandles((current) => {
      const next = { ...current }
      for (const key of selectedPoints) {
        if (next[key]) next[key] = { in: [next[key].in[0] + dx, next[key].in[1] + dy], out: [next[key].out[0] + dx, next[key].out[1] + dy] }
      }
      return next
    })
    setEdited(true)
  }

  const beginHandle = (event, key, side) => {
    event.preventDefault()
    event.stopPropagation()
    handleDragRef.current = { key, side, moved: false }
    setHandleDrag(`${key}:${side}`)
  }

  const moveHandle = (event) => {
    const drag = handleDragRef.current
    if (!drag) return false
    const at = toFont(event)
    if (!at) return true
    setHandles((current) => ({ ...current, [drag.key]: { ...current[drag.key], [drag.side]: at } }))
    handleDragRef.current.moved = true
    setEdited(true)
    return true
  }

  const endHandleDrag = () => {
    const drag = handleDragRef.current
    handleDragRef.current = null
    setHandleDrag(null)
    if (drag?.moved && points) {
      setGlyphEdit(selected, points, handlesRef.current)
      setMessage(`Saved the tangent handles for ${selected}.`)
    }
  }

  const toggleHandles = () => {
    if (!points) return
    const keys = [...selectedPoints]
    if (!keys.length) {
      setMessage('Select an anchor first, then add tangent handles.')
      return
    }
    const allPresent = keys.every((key) => handles[key])
    if (allPresent) {
      setHandles((current) => {
        const next = { ...current }
        keys.forEach((key) => { delete next[key] })
        return next
      })
      setMessage('Removed tangent handles from the selected anchors.')
      return
    }
    setHandles((current) => {
      const next = { ...current }
      for (const key of keys) {
        const [ci, pi] = key.split(':').map(Number)
        const contour = points[ci]
        if (!contour?.[pi]) continue
        const prev = contour[(pi - 1 + contour.length) % contour.length]
        const after = contour[(pi + 1) % contour.length]
        const anchor = contour[pi]
        const dx = after[0] - prev[0]
        const dy = after[1] - prev[1]
        const length = Math.max(12, Math.min(80, Math.hypot(dx, dy) * 0.3))
        const norm = Math.max(0.001, Math.hypot(dx, dy))
        next[key] = {
          in: [anchor[0] - (dx / norm) * length, anchor[1] - (dy / norm) * length],
          out: [anchor[0] + (dx / norm) * length, anchor[1] + (dy / norm) * length],
        }
      }
      return next
    })
    setEdited(true)
    setMessage('Added true Bezier tangent handles to the selected anchors. Drag the square controls, then Save character.')
  }

  const endPointDrag = () => {
    const drag = pointDragRef.current
    if (!drag) return
    pointDragRef.current = null
    setPointDragging(false)
    if (!drag.moved || !pointsRef.current) return
    const current = pointsRef.current
    if (linkCharacters && linkedGlyphs && drag.keys?.size) {
      const source = contourBounds(drag.origin)
      const patch = { [selected]: { contours: current, handles: handlesRef.current } }
      const offsets = [...drag.keys].map((key) => {
        const [ci, pi] = key.split(':').map(Number)
        const from = drag.origin[ci]?.[pi]
        const to = current[ci]?.[pi]
        if (!from || !to) return null
        return {
          dx: to[0] - from[0],
          dy: to[1] - from[1],
          nx: (from[0] - source.minX) / source.width,
          ny: (from[1] - source.minY) / source.height,
        }
      }).filter(Boolean)
      let linked = 0
      for (const glyph of linkedGlyphs) {
        if (glyph.char === selected) continue
        const target = contourBounds(glyph.contours)
        const contours = glyph.contours.map((contour) => contour.map(([x, y]) => [x, y]))
        let changed = false
        for (const offset of offsets) {
          let best = null
          let bestDistance = 0.22
          contours.forEach((contour, ci) => contour.forEach(([x, y], pi) => {
            const nx = (x - target.minX) / target.width
            const ny = (y - target.minY) / target.height
            const distance = Math.hypot(nx - offset.nx, ny - offset.ny)
            if (distance < bestDistance) {
              bestDistance = distance
              best = { ci, pi }
            }
          }))
          if (best) {
            const point = contours[best.ci][best.pi]
            point[0] += (offset.dx / source.width) * target.width
            point[1] += (offset.dy / source.height) * target.height
            changed = true
          }
        }
        if (changed) {
          patch[glyph.char] = { contours }
          linked += 1
        }
      }
      setGlyphEdits(patch)
      setMessage(`Saved ${selected}; linked the curve to ${linked} other characters.`)
    } else {
      setGlyphEdit(selected, current, handlesRef.current)
      setMessage(`Saved ${selected}. The next OTF includes it.`)
    }
  }

  const nudgePoints = (dx, dy) => {
    if (!points) return
    const keys = selectedPoints.size ? [...selectedPoints] : []
    if (!keys.length) { setMessage('Select at least one node to nudge.'); return }
    const next = points.map((contour, ci) => contour.map(([x, y], pi) => keys.includes(`${ci}:${pi}`) ? [x + dx, y + dy] : [x, y]))
    setPoints(next)
    setHandles((current) => {
      const updated = { ...current }
      for (const key of keys) if (updated[key]) updated[key] = { in: [updated[key].in[0] + dx, updated[key].in[1] + dy], out: [updated[key].out[0] + dx, updated[key].out[1] + dy] }
      return updated
    })
    setGlyphEdit(selected, next, handlesRef.current)
    setEdited(true)
    setMessage(`Nudged ${keys.length} node${keys.length === 1 ? '' : 's'} by ${dx}, ${dy}.`)
  }

  const saveCharacter = () => {
    if (!points) return
    setGlyphEdit(selected, points, handlesRef.current)
    setEdited(true)
    setMessage(`Saved ${selected} into the shared project. The next OTF includes it.`)
  }

  const resetCharacter = () => {
    resetGlyphEdit(selected)
    setEdited(false)
    setSelectedPoints(new Set())
    setHandles({})
    setMessage(`${selected} reset to the generated outline.`)
  }

  const alignPoints = (mode) => {
    if (!points) return
    const keys = selectedPoints.size ? selectedPoints : new Set(points.flatMap((contour, ci) => contour.map((_, pi) => `${ci}:${pi}`)))
    const chosen = [...keys].map((key) => { const [ci, pi] = key.split(':').map(Number); return points[ci][pi] })
    if (!chosen.length) return
    const xs = chosen.map(([x]) => x)
    const ys = chosen.map(([, y]) => y)
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
    const targetX = mode === 'left' ? minX : mode === 'right' ? maxX : (minX + maxX) / 2
    const targetY = mode === 'bottom' ? minY : mode === 'top' ? maxY : (minY + maxY) / 2
    const next = points.map((contour, ci) => contour.map(([x, y], pi) => {
      if (!keys.has(`${ci}:${pi}`)) return [x, y]
      return [mode === 'top' || mode === 'bottom' || mode === 'middle' ? x : targetX, mode === 'left' || mode === 'right' || mode === 'center' ? y : targetY]
    }))
    setPoints(next)
    setHandles({})
    setGlyphEdit(selected, next)
    setEdited(true)
    setMessage(`Aligned selected nodes. Undo restores the previous contour.`)
  }


  const curveSelected = () => {
    if (!points) return
    const all = selectedPoints.size === 0
    const next = points.map((contour, ci) => {
      if (contour.length < 3) return contour
      const output = []
      contour.forEach(([x, y], pi) => {
        if (!all && !selectedPoints.has(`${ci}:${pi}`)) { output.push([x, y]); return }
        const [nx, ny] = contour[(pi + 1) % contour.length]
        output.push([x * 0.75 + nx * 0.25, y * 0.75 + ny * 0.25])
        output.push([x * 0.25 + nx * 0.75, y * 0.25 + ny * 0.75])
      })
      return output
    })
    setPoints(next)
    setHandles({})
    setGlyphEdit(selected, next)
    setSelectedPoints(new Set())
    setEdited(true)
    setMessage(`Curved ${selected}. The edited contour is saved with the project.`)
  }


  const simplifySelected = () => {
    if (!points) return
    const keys = selectedPoints.size ? selectedPoints : new Set(points.flatMap((contour, ci) => contour.map((_, pi) => `${ci}:${pi}`)))
    let removed = 0
    const next = points.map((contour, ci) => {
      if (contour.length < 5) return contour
      if (selectedPoints.size && !contour.some((_, pi) => selectedPoints.has(`${ci}:${pi}`))) return contour
      const work = contour.map(([x, y]) => [x, y])
      let changed = true
      while (work.length > 4 && changed) {
        changed = false
        for (let i = 0; i < work.length; i++) {
          const prev = work[(i - 1 + work.length) % work.length]
          const current = work[i]
          const nextPoint = work[(i + 1) % work.length]
          const area = Math.abs((current[0] - prev[0]) * (nextPoint[1] - prev[1]) - (current[1] - prev[1]) * (nextPoint[0] - prev[0])) / 2
          const segment = Math.hypot(nextPoint[0] - prev[0], nextPoint[1] - prev[1])
          if (area / Math.max(1, segment) < 3.2) {
            work.splice(i, 1)
            removed += 1
            changed = true
            break
          }
        }
      }
      return work
    })
    setPoints(next)
    setHandles({})
    setGlyphEdit(selected, next)
    setEdited(true)
    setSelectedPoints(new Set())
    setMessage(`Simplified ${selected}: removed ${removed} redundant points. Undo restores them.`)
  }

  const smoothSelected = () => {
    if (!points) return
    const keys = selectedPoints.size ? selectedPoints : new Set(points.flatMap((contour, ci) => contour.map((_, pi) => `${ci}:${pi}`)))
    const next = points.map((contour, ci) => contour.map(([x, y], pi) => {
      if (!keys.has(`${ci}:${pi}`) || contour.length < 3) return [x, y]
      const prev = contour[(pi - 1 + contour.length) % contour.length]
      const nextPoint = contour[(pi + 1) % contour.length]
      return [x * 0.4 + (prev[0] + nextPoint[0]) * 0.3, y * 0.4 + (prev[1] + nextPoint[1]) * 0.3]
    }))
    setPoints(next)
    setHandles({})
    setGlyphEdit(selected, next)
    setEdited(true)
    setMessage(`Smoothed selected nodes. Undo restores the previous contour.`)
  }

  useEffect(() => {
    setSelectedPoints(new Set())
    setHandles({})
  }, [selected])

  const save = () => {
    saveVersion()
    setMessage('Snapshot saved to the shared project.')
  }

  const displayContours = editMode && points ? points : glyph?.contours || []
  const displayD = contoursData(displayContours, editMode ? handles : glyph?.handles)

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Type Bench"
        statuses={[status === 'ready' ? 'ready' : 'draft']}
        actions={<Button as={Link} to="/studio/remix" variant="light" size="sm">Open Base editor</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="bench2-page">
        <div className="bench2-head">
          <div>
            <Eyebrow>TYPE BENCH — DIRECT HANDLES ON THE SHARED PROJECT</Eyebrow>
            <h1>Pull the drawing.<br />The project follows.</h1>
            <p>
              Every handle below writes to the same twenty-three controls as Base Remix. The specimen is
              compiled from the selected OFL base, not a second glyph engine.
            </p>
          </div>
          <div className="bench2-head-meta">
            <span>PROJECT · {project.name}</span>
            <span>BASE · {base.name}</span>
            <span>{glyph ? `${glyph.contours.length} CONTOURS` : 'MEASURING'}</span>
          </div>
        </div>

        <div className="bench2-toolbar">
          <label className="bench2-name">
            <span>PROJECT NAME</span>
            <input value={project.name} onChange={(event) => updateProject({ name: event.target.value })} maxLength={40} />
          </label>
          <label className="bench2-select">
            <span>BASE</span>
            <select value={base.id} onChange={(event) => chooseBase(event.target.value)}>
              {BASE_FONTS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
          </label>
          <button type="button" className={`bench2-switch ${construction ? 'is-on' : ''}`} aria-pressed={construction} onClick={() => setConstruction((value) => !value)}>
            {construction ? <Check size={10} aria-hidden="true" /> : <span aria-hidden="true" />} Construction
          </button>
          <button type="button" className={`bench2-switch ${editMode ? 'is-on' : ''}`} aria-pressed={editMode} onClick={() => setEditMode((value) => !value)}>{editMode ? <Check size={10} aria-hidden="true" /> : <span aria-hidden="true" />} Point edit</button>
          <button type="button" className={`bench2-switch ${linkCharacters ? 'is-on' : ''}`} aria-pressed={linkCharacters} onClick={() => setLinkCharacters((value) => !value)}>{linkCharacters ? <Check size={10} aria-hidden="true" /> : <span aria-hidden="true" />} Link characters</button>
          <div className="bench2-toolbar-actions">
            <Button variant="dark-secondary" size="sm" onClick={undo} disabled={!canUndo}><Undo2 size={14} aria-hidden="true" /> Undo</Button>
            <Button variant="dark-secondary" size="sm" onClick={redo} disabled={!canRedo}><Redo2 size={14} aria-hidden="true" /> Redo</Button>
            <Button variant="dark-secondary" size="sm" onClick={save}><Save size={14} aria-hidden="true" /> Save version</Button>
            <Button variant="dark-secondary" size="sm" onClick={() => { resetProject(); setMessage('Project reset to base defaults.') }}><RotateCcw size={14} aria-hidden="true" /> Reset DNA</Button>
          </div>
        </div>

        <div className="bench2-grid">
          <section className="bench2-stage-card" aria-labelledby="bench-stage-title">
            <div className="bench2-stage-head">
              <p className="eyebrow" id="bench-stage-title">GLYPH / {selected} / {GLYPH_LABEL(selected)} {edited ? '· EDITED' : ''}</p>
              <span>{editMode ? 'CLICK NODES · DRAG · BEZIER FOR TANGENTS' : 'DRAG ANY HANDLE · ARROW KEYS STEP'}</span>
            </div>
            {editMode ? (
              <div className="bench2-point-toolbar" role="toolbar" aria-label="Point editing tools">
                <span>{selectedPoints.size ? `${selectedPoints.size} NODES` : 'SELECT A NODE'}</span>
                <button type="button" onClick={() => alignPoints('left')} aria-label="Align selected points left" title="Align left"><AlignLeft size={13} /></button>
                <button type="button" onClick={() => alignPoints('center')} aria-label="Align selected points horizontally" title="Align horizontal center"><AlignCenter size={13} /></button>
                <button type="button" onClick={() => alignPoints('right')} aria-label="Align selected points right" title="Align right"><AlignRight size={13} /></button>
                <button type="button" onClick={() => alignPoints('top')} aria-label="Align selected points top" title="Align top"><ArrowUpToLine size={13} /></button>
                <button type="button" onClick={() => alignPoints('middle')} aria-label="Align selected points vertically" title="Align vertical middle"><Move size={13} /></button>
                <button type="button" onClick={() => alignPoints('bottom')} aria-label="Align selected points bottom" title="Align bottom"><ArrowDownToLine size={13} /></button>
                <button type="button" onClick={smoothSelected} aria-label="Smooth selected nodes" title="Soften selected nodes"><Spline size={13} /> Smooth</button>
                <button type="button" onClick={curveSelected} aria-label="Curve selected contour" title="Curve selected contour with Chaikin subdivision"><Spline size={13} /> Curve</button>
                <button type="button" onClick={toggleHandles} aria-label="Add or remove Bezier tangent handles" title="Add true Bezier tangent handles to selected anchors"><Spline size={13} /> Bezier</button>
                <button type="button" onClick={simplifySelected} aria-label="Simplify contours by removing extra points" title="Remove redundant extra points"><Minus size={13} /> Simplify</button>
                <span className="bench2-nudge" role="group" aria-label="Nudge selected nodes">
                  <button type="button" onClick={() => nudgePoints(-5, 0)} aria-label="Nudge left"><ArrowLeft size={12} /></button>
                  <button type="button" onClick={() => nudgePoints(5, 0)} aria-label="Nudge right"><ArrowRight size={12} /></button>
                  <button type="button" onClick={() => nudgePoints(0, -5)} aria-label="Nudge down"><ArrowDown size={12} /></button>
                  <button type="button" onClick={() => nudgePoints(0, 5)} aria-label="Nudge up"><ArrowUp size={12} /></button>
                </span>
                <button type="button" onClick={saveCharacter} className="is-save">Save character</button>
                <button type="button" onClick={resetCharacter} className="is-reset" aria-label="Reset character" title="Reset character"><Trash2 size={13} /> Reset</button>
              </div>
            ) : null}
            <div
              ref={stageRef}
              className={`bench2-stage ${dragging || pointDragging ? 'is-dragging' : ''} ${editMode ? 'is-editing' : ''}`}
              tabIndex={0}
              onKeyDown={(event) => {
                if (!editMode || !selectedPoints.size) return
                const step = event.shiftKey ? 10 : 1
                if (event.key === 'ArrowLeft') { event.preventDefault(); nudgePoints(-step, 0) }
                if (event.key === 'ArrowRight') { event.preventDefault(); nudgePoints(step, 0) }
                if (event.key === 'ArrowUp') { event.preventDefault(); nudgePoints(0, step) }
                if (event.key === 'ArrowDown') { event.preventDefault(); nudgePoints(0, -step) }
              }}
              onPointerMove={(event) => { if (!moveHandle(event)) { moveDrag(event); if (editMode) movePoint(event) } }}
              onPointerUp={() => { endDrag(); if (editMode) { endHandleDrag(); endPointDrag() } }}
              onPointerCancel={() => { endDrag(); if (editMode) { endHandleDrag(); endPointDrag() } }}
              onPointerDown={(event) => { if (editMode && event.target === event.currentTarget) setSelectedPoints(new Set()) }}
            >
              {construction ? (
                <div className="bench2-guides" aria-hidden="true">
                  <span style={{ top: '12%' }} data-label="ASCENDER" />
                  <span style={{ top: '30%' }} data-label="CAP HEIGHT" />
                  <span style={{ top: '48%' }} data-label="X-HEIGHT" />
                  <span style={{ top: '85%' }} data-label="BASELINE" className="is-baseline" />
                  <span style={{ top: '94%' }} data-label="DESCENDER" />
                </div>
              ) : null}
              {glyph ? (
                <svg ref={glyphSvgRef} className="bench2-glyph" viewBox="0 0 1000 1000" role="img" aria-label={`${selected}, current project glyph`}>
                  <g transform="translate(70 850) scale(1 -1)">
                    <path d={displayD} fill="currentColor" fillRule="nonzero" />
                    {editMode && displayContours.map((contour, ci) => contour.map(([x, y], pi) => {
                      const key = `${ci}:${pi}`
                      const selectedNode = selectedPoints.has(key)
                      return <circle key={key} cx={x} cy={y} r={selectedNode ? 10 : 7} fill={selectedNode ? '#d86f4b' : '#f4f3ec'} stroke="#111" strokeWidth={2} vectorEffect="non-scaling-stroke" style={{ cursor: 'move' }} onPointerDown={(event) => selectPoint(event, ci, pi)} />
                    }))}
                    {editMode && Object.entries(handles).map(([key, handle]) => {
                      const [ci, pi] = key.split(':').map(Number)
                      const anchor = displayContours[ci]?.[pi]
                      if (!anchor || !selectedPoints.has(key)) return null
                      return <g key={`h-${key}`} className="bench2-bezier-handles">
                        <line x1={anchor[0]} y1={anchor[1]} x2={handle.in[0]} y2={handle.in[1]} stroke="#68755e" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                        <line x1={anchor[0]} y1={anchor[1]} x2={handle.out[0]} y2={handle.out[1]} stroke="#68755e" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                        <rect x={handle.in[0] - 5} y={handle.in[1] - 5} width={10} height={10} fill="#f4f3ec" stroke="#111" strokeWidth={1.4} vectorEffect="non-scaling-stroke" style={{ cursor: 'crosshair' }} onPointerDown={(event) => beginHandle(event, key, 'in')} />
                        <rect x={handle.out[0] - 5} y={handle.out[1] - 5} width={10} height={10} fill="#d86f4b" stroke="#111" strokeWidth={1.4} vectorEffect="non-scaling-stroke" style={{ cursor: 'crosshair' }} onPointerDown={(event) => beginHandle(event, key, 'out')} />
                      </g>
                    })}
                  </g>
                </svg>
              ) : <p className="bench2-loading">Compiling the selected glyph…</p>}
              {!editMode && HANDLES.map((handle) => (
                <SliderHandle
                  key={handle.id}
                  handle={handle}
                  value={project.params[handle.id]}
                  onDragStart={beginDrag}
                  onStep={step}
                />
              ))}
              <div className="bench2-value-readout">
                <span>ADVANCE</span><strong>{glyph?.advanceWidth || '—'}</strong>
                <span>POINTS</span><strong>{glyph ? glyph.contours.reduce((n, contour) => n + contour.length, 0) : '—'}</strong>
              </div>
            </div>
            <div className="bench2-glyph-tabs" aria-label="Select a glyph">
              <span>UPPER</span>
              {UPPERCASE.split('').map((char) => <button type="button" key={char} className={selected === char ? 'is-active' : ''} onClick={() => setSelected(char)} aria-label={`Select ${char}`}>{char}</button>)}
              <span>LOWER</span>
              {LOWERCASE.split('').map((char) => <button type="button" key={char} className={selected === char ? 'is-active' : ''} onClick={() => setSelected(char)} aria-label={`Select ${char}`}>{char}</button>)}
              <span>FIGURES</span>
              {FIGURES.split('').map((char) => <button type="button" key={char} className={selected === char ? 'is-active' : ''} onClick={() => setSelected(char)} aria-label={char === ' ' ? 'Select space' : `Select ${char}`}>{char === ' ' ? '␣' : char}</button>)}
            </div>
          </section>

          <aside className="bench2-rail">
            <section className="bench2-card" aria-labelledby="bench-dna-title">
              <div className="bench2-card-head"><p className="eyebrow" id="bench-dna-title">DIRECT DNA</p><span>{HANDLES.length} HANDLES</span></div>
              {HANDLES.map((handle) => {
                const param = REMIX_PARAMETERS.find((entry) => entry.id === handle.id)
                return <ParamRow key={handle.id} param={param} value={project.params[handle.id]} onChange={updateParam} />
              })}
              <p className="bench2-note">These are the same controls as Base. The remaining DNA stays in Base; every change here is written back to the shared project.</p>
            </section>

            <section className="bench2-card" aria-labelledby="bench-fx-title">
              <div className="bench2-card-head"><p className="eyebrow" id="bench-fx-title">GLYPH FX</p><span>CHAR {selected}</span></div>
              <p className="bench2-note">Target the stroke, the outline or the counters. R and K include their open negative space.</p>
              <ParamRow param={FX_TARGET} value={project.glyphEdits?.[selected]?.effects?.target ?? project.params.fxTarget} onChange={(id, value) => setGlyphEffects(selected, { target: value })} />
              {FX_FIELDS.map((param) => (
                <ParamRow key={param.id} param={param} value={project.glyphEdits?.[selected]?.effects?.[param.id] ?? project.params[param.id]} onChange={(id, value) => setGlyphEffects(selected, { [id]: value })} />
              ))}
              <div className="bench2-fx-actions">
                <Button size="sm" variant="dark-secondary" onClick={() => { setGlyphEffects(selected, { target: project.params.fxTarget, squeezeX: project.params.squeezeX, squeezeY: project.params.squeezeY, bloat: project.params.bloat, extrudeDepth: project.params.extrudeDepth, extrudeAngle: project.params.extrudeAngle }); setMessage(`Reset ${selected} effects to global values.`) }}>Reset to global</Button>
                <Button as={Link} to="/studio/remix" size="sm" variant="light">Global FX</Button>
              </div>
            </section>

            <section className="bench2-card" aria-labelledby="bench-versions-title">
              <div className="bench2-card-head"><p className="eyebrow" id="bench-versions-title">VERSIONS</p><Bookmark size={13} aria-hidden="true" /></div>
              {project.versions.length ? project.versions.slice(0, 5).map((version) => (
                <div className="bench2-version" key={version.id}>
                  <div><strong>{version.label}</strong><span>{version.name} · {version.baseId}</span></div>
                  <button type="button" className="text-link" onClick={() => { restoreVersion(version.id); setMessage(`Restored ${version.label}.`) }}>Restore</button>
                </div>
              )) : <p className="bench2-note">No versions yet. Save a snapshot to keep this drawing.</p>}
              {message ? <p className="bench2-message" role="status">{message}</p> : null}
            </section>

            <section className="bench2-card" aria-labelledby="bench-alphabet-title">
              <div className="bench2-card-head"><p className="eyebrow" id="bench-alphabet-title">WHOLE ALPHABET</p><span>{status}</span></div>
              <div className="bench2-alphabet" style={{ fontFamily: family ? `'${family}', '${base.name}'` : base.name }}>
                {ALL.map((char) => <span key={char}>{char === ' ' ? '·' : char}</span>)}
              </div>
              <Link to="/studio/custom" className="text-link"><SlidersHorizontal size={12} aria-hidden="true" /> Open project library <ArrowRight size={12} aria-hidden="true" /></Link>
            </section>
          </aside>
        </div>

        <div className="bench2-footer">
          <p>Bench is a view of the project, not a fork of it. Every slider, handle and snapshot writes to the same object used by Base and the Project Library.</p>
          <Link to="/studio/motion" className="text-link">See this project move <Move size={13} aria-hidden="true" /></Link>
        </div>
      </main>
    </div>
  )
}
