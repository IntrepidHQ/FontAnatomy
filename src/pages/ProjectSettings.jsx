import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CreditCard, Fingerprint, Layers, Moon, Sun } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { ALL_FONTS } from '../data/packs.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'

export default function ProjectSettings() {
  const { project, base, updateProject } = useTypeProject()
  const [theme, setTheme] = useState(() => window.localStorage.getItem('craydl-theme') || 'dark')
  const [card, setCard] = useState('4242')
  const [billingEmail, setBillingEmail] = useState('studio@craydl.type')
  const catalog = ALL_FONTS.find((font) => font.baseId === project.baseId)
  const output = project.familyName || `Craydl ${project.name || 'Untitled'}`
  const fallback = `Craydl ${project.name || 'Untitled'}`

  useEffect(() => {
    document.title = 'Project settings — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  return (
    <div className="studio-shell">
      <StudioHeader breadcrumb="Project settings" statuses={['shared']} actions={<Button as={Link} to="/studio?panel=basefont" variant="light" size="sm">Back to Type Lab</Button>} />
      <StudioLinkBar />
      <main id="main" className="settings-page">
        <div className="settings-head">
          <div>
            <Eyebrow>NAMES</Eyebrow>
            <h1>Name your font.</h1>
            <p>
              Use one name in the Studio and another in the font file. Keep it simple.
            </p>
          </div>
          
        </div>

        <div className="settings-grid">
          <section className="settings-card" aria-labelledby="settings-form-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-form-title">NAMES</p><Fingerprint size={14} aria-hidden="true" /></div>
            <label className="settings-field">
              <span>PROJECT NAME</span>
              <input value={project.name} maxLength={40} onChange={(event) => updateProject({ name: event.target.value })} placeholder="Funnel Display Study" />
              <small>Use this name inside the Studio.</small>
            </label>
            <label className="settings-field">
              <span>FONT NAME</span>
              <input value={project.familyName} maxLength={48} onChange={(event) => updateProject({ familyName: event.target.value })} placeholder={fallback} />
              <small>This name goes in the font file.</small>
            </label>
            <label className="settings-field">
              <span>STYLE</span>
              <input value={project.styleName} maxLength={24} onChange={(event) => updateProject({ styleName: event.target.value })} placeholder="Regular" />
              <small>Examples: Regular, Bold, Italic.</small>
            </label>
            <div className="settings-actions">
              <Button as={Link} to="/studio?panel=glyphs" variant="secondary" size="sm">Inspect in Bench <ArrowRight size={14} aria-hidden="true" /></Button>
              <Button as={Link} to="/studio?panel=export" variant="secondary" size="sm">Project Library <Layers size={14} aria-hidden="true" /></Button>
            </div>
          </section>

          <section className="settings-card" aria-labelledby="settings-map-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-map-title">NAMES AT A GLANCE</p><BadgeCheck size={14} aria-hidden="true" /></div>
            <div className="settings-map">
              <div><span>BASE FONT</span><strong>{catalog?.family?.replace(/['"]/g, '') || '—'}</strong><small>The font you started with.</small></div>
              <div><span>STUDIO NAME</span><strong>{project.name}</strong><small>The name you see in the Studio.</small></div>
              <div><span>FONT FILE NAME</span><strong>{output}</strong><small>The name inside the font file.</small></div>
            </div>
            <p className="settings-note">The base font keeps its own name. Your project can have a new name.</p>
          </section>
        </div>

        <div className="settings-grid settings-extra">
          <section className="settings-card" aria-labelledby="settings-appearance-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-appearance-title">APPEARANCE</p>{theme === 'dark' ? <Moon size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}</div>
            <p className="settings-copy">Choose a light or dark screen. Your font does not change.</p>
            <div className="settings-theme-row">
              <button type="button" className={theme === 'dark' ? 'is-active' : ''} aria-pressed={theme === 'dark'} onClick={() => { setTheme('dark'); document.documentElement.dataset.theme = 'dark'; window.localStorage.setItem('craydl-theme', 'dark') }}><Moon size={13} aria-hidden="true" /> Dark</button>
              <button type="button" className={theme === 'light' ? 'is-active' : ''} aria-pressed={theme === 'light'} onClick={() => { setTheme('light'); document.documentElement.dataset.theme = 'light'; window.localStorage.setItem('craydl-theme', 'light') }}><Sun size={13} aria-hidden="true" /> Light</button>
            </div>
            <p className="settings-note">This setting only changes how the Studio looks.</p>
          </section>

          <section className="settings-card" aria-labelledby="settings-billing-title">
            <div className="settings-card-head"><p className="eyebrow" id="settings-billing-title">BILLING</p><CreditCard size={14} aria-hidden="true" /></div>
            <div className="settings-billing-row"><span>PLAN</span><strong>Studio Test</strong><small>No charge · beta</small></div>
            <div className="settings-billing-row"><span>CARD</span><strong>Visa •••• {card}</strong><small>Demo payment method</small></div>
            <label className="settings-field settings-inline"><span>BILLING EMAIL</span><input value={billingEmail} onChange={(event) => setBillingEmail(event.target.value)} /></label>
            <div className="settings-actions"><button type="button" className="btn btn-dark-secondary btn-sm" onClick={() => setCard(String(Math.floor(1000 + Math.random() * 9000)))}>Replace demo card</button></div>
            <p className="settings-note">Demo only. No money will be charged.</p>
          </section>
        </div>

        <div className="settings-footer">
          <p>Base: {base.name} · {base.license}. Modifying an OFL base requires keeping attribution and avoiding reserved names; this settings page only handles your working and output names.</p>
          <Link to="/studio?panel=basefont" className="text-link">Back to the drawing <ArrowRight size={13} aria-hidden="true" /></Link>
        </div>
      </main>
    </div>
  )
}
