import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Compass, Download, FolderOpen, Image, NotebookPen, PenTool, Upload } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'
import { BASE_BY_ID, registerFontFile } from '../engine/base-fonts.js'
import { createProject } from '../project/params.js'
import { duplicateProject, listProjects, saveProject, trashProject } from '../project/library.js'

const ACTIONS = [
  { to: '/studio?panel=basefont', icon: Compass, label: 'Base font', note: 'Pick a style and a font.', dark: true },
  { to: '/projects', icon: FolderOpen, label: 'Projects', note: 'All your fonts.' },
  { to: '/studio?panel=export', icon: Download, label: 'Save', note: 'Save your font.' },
]

export default function StudioHome() {
  const navigate = useNavigate()
  const { project, base, loadProject } = useTypeProject()
  const { family, status } = useProjectFont(project)
  const fontFamily = family ? `'${family}', '${base.name}'` : `'${base.name}'`
  const displayName = project.name.replace(/^Kessel Study$/i, 'Funnel Display Study')
  const latest = project.versions?.[0]
  const [uploadError, setUploadError] = useState('')
  const [library, setLibrary] = useState([])

  useEffect(() => { setLibrary(listProjects()) }, [])

  const refreshLibrary = () => setLibrary(listProjects())

  const saveCurrent = () => {
    saveProject(project)
    refreshLibrary()
  }

  const startNew = () => {
    const name = window.prompt('Name your new font', 'New Font')
    if (!name?.trim()) return
    const next = createProject({ name: name.trim() })
    loadProject(next)
    navigate('/studio?panel=basefont')
  }

  const openSaved = (entry) => {
    loadProject(entry)
    navigate('/studio?panel=basefont')
  }

  const copySaved = (entry) => {
    duplicateProject(entry)
    refreshLibrary()
  }

  const deleteSaved = (entry) => {
    if (!window.confirm(`Delete “${entry.name}”? It goes to the dashboard trash, where you can restore it.`)) return
    trashProject(entry.id)
    refreshLibrary()
  }

  // Your own font becomes a real base: register it, then open Base with it selected.
  const handleUpload = async (file) => {
    if (!file) return
    try {
      const entry = await registerFontFile(file)
      navigate(`/studio/remix?base=${entry.id}`)
    } catch (error) {
      setUploadError(error?.message || 'That file could not be used as a base.')
    }
  }

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Studio"
        statuses={['ready']}
        actions={<Button as={Link} to="/studio?panel=basefont" variant="light" size="sm">Base font <ArrowRight size={13} aria-hidden="true" /></Button>}
      />
      <StudioLinkBar />
      <main id="main" className="studio-home">
        <section className="studio-home-hero">
          <div className="studio-home-copy">
            <Eyebrow>YOUR TYPE STUDIO</Eyebrow>
            <h1>Make a font.<br />See it. Use it.</h1>
            <p>
              Pick a font. Change it. Look at it. Save it.
              Every change goes to <strong>{displayName}</strong>.
            </p>
            <div className="studio-home-actions">
              <Button as={Link} to="/studio?panel=basefont" variant="light">Base font <ArrowRight size={14} aria-hidden="true" /></Button>
              <Button as={Link} to="/studio?panel=basefont" variant="dark-secondary">Open the font</Button>
              <label className="btn btn-dark-secondary studio-home-upload">
                <Upload size={14} aria-hidden="true" /> Start from your own font
                <input
                  type="file"
                  accept=".otf,.ttf,.woff2"
                  className="remix-base-upload-input"
                  aria-label="Upload your own font as a remix base"
                  onChange={(event) => { handleUpload(event.target.files?.[0]); event.target.value = '' }}
                />
              </label>
            </div>
            {uploadError ? (
              <p className="studio-home-upload-error" role="alert">{uploadError}</p>
            ) : (
              <p className="studio-home-upload-note">Have your own font? Upload it and change it here.</p>
            )}
          </div>
          <div className="studio-home-specimen" style={{ fontFamily }}>
            <span className="studio-home-specimen-label">YOUR FONT</span>
            <div className="studio-home-aa">Aa</div>
            <p>Type has a voice.</p>
            <span className="studio-home-proof">Test font only.</span>
          </div>
        </section>

        <section className="studio-home-grid" aria-label="Studio actions">
          {ACTIONS.map(({ to, icon: Icon, label, note, dark }) => (
            <Link key={to} to={to} className={`studio-home-card ${dark ? 'is-primary' : ''}`}>
              <Icon size={18} aria-hidden="true" />
              <strong>{label}</strong>
              <small>{note}</small>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ))}
        </section>

        <section className="studio-home-lower">
          <div className="studio-home-panel">
            <div className="studio-home-panel-head"><p className="eyebrow">THIS FONT</p></div>
            <h2>{displayName}</h2>
            <p>{base.name} · {project.versions?.length || 0} saved copies</p>
            <div className="studio-home-links">
              <Link to="/studio/settings" className="text-link">Project settings <ArrowRight size={11} aria-hidden="true" /></Link>
              <Link to="/studio/anatomy" className="text-link">Parts and notes <NotebookPen size={11} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="studio-home-panel">
            <div className="studio-home-panel-head"><p className="eyebrow">SAVED COPY</p></div>
            <h2>{latest?.label || 'No saved copy yet'}</h2>
            <p>{latest ? `${latest.name} · ${new Date(latest.createdAt).toLocaleDateString()}` : 'Save a copy to keep this drawing.'}</p>
            <Link to="/studio?panel=glyphs" className="text-link">Open Letters <ArrowRight size={11} aria-hidden="true" /></Link>
          </div>
          <div className="studio-home-panel">
            <div className="studio-home-panel-head"><p className="eyebrow">NEXT STEP</p></div>
            <h2>Try a new style.</h2>
            <p>The style map uses clean fonts. No messy tracing.</p>
            <Link to="/studio?panel=basefont" className="text-link">Open the style map <ArrowRight size={11} aria-hidden="true" /></Link>
          </div>
        </section>
        <section className="studio-projects" id="projects" aria-labelledby="projects-title">
          <div className="studio-projects-head">
            <div><p className="eyebrow" id="projects-title">PROJECTS</p><h2>Your saved fonts.</h2><span>Open one, copy it, or delete it. Saved here in this browser.</span><div><Link to="/projects" className="text-link">Open the dashboard <ArrowRight size={11} aria-hidden="true" /></Link></div></div>
            <div className="studio-projects-actions">
              <Button size="sm" variant="light" onClick={saveCurrent}>Save this font</Button>
              <Button size="sm" variant="dark-secondary" onClick={startNew}>New font</Button>
            </div>
          </div>
          {library.length ? (
            <div className="studio-project-grid">
              {library.map((entry) => (
                <article className="studio-project-card" key={entry.id}>
                  <div className="studio-project-specimen" style={{ fontFamily: `'${BASE_BY_ID[entry.baseId]?.name || 'Funnel Display'}'` }}>Aa</div>
                  <div className="studio-project-copy"><strong>{entry.name}</strong><span>{BASE_BY_ID[entry.baseId]?.name || 'Font'}</span></div>
                  <div className="studio-project-actions"><button type="button" onClick={() => openSaved(entry)}>Open</button><button type="button" onClick={() => copySaved(entry)}>Copy</button><button type="button" onClick={() => deleteSaved(entry)}>Delete</button></div>
                </article>
              ))}
            </div>
          ) : (
            <div className="studio-project-empty"><p>No saved fonts yet.</p><span>Make a font, then press “Save this font”.</span></div>
          )}
        </section>
      </main>
    </div>
  )
}
