import { useEffect, useRef, useState } from 'react'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'

// One family name for every compiled project font. The preview's
// font-family string never changes between compiles, so the browser swaps
// the underlying face instead of re-laying-out all preview text.
const ALIAS = 'Craydl Project'

// Compiled fonts are shared across every hook instance (Base, Preview,
// Export, Bench, FontPeek) and across revisits: scrubbing a slider back to
// a value it already visited reuses the cached build instead of
// recompiling. Faces are owned by the cache; eviction removes the face
// from document.fonts and revokes its URL.
const CACHE_LIMIT = 6
const compileCache = new Map()
const pendingBuilds = new Map()

function cacheKey(project) {
  return JSON.stringify([
    project.baseId,
    project.params,
    project.glyphEdits || {},
    project.familyName || '',
    project.styleName || '',
    project.name || '',
    project.merge || null,
  ])
}

function cacheGet(key) {
  const entry = compileCache.get(key)
  if (!entry) return null
  compileCache.delete(key)
  compileCache.set(key, entry)
  return entry
}

function cachePut(key, entry) {
  const previous = compileCache.get(key)
  if (previous) {
    if (previous.face) document.fonts.delete(previous.face)
    if (previous.url) URL.revokeObjectURL(previous.url)
  }
  compileCache.set(key, entry)
  while (compileCache.size > CACHE_LIMIT) {
    const [oldestKey, oldest] = compileCache.entries().next().value
    compileCache.delete(oldestKey)
    if (oldest.face) document.fonts.delete(oldest.face)
    if (oldest.url) URL.revokeObjectURL(oldest.url)
  }
}

async function buildFor(project) {
  if (project.merge?.aId && project.merge?.bId) {
    const options = {
      familyName: project.familyName || project.merge.familyName || `Craydl ${project.name || 'Merge'}`,
      fileName: `Craydl-${(project.familyName || project.merge.familyName || project.name || 'Merge').replace(/^Craydl\s+/i, '').replace(/\s+/g, '-')}.otf`,
      mode: project.merge.mode || 'feature',
    }
    const blend = project.merge.blend ?? 0.5
    const merge = await import('../engine/merge.js')
    const built = await merge.buildMergedFont(project.merge.aId, project.merge.bId, blend, options)
    built.charCount = built.mapped
    built.kernPairs = built.kernPairs || INJECTED_KERN_PAIRS
    built.sourceKind = 'merge'
    return built
  }
  const params = {
    ...project.params,
    glyphEdits: project.glyphEdits || {},
    familyName: project.familyName || `Craydl ${project.name || 'Project'}`,
    styleName: project.styleName || 'Regular',
    fileName: `Craydl-${(project.familyName || project.name || 'Project').replace(/^Craydl\s+/i, '').replace(/\s+/g, '-')}.otf`,
  }
  const remix = await import('../engine/remix.js')
  const { font } = await remix.loadBaseFont(project.baseId)
  const built = remix.compileRemixFont(project.baseId, font, params)
  built.sourceKind = 'base'
  return built
}

// Compile once per unique project state, even when several components ask
// for the same build at the same time. The face is registered under the
// stable alias, so every preview shares it.
async function buildShared(key, project) {
  const hit = cacheGet(key)
  if (hit) return hit.built
  const pending = pendingBuilds.get(key)
  if (pending) return pending
  const promise = (async () => {
    const built = await buildFor(project)
    const blob = new Blob([built.buffer], { type: 'font/otf' })
    const url = URL.createObjectURL(blob)
    const face = new FontFace(ALIAS, `url(${url})`)
    await face.load()
    document.fonts.add(face)
    cachePut(key, { built, face, url })
    return built
  })()
  pendingBuilds.set(key, promise)
  try {
    return await promise
  } finally {
    if (pendingBuilds.get(key) === promise) pendingBuilds.delete(key)
  }
}

export function useProjectFont(project, { enabled = true } = {}) {
  const [family, setFamily] = useState(null)
  const [buffer, setBuffer] = useState(null)
  const [stats, setStats] = useState(null)
  const [status, setStatus] = useState('idle')
  const runRef = useRef(0)
  const rafRef = useRef(0)
  const timerRef = useRef(0)

  useEffect(() => {
    if (!enabled) return undefined
    if (!project?.baseId && !project?.merge) return undefined
    const key = cacheKey(project)
    const run = ++runRef.current
    // Schedule the build right after the next paint, so the control being
    // dragged paints first and the preview follows within a frame or two —
    // instead of freezing for a trailing debounce. If another change lands
    // while a build is in flight, only the latest one applies.
    rafRef.current = window.requestAnimationFrame(() => {
      timerRef.current = window.setTimeout(() => {
        if (runRef.current !== run) return
        const hit = cacheGet(key)
        if (hit) {
          setFamily(ALIAS)
          setBuffer(hit.built.buffer)
          setStats(hit.built)
          setStatus('ready')
          return
        }
        setStatus('rendering')
        buildShared(key, project).then((built) => {
          if (runRef.current !== run) return
          setFamily(ALIAS)
          setBuffer(built.buffer)
          setStats(built)
          setStatus('ready')
        }).catch((error) => {
          if (runRef.current !== run) return
          console.error(error)
          setStatus('error')
        })
      }, 0)
    })
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [project?.baseId, project?.params, project?.glyphEdits, project?.kerning, project?.familyName, project?.styleName, project?.name, project?.merge?.aId, project?.merge?.bId, project?.merge?.blend, project?.merge?.familyName, project?.merge?.mode, enabled])

  return { family, buffer, stats, status }
}
