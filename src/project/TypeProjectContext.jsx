import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { saveProject } from './library.js'
import { BASE_BY_ID, getBaseById } from '../engine/base-fonts.js'
import { DEFAULT_REMIX_PARAMS, REMIX_PRESETS, cleanName, createProject } from './params.js'

const STORAGE_KEY = 'craydl-type-project-v1'
const ProjectContext = createContext(null)

function readProject() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createProject()
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.baseId) return createProject()
    if (parsed.name === 'Kessel Study') parsed.name = 'Funnel Display Study'
    if (parsed.familyName === 'Craydl Kessel') parsed.familyName = ''
    return {
      ...createProject(),
      ...parsed,
      params: { ...DEFAULT_REMIX_PARAMS, ...(parsed.params || {}) },
      glyphEdits: parsed.glyphEdits && typeof parsed.glyphEdits === 'object' ? parsed.glyphEdits : {},
      kerning: parsed.kerning && typeof parsed.kerning === 'object' ? parsed.kerning : {},
      merge: parsed.merge && typeof parsed.merge === 'object' ? parsed.merge : null,
      familyName: parsed.familyName || '',
      styleName: parsed.styleName || 'Regular',
      versions: Array.isArray(parsed.versions) ? parsed.versions.slice(0, 20) : [],
    }
  } catch {
    return createProject()
  }
}

export function ProjectProvider({ children }) {
  const [project, setProject] = useState(readProject)
  const projectRef = useRef(project)
  const pastRef = useRef([])
  const futureRef = useRef([])
  const [historyTick, setHistoryTick] = useState(0)
  const saveTimer = useRef(0)
  const libraryTimer = useRef(0)
  const lastHistoryPush = useRef(0)

  useEffect(() => { projectRef.current = project }, [project])

  useEffect(() => {
    const payload = { ...project, updatedAt: new Date().toISOString() }
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)) } catch { /* storage may be unavailable */ }
    }, 180)
    return () => { if (saveTimer.current) window.clearTimeout(saveTimer.current) }
  }, [project])

  // The dashboard lists the library store, so the current project is kept
  // there (debounced) — every project you work on shows up, no manual save.
  useEffect(() => {
    if (libraryTimer.current) window.clearTimeout(libraryTimer.current)
    libraryTimer.current = window.setTimeout(() => {
      try { saveProject(project) } catch { /* storage may be unavailable */ }
    }, 2000)
    return () => { if (libraryTimer.current) window.clearTimeout(libraryTimer.current) }
  }, [project])

  const commit = useCallback((updater, options = {}) => {
    const current = projectRef.current
    const next = typeof updater === 'function' ? updater(current) : updater
    if (!next || next === current) return current
    // Slider drags fire commit() on every input event. Coalesce those into
    // one undo step per ~800ms, so undo jumps between real positions
    // instead of stepping through every tick of a drag — and so a drag
    // doesn't fill the 80-deep history with micro-states.
    const now = Date.now()
    if (!options.coalesceHistory || now - lastHistoryPush.current >= 800) {
      pastRef.current = [current, ...pastRef.current].slice(0, 80)
      lastHistoryPush.current = now
    }
    futureRef.current = []
    projectRef.current = next
    setProject(next)
    setHistoryTick((value) => value + 1)
    return next
  }, [])

  const undo = useCallback(() => {
    const previous = pastRef.current.shift()
    if (!previous) return
    futureRef.current = [projectRef.current, ...futureRef.current].slice(0, 80)
    projectRef.current = previous
    setProject(previous)
    setHistoryTick((value) => value + 1)
  }, [])

  const redo = useCallback(() => {
    const next = futureRef.current.shift()
    if (!next) return
    pastRef.current = [projectRef.current, ...pastRef.current].slice(0, 80)
    projectRef.current = next
    setProject(next)
    setHistoryTick((value) => value + 1)
  }, [])

  const loadProject = useCallback((next) => {
    if (!next) return
    const normalized = {
      ...createProject(),
      ...next,
      params: { ...DEFAULT_REMIX_PARAMS, ...(next.params || {}) },
      glyphEdits: next.glyphEdits && typeof next.glyphEdits === 'object' ? next.glyphEdits : {},
      kerning: next.kerning && typeof next.kerning === 'object' ? next.kerning : {},
      versions: Array.isArray(next.versions) ? next.versions.slice(0, 20) : [],
      updatedAt: new Date().toISOString(),
    }
    pastRef.current = []
    futureRef.current = []
    projectRef.current = normalized
    setProject(normalized)
    setHistoryTick((value) => value + 1)
  }, [])

  const updateProject = useCallback((patch) => commit((current) => ({
    ...current,
    ...(typeof patch === 'function' ? patch(current) : patch),
    updatedAt: new Date().toISOString(),
  })), [commit])

  const updateParam = useCallback((id, value) => commit((current) => {
    // Select params (FX target) carry strings like 'outline' — Number()
    // would turn those into NaN and the control would silently do nothing.
    const numeric = Number(value)
    return {
      ...current,
      params: { ...current.params, [id]: Number.isFinite(numeric) ? numeric : value },
      merge: null,
      updatedAt: new Date().toISOString(),
    }
  }, { coalesceHistory: true }), [commit])

  const updateParams = useCallback((patch) => commit((current) => ({
    ...current,
    params: { ...current.params, ...patch },
    merge: null,
    updatedAt: new Date().toISOString(),
  })), [commit])

  const setGlyphEdit = useCallback((char, contours, handles) => commit((current) => {
    const previous = current.glyphEdits?.[char] || {}
    const next = { ...previous, contours }
    if (handles) next.handles = handles
    else delete next.handles
    return {
      ...current,
      merge: null,
      glyphEdits: { ...(current.glyphEdits || {}), [char]: next },
      updatedAt: new Date().toISOString(),
    }
  }), [commit])

  const setGlyphEffects = useCallback((char, effects) => commit((current) => {
    const previous = current.glyphEdits?.[char] || {}
    return {
      ...current,
      merge: null,
      glyphEdits: { ...(current.glyphEdits || {}), [char]: { ...previous, effects: { ...(previous.effects || {}), ...effects } } },
      updatedAt: new Date().toISOString(),
    }
  }), [commit])

  const setGlyphEdits = useCallback((patch) => commit((current) => ({
    ...current,
    glyphEdits: { ...(current.glyphEdits || {}), ...patch },
    updatedAt: new Date().toISOString(),
  })), [commit])

  const setMergeSource = useCallback((merge) => commit((current) => ({
    ...current,
    merge,
    baseId: merge?.aId || current.baseId,
    name: merge?.familyName || current.name,
    familyName: merge?.familyName || current.familyName,
    updatedAt: new Date().toISOString(),
  })), [commit])

  const clearMerge = useCallback(() => commit((current) => ({ ...current, merge: null, updatedAt: new Date().toISOString() })), [commit])

  const resetGlyphEdit = useCallback((char) => commit((current) => {
    const next = { ...(current.glyphEdits || {}) }
    delete next[char]
    return { ...current, glyphEdits: next, updatedAt: new Date().toISOString() }
  }), [commit])

  const setName = useCallback((name) => commit((current) => ({ ...current, name: cleanName(name) || current.name, updatedAt: new Date().toISOString() })), [commit])

  const chooseBase = useCallback((baseId, options = {}) => commit((current) => ({
    ...current,
    baseId,
    name: options.name || current.name,
    params: { ...DEFAULT_REMIX_PARAMS, ...(options.params || {}), ...(options.keepParams ? current.params : {}) },
    glyphEdits: options.keepEdits ? current.glyphEdits : {},
    merge: null,
    updatedAt: new Date().toISOString(),
  })), [commit])

  const applyPreset = useCallback((preset) => {
    const match = REMIX_PRESETS.find((entry) => entry.id === preset.id) || preset
    commit((current) => ({
      ...current,
      baseId: match.baseId,
      name: match.name,
      params: { ...DEFAULT_REMIX_PARAMS, ...match.params },
      glyphEdits: {},
      merge: null,
      updatedAt: new Date().toISOString(),
    }))
  }, [commit])

  const resetProject = useCallback(() => commit((current) => ({
    ...current,
    params: { ...DEFAULT_REMIX_PARAMS },
    merge: null,
    updatedAt: new Date().toISOString(),
  })), [commit])

  const saveVersion = useCallback((label) => commit((current) => {
    const version = {
      id: `v-${Date.now()}`,
      label: label || `Version ${current.versions.length + 1}`,
      name: current.name,
      baseId: current.baseId,
      familyName: current.familyName || '',
      styleName: current.styleName || 'Regular',
      params: { ...current.params },
      glyphEdits: { ...(current.glyphEdits || {}) },
      merge: current.merge || null,
      createdAt: new Date().toISOString(),
    }
    return { ...current, versions: [version, ...current.versions].slice(0, 20), updatedAt: new Date().toISOString() }
  }), [commit])

  const restoreVersion = useCallback((versionId) => commit((current) => {
    const version = current.versions.find((entry) => entry.id === versionId)
    if (!version) return current
    return {
      ...current,
      name: version.name,
      baseId: version.baseId,
      familyName: version.familyName || '',
      styleName: version.styleName || 'Regular',
      params: { ...DEFAULT_REMIX_PARAMS, ...version.params },
      glyphEdits: { ...(version.glyphEdits || {}) },
      merge: version.merge || null,
      updatedAt: new Date().toISOString(),
    }
  }), [commit])

  const deleteVersion = useCallback((versionId) => commit((current) => ({
    ...current,
    versions: current.versions.filter((entry) => entry.id !== versionId),
  })), [commit])

  const value = useMemo(() => ({
    project,
    base: getBaseById(project.baseId) || BASE_BY_ID['funnel-display'],
    updateProject,
    loadProject,
    updateParam,
    updateParams,
    setGlyphEdit,
    setGlyphEdits,
    setGlyphEffects,
    resetGlyphEdit,
    setMergeSource,
    clearMerge,
    undo,
    redo,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    setName,
    chooseBase,
    applyPreset,
    resetProject,
    saveVersion,
    restoreVersion,
    deleteVersion,
  }), [project, historyTick, updateProject, loadProject, updateParam, updateParams, setGlyphEdit, setGlyphEdits, setGlyphEffects, resetGlyphEdit, setMergeSource, clearMerge, undo, redo, setName, chooseBase, applyPreset, resetProject, saveVersion, restoreVersion, deleteVersion])

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
}

export function useTypeProject() {
  const value = useContext(ProjectContext)
  if (!value) throw new Error('useTypeProject must be used inside ProjectProvider')
  return value
}
