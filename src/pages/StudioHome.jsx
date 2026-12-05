import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Download, Image, LayoutTemplate, NotebookPen, PenTool } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

const ACTIONS = [
  { to: '/studio/remix', icon: PenTool, label: 'Base', note: 'Tune the Google source and FX', dark: true },
  { to: '/studio/brief', icon: Compass, label: 'Brief', note: 'Personality, matrix, reference master' },
  { to: '/studio/preview', icon: Image, label: 'Preview', note: 'Poster, waterfall, 3D extrude' },
  { to: '/studio/canvas', icon: LayoutTemplate, label: 'Canvas', note: 'Set the type in motion' },
  { to: '/studio/build', icon: Download, label: 'Export', note: 'Build and inspect the OTF' },
]

export default function StudioHome() {
  const { project, base } = useTypeProject()
  const { family, status } = useProjectFont(project)
  const fontFamily = family ? `'${family}', '${base.name}'` : `'${base.name}'`
  const latest = project.versions?.[0]

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Studio"
        statuses={['ready']}
        actions={<Button as={Link} to="/studio/remix" variant="light" size="sm">Open Base <ArrowRight size={13} aria-hidden="true" /></Button>}
      />
      <StudioLinkBar />
      <main id="main" className="studio-home">
        <section className="studio-home-hero">
          <div className="studio-home-copy">
            <Eyebrow>THE WORKBENCH — CURRENT PROJECT</Eyebrow>
            <h1>Type is the work.<br />The studio is the desk.</h1>
            <p>
              Tune the base, test the anatomy and export the proof — or start with a brief
              and send it to Base. Everything writes back to <strong>{project.name}</strong>.
            </p>
            <div className="studio-home-actions">
              <Button as={Link} to="/studio/remix" variant="light">Open the Base <ArrowRight size={14} aria-hidden="true" /></Button>
              <Button as={Link} to="/studio/brief" variant="dark-secondary">Start with a brief</Button>
            </div>
            <div className="studio-home-meta">
              <span>PROJECT · {project.name}</span>
              <span>BASE · {base.name}</span>
              <span>{status.toUpperCase()}</span>
            </div>
          </div>
          <div className="studio-home-specimen" style={{ fontFamily }}>
            <span className="studio-home-specimen-label">CURRENT / {base.name}</span>
            <div className="studio-home-aa">Aa</div>
            <p>Type has a voice.</p>
            <span className="studio-home-proof">PROOF ONLY · NO RELEASE CLAIM</span>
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
            <div className="studio-home-panel-head"><p className="eyebrow">PROJECT STATE</p><span>{project.glyphEdits ? Object.keys(project.glyphEdits).length : 0} EDITED</span></div>
            <h2>{project.name}</h2>
            <p>{base.name} · {project.params?.mono ? 'monospace' : 'proportional'} · {project.versions?.length || 0} saved versions</p>
            <div className="studio-home-links">
              <Link to="/studio/settings" className="text-link">Project settings <ArrowRight size={11} aria-hidden="true" /></Link>
              <Link to="/studio/anatomy" className="text-link">Anatomy notes <NotebookPen size={11} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="studio-home-panel">
            <div className="studio-home-panel-head"><p className="eyebrow">LATEST VERSION</p><span>{latest ? 'SAVED' : 'NONE'}</span></div>
            <h2>{latest?.label || 'No snapshot yet'}</h2>
            <p>{latest ? `${latest.name} · ${new Date(latest.createdAt).toLocaleDateString()}` : 'Save a version in Base or Bench to keep this drawing.'}</p>
            <Link to="/studio/bench" className="text-link">Open Type Bench <ArrowRight size={11} aria-hidden="true" /></Link>
          </div>
          <div className="studio-home-panel">
            <div className="studio-home-panel-head"><p className="eyebrow">WHERE TO GO NEXT</p><span>PROOF</span></div>
            <h2>Make the system visible.</h2>
            <p>The matrix now builds from clean reference masters, not a live-traced outline blend.</p>
            <Link to="/studio/brief" className="text-link">Open the matrix <ArrowRight size={11} aria-hidden="true" /></Link>
          </div>
        </section>
      </main>
    </div>
  )
}
