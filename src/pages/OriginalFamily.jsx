import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, Image, Play, ShieldAlert } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { FontQa } from '../components/FontQa.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { ORIGINAL_FAMILY } from '../data/original.js'

const STYLES = [
  { label: 'Regular', weight: 400, italic: false },
  { label: 'Medium', weight: 520, italic: false },
  { label: 'Semibold', weight: 640, italic: false },
  { label: 'Italic', weight: 400, italic: true },
]

export default function OriginalFamily() {
  const [buffer, setBuffer] = useState(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    document.title = 'Craydl Aperture — Original studio proof'
    fetch('/fonts/original/Craydl-Aperture-Regular.otf').then((response) => response.arrayBuffer()).then(setBuffer).catch(() => {})
    return () => { document.title = 'Craydl Type Co.' }
  }, [])
  return (
    <div className="studio-shell original-shell">
      <StudioHeader
        breadcrumb="Original 01 / Aperture"
        statuses={['draft']}
        actions={<Button as={Link} to="/studio/canvas" variant="light" size="sm">Open Canvas <ArrowRight size={14} aria-hidden="true" /></Button>}
      />
      <StudioLinkBar />
      <main id="main" className="original-page">
        <div className="original-head">
          <div>
            <Eyebrow>ORIGINAL {ORIGINAL_FAMILY.number} — STUDIO PROOF, NOT STOREFRONT</Eyebrow>
            <h1>{ORIGINAL_FAMILY.name.replace('Craydl ', '')}.</h1>
            <p className="original-tagline">{ORIGINAL_FAMILY.tagline}</p>
          </div>
          <div className="original-status">
            <span><ShieldAlert size={12} aria-hidden="true" /> STUDIO PROOF</span>
            <span>RELEASE GATE · BLOCKED</span>
            <span>86 CHARACTERS</span>
          </div>
        </div>

        <div className="original-hero">
          <div className="original-hero-copy">
            <p className="original-quote">“{ORIGINAL_FAMILY.specimens[0]}<br />{ORIGINAL_FAMILY.specimens[1]}”</p>
            <p className="original-brief">{ORIGINAL_FAMILY.brief.voice}</p>
            <div className="original-actions">
              <Button as={Link} to="/studio/canvas" variant="light" size="sm"><Play size={14} aria-hidden="true" /> Use in Canvas</Button>
              <Button as={Link} to="/studio/preview?source=aperture" variant="dark-secondary" size="sm"><Image size={14} aria-hidden="true" /> Make preview</Button>
              <a className="btn btn-dark-secondary btn-sm" href="/fonts/original/Craydl-Aperture-Regular.otf" download><Download size={14} aria-hidden="true" /> Proof OTF</a>
            </div>
          </div>
          <div className="original-specimen" aria-label="Aperture specimen">
            <div className="original-display" style={{ fontWeight: 400 }}>{ORIGINAL_FAMILY.specimens[2]}</div>
            <div className="original-alphabet">{'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'}</div>
            <div className="original-meta-row"><span>APERTURE / DISPLAY</span><span>REGULAR · MEDIUM · SEMIBOLD · ITALIC</span></div>
          </div>
        </div>

        <div className="original-grid">
          <section className="original-card" aria-labelledby="brief-title">
            <div className="original-card-head"><p className="eyebrow" id="brief-title">DESIGN BRIEF</p><span>01 / 03</span></div>
            <div className="original-brief-block"><span>USE CASE</span><p>{ORIGINAL_FAMILY.brief.use}</p></div>
            <div className="original-brief-block"><span>VOICE</span><p>{ORIGINAL_FAMILY.brief.voice}</p></div>
            <div className="original-brief-block"><span>OPTICAL BEHAVIOUR</span><p>{ORIGINAL_FAMILY.brief.optical}</p></div>
            <div className="original-brief-block"><span>SYSTEM DIFFERENCE</span><p>{ORIGINAL_FAMILY.brief.difference}</p></div>
          </section>

          <section className="original-card" aria-labelledby="system-title">
            <div className="original-card-head"><p className="eyebrow" id="system-title">SYSTEM</p><span>02 / 03</span></div>
            <div className="original-system">
              {ORIGINAL_FAMILY.system.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
            </div>
            <p className="original-source">{ORIGINAL_FAMILY.sourceNote}</p>
          </section>

          <section className="original-card" aria-labelledby="styles-title">
            <div className="original-card-head"><p className="eyebrow" id="styles-title">FAMILY PROOF</p><span>03 / 03</span></div>
            <div className="original-styles">
              {STYLES.map((style) => (
                <div className="original-style" key={style.label}>
                  <div className="original-style-head"><span>{style.label}</span><span>{style.weight}{style.italic ? ' / ITALIC' : ''}</span></div>
                  <div style={{ fontFamily: "'Craydl Aperture'", fontWeight: style.weight, fontStyle: style.italic ? 'italic' : 'normal' }}>Aperture</div>
                </div>
              ))}
            </div>
            <FontQa buffer={buffer} label="APERTURE RELEASE QA" />
          </section>
        </div>

        <section className="original-proof" aria-labelledby="proof-title">
          <div className="original-card-head"><p className="eyebrow" id="proof-title">PROOF & RELEASE GATE</p><Link to="/studio/custom" className="text-link">Project Library <ArrowRight size={12} aria-hidden="true" /></Link></div>
          <div className="original-proof-grid">
            <div><span>STATUS</span><strong>STUDIO PROOF</strong></div>
            <div><span>CHARACTERS</span><strong>86</strong></div>
            <div><span>SOURCE</span><strong>CRAYDL GEOMETRY</strong></div>
            <div><span>STOREFRONT</span><strong>BLOCKED</strong></div>
            <div><span>NEXT GATE</span><strong>LATIN-1 + GPOS</strong></div>
          </div>
          <p className="original-proof-note">This family is deliberately not in the storefront. It is the first original Craydl drawing system and proof. The release gate is blocked until it has full Latin-1 coverage, production punctuation, class kerning/GPOS, GSUB features, and a complete metadata/proof pass.</p>
          {message ? <p className="original-message" role="status">{message}</p> : null}
        </section>
      </main>
    </div>
  )
}
