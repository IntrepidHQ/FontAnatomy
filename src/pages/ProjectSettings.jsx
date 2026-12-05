import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Fingerprint, Layers } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { ALL_FONTS } from '../data/packs.js'
import { VARIABLE_FAMILIES } from '../data/variable.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'

export default function ProjectSettings() {
  const { project, base, updateProject } = useTypeProject()
  const catalog = ALL_FONTS.find((font) => font.baseId === project.baseId)
  const variable = VARIABLE_FAMILIES.find((entry) => entry.baseId === project.baseId)
  const output = project.familyName || `Craydl ${project.name || 'Untitled'}`
  const fallback = `Craydl ${project.name || 'Untitled'}`

  useEffect(() => {
    document.title = 'Project settings — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  return (
    <div className="studio-shell">
      <StudioHeader breadcrumb="Project settings" statuses={['shared']} actions={<Button as={Link} to="/studio/remix" variant="light" size="sm">Open Base editor</Button>} />
      <StudioLinkBar />
      <main id="main" className="settings-page">
        <div className="settings-head">
          <div>
            <Eyebrow>NAMES — ONE FONT, THREE CONTEXTS</Eyebrow>
            <h1>Name the thing once.</h1>
            <p>
              The catalog, the working project and the variable build are different objects with
              different jobs. Use this page to name the working project and its output without
              creating another “Kessel”.
            </p>
          </div>
          <div className="settings-head-meta"><span>PROJECT · {project.name}</span><span>BASE · {base.name}</span><span>OUTPUT · {output}</span></div>
        </div>

        <div className="settings-grid">
          <section className="settings-card" aria-labelledby="settings-form-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-form-title">EDITABLE NAMES</p><Fingerprint size={14} aria-hidden="true" /></div>
            <label className="settings-field">
              <span>WORKING PROJECT NAME</span>
              <input value={project.name} maxLength={40} onChange={(event) => updateProject({ name: event.target.value })} placeholder="Kessel Study" />
              <small>Shown in the lab, Bench, Project Library and Motion.</small>
            </label>
            <label className="settings-field">
              <span>OUTPUT FAMILY NAME</span>
              <input value={project.familyName} maxLength={48} onChange={(event) => updateProject({ familyName: event.target.value })} placeholder={fallback} />
              <small>The name embedded in the downloaded OTF. Leave blank to use {fallback}.</small>
            </label>
            <label className="settings-field">
              <span>STYLE NAME</span>
              <input value={project.styleName} maxLength={24} onChange={(event) => updateProject({ styleName: event.target.value })} placeholder="Regular" />
              <small>Subfamily name embedded in the font.</small>
            </label>
            <div className="settings-actions">
              <Button as={Link} to="/studio/bench" variant="secondary" size="sm">Inspect in Bench <ArrowRight size={14} aria-hidden="true" /></Button>
              <Button as={Link} to="/studio/custom" variant="secondary" size="sm">Project Library <Layers size={14} aria-hidden="true" /></Button>
            </div>
          </section>

          <section className="settings-card" aria-labelledby="settings-map-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-map-title">NAME MAP</p><BadgeCheck size={14} aria-hidden="true" /></div>
            <div className="settings-map">
              <div><span>CATALOG FAMILY</span><strong>{catalog?.family?.replace(/['"]/g, '') || '—'}</strong><small>Shipped static family, never renamed by this project.</small></div>
              <div><span>WORKING PROJECT</span><strong>{project.name}</strong><small>Your editable copy. This is the identity shared by every lab mode.</small></div>
              <div><span>OUTPUT FAMILY</span><strong>{output}</strong><small>The name inside the downloaded OTF.</small></div>
              <div><span>VARIABLE BUILD</span><strong>{variable ? `${variable.name} · ${variable.family}` : '—'}</strong><small>A fixed-axis build from the compiler. It is a separate artifact, not a third working copy.</small></div>
            </div>
            <p className="settings-note">Kessel the catalog family, Kessel the working study and Kessel VF the variable artifact are deliberately different names. Rename this study here before exporting.</p>
          </section>
        </div>

        <div className="settings-footer">
          <p>Base: {base.name} · {base.license}. Modifying an OFL base requires keeping attribution and avoiding reserved names; this settings page only handles your working and output names.</p>
          <Link to="/studio/remix" className="text-link">Back to the drawing <ArrowRight size={13} aria-hidden="true" /></Link>
        </div>
      </main>
    </div>
  )
}
