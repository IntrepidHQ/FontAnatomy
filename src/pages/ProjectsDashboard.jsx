// Projects dashboard (Job 3, Dec 9) — Unicorn Studio pattern, local storage only.
// Lists the app's project library (craydl-project-library-v1): cards with a
// rendered specimen of each project's font, name, updated time. New project,
// rename, duplicate, delete-to-trash (restorable), Recents ordering.
import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, LayoutGrid, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { BASE_BY_ID } from '../engine/base-fonts.js'
import { createProject } from '../project/params.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { deleteForever, duplicateProject, listProjects, listTrash, renameProject, restoreProject, saveProject, trashProject } from '../project/library.js'

function timeAgo(value) {
  const ms = Date.now() - new Date(value || 0).getTime()
  if (!Number.isFinite(ms) || ms < 0) return 'just now'
  const s = Math.floor(ms / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400 / 7)} weeks ago`
  return new Date(value).toLocaleDateString()
}

function ProjectCard({ entry, currentId, trash, onOpen, onRename, onDuplicate, onDelete, onRestore, onDeleteForever }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const menuRef = useRef(null)
  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menuOpen])
  const baseName = BASE_BY_ID[entry.baseId]?.name || 'Funnel Display'
  const thumb = (
    <>
      <span className="projects-thumb-aa">Aa</span>
      <span className="projects-thumb-name">{entry.name}</span>
    </>
  )
  return (
    <article className="projects-card">
      {trash ? (
        <div className="projects-thumb is-static" style={{ fontFamily: `'${baseName}'` }}>{thumb}</div>
      ) : (
        <button type="button" className="projects-thumb" onClick={onOpen} aria-label={`Open ${entry.name}`} style={{ fontFamily: `'${baseName}'` }}>{thumb}</button>
      )}
      <div className="projects-card-body">
        {renaming ? (
          <input className="projects-rename" autoFocus defaultValue={entry.name} aria-label="Project name"
            onBlur={(event) => { const value = event.target.value.trim(); if (value && value !== entry.name) onRename(entry.id, value); setRenaming(false) }}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') setRenaming(false) }} />
        ) : trash ? (
          <span className="projects-name">{entry.name}</span>
        ) : (
          <button type="button" className="projects-name" onClick={onOpen} title="Open">{entry.name}</button>
        )}
        <span className="projects-meta">{trash ? `Deleted ${timeAgo(entry.deletedAt)}` : `${entry.id === currentId ? 'Current · ' : ''}${baseName} · Updated ${timeAgo(entry.savedAt)}`}</span>
      </div>
      {trash ? (
        <div className="projects-trash-actions">
          <button type="button" onClick={() => onRestore(entry.id)}>Restore</button>
          <button type="button" onClick={() => { if (window.confirm(`Delete “${entry.name}” forever?`)) onDeleteForever(entry.id) }}>Delete forever</button>
        </div>
      ) : (
        <div className="projects-card-menu" ref={menuRef}>
          <button type="button" className="projects-menu-btn" aria-label={`Actions for ${entry.name}`} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><MoreHorizontal size={15} /></button>
          {menuOpen ? (
            <div className="projects-menu" role="menu">
              <button type="button" onClick={() => { setMenuOpen(false); onOpen() }}>Open</button>
              <button type="button" onClick={() => { setMenuOpen(false); setRenaming(true) }}>Rename</button>
              <button type="button" onClick={() => { setMenuOpen(false); onDuplicate(entry) }}>Duplicate</button>
              <button type="button" onClick={() => { setMenuOpen(false); onDelete(entry) }}>Delete</button>
            </div>
          ) : null}
        </div>
      )}
    </article>
  )
}

export default function ProjectsDashboard() {
  const navigate = useNavigate()
  const { project, loadProject, setName } = useTypeProject()
  const [view, setView] = useState('dashboard')
  const [library, setLibrary] = useState([])
  const [trash, setTrash] = useState([])
  const refresh = () => { setLibrary(listProjects()); setTrash(listTrash()) }
  useEffect(() => {
    refresh()
    // The current project is upserted into the library ~2s after its last
    // edit (TypeProjectContext) — re-read once so it shows up here.
    const timer = window.setTimeout(refresh, 2500)
    return () => window.clearTimeout(timer)
  }, [])
  const openSaved = (entry) => { loadProject(entry); navigate('/studio?panel=basefont') }
  const startNew = () => {
    const name = window.prompt('Name your new font', 'New Font')
    if (!name?.trim()) return
    const next = createProject({ name: name.trim() })
    saveProject(next)
    loadProject(next)
    navigate('/studio?panel=basefont')
  }
  const shown = view === 'recents' ? library.slice(0, 12) : library
  const title = view === 'dashboard' ? 'Dashboard' : view === 'recents' ? 'Recents' : 'Deleted'
  const subtitle = view === 'dashboard'
    ? 'All your fonts, most recent first. Saved here in this browser.'
    : view === 'recents'
      ? 'Your most recently updated fonts.'
      : 'Deleted fonts. Restore one, or delete it forever.'
  return (
    <div className="studio-shell">
      <StudioHeader breadcrumb="Projects" actions={<Button size="sm" variant="light" onClick={startNew}><Plus size={13} aria-hidden="true" /> New project</Button>} />
      <StudioLinkBar />
      <main id="main" className="projects-layout">
        <nav className="projects-sidebar" aria-label="Projects">
          <button type="button" className={view === 'dashboard' ? 'is-active' : ''} onClick={() => setView('dashboard')}><LayoutGrid size={14} aria-hidden="true" /> Dashboard</button>
          <button type="button" className={view === 'recents' ? 'is-active' : ''} onClick={() => setView('recents')}><Clock size={14} aria-hidden="true" /> Recents</button>
          <span className="projects-sidebar-label">FOLDERS</span>
          <button type="button" className={view === 'deleted' ? 'is-active' : ''} onClick={() => setView('deleted')}><Trash2 size={14} aria-hidden="true" /> Deleted{trash.length ? ` (${trash.length})` : ''}</button>
        </nav>
        <section className="projects-main">
          <div className="projects-head">
            <div><Eyebrow>PROJECTS</Eyebrow><h1>{title}</h1><span>{subtitle}</span></div>
            <Button size="sm" variant="light" onClick={startNew}><Plus size={13} aria-hidden="true" /> New project</Button>
          </div>
          {view === 'deleted' ? (
            trash.length ? (
              <div className="projects-grid">
                {trash.map((entry) => <ProjectCard key={entry.id} entry={entry} trash onRestore={(id) => { restoreProject(id); refresh() }} onDeleteForever={(id) => { deleteForever(id); refresh() }} />)}
              </div>
            ) : (
              <div className="studio-project-empty"><p>Trash is empty.</p><span>Deleted fonts land here, and can be restored.</span></div>
            )
          ) : shown.length ? (
            <div className="projects-grid">
              {shown.map((entry) => (
                <ProjectCard key={entry.id} entry={entry} currentId={project.id}
                  onOpen={() => openSaved(entry)}
                  onRename={(id, name) => { if (id === project.id) setName(name); renameProject(id, name); refresh() }}
                  onDuplicate={(item) => { duplicateProject(item); refresh() }}
                  onDelete={(item) => { trashProject(item.id); refresh() }} />
              ))}
            </div>
          ) : (
            <div className="studio-project-empty"><p>No saved fonts yet.</p><span>Make a font, then come back — it saves itself here.</span><div style={{ marginTop: 12 }}><Button size="sm" variant="light" onClick={startNew}><Plus size={13} aria-hidden="true" /> New project</Button></div></div>
          )}
        </section>
      </main>
    </div>
  )
}
