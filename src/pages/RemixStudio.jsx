import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Redo2, RotateCcw, Save, Shuffle, Sparkles, Undo2, Upload } from 'lucide-react'
import { getBaseById, listAllBases, registerFontFile, subscribeCustomBases } from '../engine/base-fonts.js'
import { ALL_FONTS } from '../data/packs.js'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { ParamRow, StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { VARIABLE_FAMILIES } from '../data/variable.js'
import { DEFAULT_REMIX_PARAMS, REMIX_GROUPS as GROUPS, REMIX_PARAMETERS as PARAMS, REMIX_PRESETS as PRESETS, cleanName } from '../project/params.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'
import { dnaToProject, readPendingDna } from '../project/dna.js'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -.'.split('')

// Memoized so moving a slider only re-renders the sheet itself — not the
// 23 control rows — and typing preview text never touches the controls.
const PreviewSheet = React.memo(function PreviewSheet({ family, previewText }) {
  return (
    <div className="remix-sheet" aria-live="polite">
      <div className="remix-word" style={{ fontFamily: family }}>{previewText.trim() || 'Make it yours.'}</div>
      <div className="remix-subword" style={{ fontFamily: family }}>The quick brown fox jumps over the lazy dog</div>
      <div className="remix-figures" style={{ fontFamily: family }}>0123456789 — AVATAR · To · LT</div>
      <div className="remix-alphabet" style={{ fontFamily: family }} aria-label="Remix alphabet preview">
        {ALPHABET.map((char, index) => <span key={`${char}-${index}`}>{char === ' ' ? '·' : char}</span>)}
      </div>
    </div>
  )
})

export default function RemixStudio() {
  const {
    project, base, updateProject, updateParam, updateParams, chooseBase: chooseProjectBase,
    applyPreset: applyProjectPreset, resetProject, saveVersion, undo, redo, canUndo, canRedo,
  } = useTypeProject()
  const { baseId, name, params } = project
  // One shared compile for the whole studio: the hook compiles the project
  // once (cached across Base, Preview, Export, Bench and FontPeek) and
  // registers it under a stable family name, so the preview follows the
  // controls instead of rebuilding a second font here. A merge project now
  // previews as the merge here too, like everywhere else.
  const { family, buffer, stats, status } = useProjectFont(project)
  const axes = stats?.axes || {}
  const [message, setMessage] = useState('')
  const [previewText, setPreviewText] = useState('Make it yours.')
  const dnaHandled = useRef(false)
  const queryHandled = useRef(false)
  // Uploaded fonts arrive after first paint (and survive reloads via
  // IndexedDB): re-render the base strip when the registry changes.
  const [bases, setBases] = useState(() => listAllBases())
  useEffect(() => subscribeCustomBases(() => setBases(listAllBases())), [])
  const [locked, setLocked] = useState(() => {
    try { return new Set(JSON.parse(window.localStorage.getItem('craydl-param-locks') || '[]')) } catch { return new Set() }
  })

  const displayName = cleanName(name) || 'Craydl Remix'
  const fileName = `${(project.familyName || `Craydl ${displayName}`).replace(/\s+/g, '-')}.otf`
  const previewFamily = family ? `'${family}', '${base.name}'` : `'${base.name}'`

  // Stable callbacks so the memoized ParamRows only re-render when their
  // own value changes, not on every slider tick.
  const update = useCallback((id, value) => {
    updateParam(id, value)
    setMessage('')
  }, [updateParam])

  const chooseBase = (nextBase) => {
    chooseProjectBase(nextBase.id)
    setMessage(`Base set to ${nextBase.name}. The shared project now follows this base.`)
  }

  // Your own font becomes a real base: the remix engine compiles from
  // the uploaded file, and it is stored so it survives a reload.
  const handleUpload = async (file) => {
    if (!file) return
    try {
      const entry = await registerFontFile(file)
      chooseProjectBase(entry.id)
      setMessage(`${entry.name} is now your base. Move the controls — the remix builds from your font, and it exports as a real OTF.`)
    } catch (error) {
      setMessage(error?.message || 'That file could not be used as a base.')
    }
  }

  const applyPreset = (preset) => {
    applyProjectPreset(preset)
    setMessage(`Loaded ${preset.label}. This is now the shared project.`)
  }

  const toggleLock = useCallback((id) => {
    setLocked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id); else next.add(id)
      try { window.localStorage.setItem('craydl-param-locks', JSON.stringify([...next])) } catch { /* no-op */ }
      return next
    })
  }, [])

  const clearLocks = () => {
    setLocked(new Set())
    try { window.localStorage.removeItem('craydl-param-locks') } catch { /* no-op */ }
    setMessage('All parameter locks cleared.')
  }

  const randomize = () => {
    const next = {}
    let changed = 0
    for (const param of PARAMS) {
      if (locked.has(param.id)) { next[param.id] = params[param.id]; continue }
      changed += 1
      if (param.id === 'seed') next.seed = Math.floor(Math.random() * 100)
      else next[param.id] = Number((param.min + Math.random() * (param.max - param.min)).toFixed(param.decimals))
    }
    if (!changed) {
      setMessage('Every control is locked. Unlock at least one parameter to randomise.')
      return
    }
    updateParams(next)
    setMessage(`Randomised ${changed} unlocked ${changed === 1 ? 'control' : 'controls'}; ${locked.size} ${locked.size === 1 ? 'lock' : 'locks'} respected.`)
  }

  useEffect(() => {
    if (queryHandled.current) return
    queryHandled.current = true
    const query = new URLSearchParams(window.location.search)
    const requested = query.get('base')
    // A pack-family deep-link (?packFont=vellum): the family's own base
    // plus its remix DNA and name, so the studio opens showing that family.
    const packFont = ALL_FONTS.find((entry) => entry.id === query.get('packFont'))
    if (packFont) {
      const packBase = getBaseById(packFont.baseId)
      if (packBase) {
        chooseProjectBase(packBase.id)
        updateParams({ ...DEFAULT_REMIX_PARAMS, ...(packFont.remix || {}) })
        updateProject({ name: packFont.name, familyName: '', merge: null })
        setMessage(`${packFont.name} loaded — ${packBase.name} base with the ${packFont.name} remix. Move the controls to make it yours.`)
      }
      return
    }
    const found = getBaseById(requested)
    if (found) {
      chooseProjectBase(found.id)
      setMessage(`Suggested base loaded: ${found.name}.`)
    }
  }, [chooseProjectBase, updateParams, updateProject])

  useEffect(() => {
    if (dnaHandled.current) return
    dnaHandled.current = true
    const dna = readPendingDna()
    if (!dna) return
    const mapped = dnaToProject(dna)
    chooseProjectBase(mapped.baseId)
    updateParams(mapped.params)
    updateProject({ name: mapped.name, familyName: '', merge: null })
    try { window.localStorage.setItem('craydl-dna', JSON.stringify({ ...dna, appliedToProject: true })) } catch { /* no-op */ }
    setMessage('Applied your onboarding DNA to the shared project.')
  }, [chooseProjectBase, updateParams, updateProject])

  useEffect(() => {
    document.title = 'Base Remix — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])


  const download = () => {
    if (!buffer) return
    const blob = new Blob([buffer], { type: 'font/otf' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1200)
  }

  const reset = () => {
    resetProject()
    updateProject({ name: base.kind === 'serif' ? 'Craydl Serif' : 'Craydl Sans' })
    setMessage('Reset to base defaults. The shared project has been updated.')
  }

  const save = () => {
    saveVersion()
    setMessage('Version saved to the shared project. Open Custom to see the library.')
  }

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Base remix"
        statuses={[status === 'ready' ? 'ready' : status === 'error' ? 'failed' : 'draft']}
        actions={(
          <div className="studio-top-actions">
            <Button as={Link} to="/studio?panel=glyphs" variant="dark-secondary" size="sm">Glyphs</Button>
            <Button as={Link} to="/studio/build" variant="light" size="sm">Build proof</Button>
          </div>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="remix-page">
        <div className="remix-head">
          <div>
            <Eyebrow>BASE REMIX — GOOGLE FONT → CRAYDL FAMILY</Eyebrow>
            <h1>Start with a base. Make it yours.</h1>
            <p>
              Choose an OFL Google font — or upload a font you already love — rename the family,
              then move twenty-three vector controls. The base outlines stay intact underneath;
              thickness, width, serifs, spacing and construction are rebuilt into a new OTF.
            </p>
          </div>
          <div className="remix-head-meta">
            <span>OFL BASE · DERIVATIVE</span>
            <span>{stats?.charCount || 65} CHARACTERS</span>
            <span>{status === 'ready' ? 'LIVE' : status.toUpperCase()}</span>
          </div>
        </div>

        {project.merge ? (
          <div className="remix-merge-banner">
            <span>MERGE CHILD</span>
            <p>This project is a merge child. Changing a Base control or a glyph will replace it with a base project.</p>
            <Link to="/studio/merge" className="text-link">Return to Merge <Shuffle size={12} aria-hidden="true" /></Link>
          </div>
        ) : null}

        <div className="remix-base-strip" role="group" aria-label="Choose a base font">
          {bases.map((entry) => (
            <button
              type="button"
              key={entry.id}
              className={`remix-base ${entry.id === base.id ? 'is-active' : ''}`}
              aria-pressed={entry.id === base.id}
              onClick={() => chooseBase(entry)}
            >
              <span>{entry.custom ? 'Your font' : entry.kind}</span>
              <span className="remix-base-preview" style={{ fontFamily: entry.previewFamily ? `'${entry.previewFamily}'` : `'${entry.name}'` }} aria-hidden="true">Aa</span>
              <strong>{entry.name}</strong>
              <small>{entry.note}</small>
            </button>
          ))}
          <label className="remix-base is-upload" title="Upload your own font as a remix base">
            <span>Your font</span>
            <span className="remix-base-preview" aria-hidden="true"><Upload size={20} /></span>
            <strong>Upload a font</strong>
            <small>OTF · TTF · WOFF2 — becomes a real base</small>
            <input
              type="file"
              accept=".otf,.ttf,.woff2"
              className="remix-base-upload-input"
              aria-label="Upload your own font as a remix base"
              onChange={(event) => { handleUpload(event.target.files?.[0]); event.target.value = '' }}
            />
          </label>
        </div>

        <div className="remix-preset-row">
          <span className="eyebrow">QUICK REMIXES</span>
          {PRESETS.map((preset) => (
            <button type="button" key={preset.id} className="remix-preset" onClick={() => applyPreset(preset)}>{preset.label}</button>
          ))}
          <button type="button" className="remix-preset" aria-pressed={Number(params.serifs) > 0} onClick={() => update('serifs', Number(params.serifs) > 0 ? 0 : 70)}>Serifs {Number(params.serifs) > 0 ? 'on' : 'off'}</button>
        </div>

        <div className="remix-grid">
          <section className="remix-controls" aria-labelledby="remix-controls-title">
            <div className="remix-card-head"><p className="eyebrow" id="remix-controls-title">REMIX CONTROLS</p><span>{PARAMS.length - locked.size} FREE · {locked.size} LOCKED</span></div>
            <div className="remix-controls-toolbar">
              <button type="button" className="remix-randomize" onClick={randomize}><Shuffle size={13} aria-hidden="true" /> Randomise unlocked</button>
              {locked.size ? <button type="button" className="remix-unlock" onClick={clearLocks}>Unlock all</button> : <span>Locks exclude a parameter from randomise.</span>}
            </div>
            <label className="remix-name">
              <span>FAMILY NAME</span>
              <input value={name} onChange={(event) => updateProject({ name: event.target.value })} maxLength={40} placeholder="Craydl Remix" />
            </label>
            {GROUPS.map((group) => (
              <div className="remix-group" key={group}>
                <p className="eyebrow">{group}</p>
                {PARAMS.filter((param) => param.group === group).map((param) => (
                  <ParamRow key={param.id} param={param} value={params[param.id]} onChange={update} locked={locked.has(param.id)} onToggleLock={toggleLock} />
                ))}
              </div>
            ))}
            <div className="remix-actions">
              <Button variant="dark-secondary" size="sm" onClick={undo} disabled={!canUndo}><Undo2 size={14} aria-hidden="true" /> Undo</Button>
              <Button variant="dark-secondary" size="sm" onClick={redo} disabled={!canRedo}><Redo2 size={14} aria-hidden="true" /> Redo</Button>
              <Button variant="dark-secondary" size="sm" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Reset base</Button>
              <Button variant="dark-secondary" size="sm" onClick={save}><Save size={14} aria-hidden="true" /> Save version</Button>
            </div>
            {message ? <p className="remix-message" role="status">{message}</p> : null}
            <details className="remix-help">
              <summary>What Curve, Roundness, Seed and Serifs do</summary>
              <p><strong>Curve tension</strong> pulls the control polygon and then bends the sampled contours; use it on O, S, C and G. <strong>Roundness</strong> adds a round-join outline offset, so corners visibly soften. <strong>Seed</strong> chooses the jitter pattern only; raise Jitter to see it. <strong>Add serifs</strong> unions slab feet and top serifs onto a sans, then Serif length/thickness shape them. Native serif bases are protected, so a serif never lands on top of another serif.</p>
            </details>
            <p className="remix-license">Base: {base.name} · {base.license}. Derivative is renamed and modified; keep the OFL notice with any redistribution. This is a prototype, not legal clearance.</p>
          </section>

          <section className="remix-preview" aria-labelledby="remix-preview-title">
            <div className="remix-preview-head">
              <div><p className="eyebrow" id="remix-preview-title">LIVE PREVIEW</p><span>{displayName} · {base.name} base · {status}</span></div>
              <Button variant="light" size="sm" onClick={download} disabled={!buffer}><Download size={14} aria-hidden="true" /> Download OTF</Button>
            </div>
            <label className="remix-preview-label" htmlFor="preview-text">Preview text</label>
            <input
              id="preview-text"
              className="remix-preview-input"
              type="text"
              value={previewText}
              onChange={(event) => setPreviewText(event.target.value)}
              placeholder="Make it yours."
              aria-label="Preview text"
            />
            <PreviewSheet family={previewFamily} previewText={previewText} />
            <div className="remix-variable">
              <div className="remix-card-head"><p className="eyebrow" style={{ margin: 0 }}>VARIABLE BUILDS</p><span>3</span></div>
              <p>Fixed-DNA variable families compiled from the same bases. These are the actual axes used by Motion, not a static font pretending to be variable.</p>
              <div className="remix-variable-list">
                {VARIABLE_FAMILIES.map((entry) => (
                  <a key={entry.id} href={entry.file} download={entry.fileName} className={entry.baseId === baseId ? 'is-current' : ''}>
                    <strong>{entry.name}</strong>
                    <small>{entry.baseName} · {entry.axes.join(' / ')}</small>
                  </a>
                ))}
              </div>
            </div>
            <div className="remix-stats">
              <div><span>BASE</span><strong>{base.name}</strong></div>
              <div><span>AXES</span><strong>{Object.keys(axes).join(' · ') || 'static'}</strong></div>
              <div><span>CHARACTERS</span><strong>{stats?.charCount || 65}</strong></div>
              <div><span>OTF</span><strong>{buffer ? `${(buffer.byteLength / 1024).toFixed(1)} KB` : '—'}</strong></div>
            </div>
            <div className="remix-originality">
              <Sparkles size={14} aria-hidden="true" />
              <p>Google base, Craydl decisions. The family name, metrics, spacing and construction are yours; the OFL base attribution stays attached.</p>
            </div>
            <p className="remix-note">Every control maps onto actual vector output. Weight uses the base variable axis where present; thickness adds an outline offset. Serif controls stretch and thicken the serif bands. The three variable builds above bake this DNA into every master; arbitrary browser projects remain static OTFs until the server-side variable job.</p>
          </section>
        </div>
      </main>
    </div>
  )
}
