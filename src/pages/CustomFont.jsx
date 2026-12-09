import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, Image, Save, Sparkles, Trash2 } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { FontQa } from '../components/FontQa.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { BASE_BY_ID, getBaseById } from '../engine/base-fonts.js'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'
import { useProjectFont } from '../project/useProjectFont.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { REMIX_PARAMETERS } from '../project/params.js'

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
  } catch {
    return '—'
  }
}

function summary(project) {
  const active = REMIX_PARAMETERS.filter((param) => {
    const value = project.params[param.id]
    return value !== undefined && value !== param.value
  })
  return active.slice(0, 5)
}

export default function CustomFont() {
  const { project, base, saveVersion, restoreVersion, deleteVersion, updateProject } = useTypeProject()
  const { family, buffer, stats, status } = useProjectFont(project)
  const [message, setMessage] = useState('')
  const displayName = project.name || 'Craydl Project'
  const fileName = `${(project.familyName || `Craydl ${displayName}`).replace(/\s+/g, '-')}.otf`
  const changed = summary(project)
  const merge = project.merge
  const mergeA = merge ? BASE_BY_ID[merge.aId] : null
  const mergeB = merge ? BASE_BY_ID[merge.bId] : null
  const baseMeta = merge ? { name: `${mergeA?.name || merge.aId} + ${mergeB?.name || merge.bId}` } : (getBaseById(project.baseId) || base)
  const previewFamily = family ? `'${family}', '${base.name}'` : (merge ? `'Funnel Display'` : `'${base.name}'`)

  useEffect(() => {
    document.title = 'Project Library — Craydl Studio'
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
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const save = () => {
    saveVersion()
    setMessage('Snapshot saved to the shared project.')
  }

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Project library"
        statuses={[status === 'ready' ? 'ready' : status === 'error' ? 'failed' : 'draft']}
        actions={<Button as={Link} to="/studio/remix" variant="light" size="sm">Open Base editor</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="project-page">
        <div className="project-head">
          <div>
            <Eyebrow>ONE PROJECT — EVERY MODE</Eyebrow>
            <h1>The library is the typeface.</h1>
            <p>
              Base, Bench, Custom and Motion now read the same project object. This page keeps the
              versions and exports; it no longer runs a second drawing engine.
            </p>
          </div>
          <div className="project-head-meta">
            <span>SHARED STATE · LOCAL</span>
            <span>{project.versions.length} SAVED VERSIONS</span>
            <span>{status.toUpperCase()}</span>
          </div>
        </div>

        <div className="project-grid">
          <section className="project-card project-current" aria-labelledby="current-project">
            <div className="project-card-head">
              <div>
                <p className="eyebrow" id="current-project">CURRENT PROJECT</p>
                <h2>{displayName}</h2>
              </div>
              <span className="project-badge">{merge ? 'MERGE CHILD' : baseMeta.name}</span>
            </div>
            <div className="project-sheet" style={{ fontFamily: previewFamily }}>
              <div className="project-word">Aa Bb Cc Dd</div>
              <div className="project-line">The quick brown fox jumps over the lazy dog</div>
              <div className="project-figures">0123456789 — AVATAR · To · LT</div>
            </div>
            <div className="project-meta">
              <div><span>SOURCE</span><strong>{baseMeta.name}</strong></div>
              <div><span>GLYPHS</span><strong>{stats?.charCount || stats?.mapped || 65}</strong></div>
              <div><span>KERN PAIRS</span><strong>{stats?.kernPairs || INJECTED_KERN_PAIRS}</strong></div>
              <div><span>FILE</span><strong>{status === 'ready' ? `${(buffer?.byteLength / 1024).toFixed(1)} KB` : '—'}</strong></div>
            </div>
            <div className="project-actions">
              <Button as={Link} to={merge ? '/studio/merge' : '/studio/remix'} variant="secondary" size="sm">{merge ? 'Open Merge' : 'Edit DNA'} <ArrowRight size={14} aria-hidden="true" /></Button>
              <Button as={Link} to="/studio/preview?source=current" variant="secondary" size="sm"><Image size={14} aria-hidden="true" /> Preview</Button>
              <Button variant="secondary" size="sm" onClick={save}><Save size={14} aria-hidden="true" /> Save version</Button>
              <Button variant="secondary" size="sm" onClick={download} disabled={!buffer}><Download size={14} aria-hidden="true" /> Download OTF</Button>
            </div>
            <FontQa buffer={buffer} label="PROJECT QA" />
            {message ? <p className="project-message" role="status">{message}</p> : null}
            <div className="project-dna">
              <p className="eyebrow">{merge ? 'MERGE SOURCE' : 'ACTIVE DNA'}</p>
              {merge ? (
                <div className="project-merge-source">
                  <div><span>SKELETON</span><strong>{mergeA?.name || merge.aId}</strong></div>
                  <div><span>FEATURES</span><strong>{mergeB?.name || merge.bId}</strong></div>
                  <div><span>TRANSFER</span><strong>{Math.round((merge.blend || 0.5) * 100)}%</strong></div>
                  <div><span>METHOD</span><strong>{(merge.mode || 'outline').toUpperCase()}</strong></div>
                </div>
              ) : changed.length ? changed.map((param) => (
                <div key={param.id}><span>{param.label}</span><strong>{project.params[param.id]}</strong></div>
              )) : <p className="project-empty">Base defaults. Move a control in Base to start the family.</p>}
            </div>
          </section>

          <section className="project-card" aria-labelledby="versions-title">
            <div className="project-card-head">
              <div>
                <p className="eyebrow" id="versions-title">VERSIONS</p>
                <h2>Snapshots</h2>
              </div>
              <Sparkles size={16} aria-hidden="true" />
            </div>
            <p className="project-note">Every snapshot carries the base, name and all twenty-three controls. Restore one and the whole lab follows.</p>
            <div className="version-list">
              {project.versions.length ? project.versions.map((version) => (
                <div className="version-row" key={version.id}>
                  <div>
                    <strong>{version.label}</strong>
                    <span>{version.name} · {getBaseById(version.baseId)?.name || version.baseId} · {formatDate(version.createdAt)}</span>
                  </div>
                  <div className="version-actions">
                    <button type="button" className="text-link" onClick={() => { restoreVersion(version.id); setMessage(`Restored ${version.label}.`) }}>Restore</button>
                    <button type="button" className="icon-button" aria-label={`Delete ${version.label}`} onClick={() => deleteVersion(version.id)}><Trash2 size={13} aria-hidden="true" /></button>
                  </div>
                </div>
              )) : <p className="project-empty">No snapshots yet. Save the current project to start a version history.</p>}
            </div>
          </section>
        </div>

        <div className="project-footer">
          <p>{merge ? 'This merge child is the shared project. Canvas, Project Library and the OTF export read the same source and version history.' : 'This is the shared project model: one base, one DNA, one history. The live font above is compiled from the same remix engine as Base and Motion.'}</p>
          <div>
            <Link to="/studio/bench" className="text-link">Inspect in Bench <ArrowRight size={13} aria-hidden="true" /></Link>
            <Link to="/studio/motion" className="text-link">See it move <ArrowRight size={13} aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
    </div>
  )
}
