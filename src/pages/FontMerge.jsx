import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Download, GitMerge, Image, RefreshCw, Sparkles } from 'lucide-react'
import { Button, Eyebrow, Segmented } from '../components/Ui.jsx'
import { FontQa } from '../components/FontQa.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { BASE_FONTS, BASE_BY_ID } from '../engine/base-fonts.js'

const DEFAULT_A = 'funnel-display'
const DEFAULT_B = 'instrument-serif'

function cleanName(value) {
  return value.trim().replace(/[^a-zA-Z0-9 _-]/g, '').replace(/\s+/g, ' ').slice(0, 48) || 'Craydl Child'
}

function Trait({ label, a, b, suffix = '' }) {
  return (
    <div className="merge-trait">
      <span>{label}</span>
      <strong>{a}{suffix}<em>→</em>{b}{suffix}</strong>
    </div>
  )
}

export default function FontMerge() {
  const { setMergeSource } = useTypeProject()
  const initialQuery = new URLSearchParams(window.location.search)
  const initialA = BASE_BY_ID[initialQuery.get('a')] ? initialQuery.get('a') : DEFAULT_A
  const initialB = BASE_BY_ID[initialQuery.get('b')] ? initialQuery.get('b') : DEFAULT_B
  const initialBlend = initialQuery.get('blend') ? Math.max(0, Math.min(100, Math.round(Number(initialQuery.get('blend')) * 100))) : 50
  const [saved, setSaved] = useState(false)
  const [aId, setAId] = useState(initialA)
  const [bId, setBId] = useState(initialB)
  const [blend, setBlend] = useState(initialBlend)
  const [mode, setMode] = useState('feature')
  const [name, setName] = useState(`${BASE_BY_ID[initialA]?.name || 'Funnel'} ${BASE_BY_ID[initialB]?.name || 'Instrument'}`)
  const [preview, setPreview] = useState('A point of view.')
  const [family, setFamily] = useState(null)
  const [buffer, setBuffer] = useState(null)
  const [stats, setStats] = useState(null)
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const assets = useRef({ face: null, url: null })
  const timer = useRef(0)
  const sequence = useRef(0)
  const a = BASE_BY_ID[aId] || BASE_FONTS[0]
  const b = BASE_BY_ID[bId] || BASE_FONTS[1]
  const displayName = cleanName(name)
  const fileName = `Craydl-${displayName.replace(/\s+/g, '-')}.otf`

  useEffect(() => {
    document.title = 'Merge fonts — Craydl Studio'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      setStatus('merging')
      try {
        const merge = await import('../engine/merge.js')
        const built = await merge.buildMergedFont(aId, bId, blend / 100, { familyName: displayName, fileName, mode })
        const alias = `Craydl Merge ${sequence.current += 1}`
        const blob = new Blob([built.buffer], { type: 'font/otf' })
        const url = URL.createObjectURL(blob)
        const face = new FontFace(alias, `url(${url})`)
        await face.load()
        document.fonts.add(face)
        const old = assets.current
        if (old.face) document.fonts.delete(old.face)
        if (old.url) URL.revokeObjectURL(old.url)
        assets.current = { face, url }
        setFamily(alias)
        setBuffer(built.buffer)
        setStats(built)
        setStatus('ready')
      } catch (error) {
        console.error(error)
        setStatus('error')
      }
    }, 260)
    return () => { if (timer.current) window.clearTimeout(timer.current) }
  }, [aId, bId, blend, displayName, fileName, mode])

  useEffect(() => () => {
    const old = assets.current
    if (old.face) document.fonts.delete(old.face)
    if (old.url) URL.revokeObjectURL(old.url)
  }, [])

  useEffect(() => { setSaved(false) }, [aId, bId, blend, name, mode])

  const saveChild = () => {
    if (!stats) return
    setMergeSource({ aId, bId, blend: blend / 100, familyName: displayName, mode })
    setSaved(true)
    setMessage('Child saved to the shared project. It is now the current project in Canvas and Project Library.')
  }

  const swap = () => {
    setAId(bId)
    setBId(aId)
    setMessage('Swapped skeleton and trait parents.')
  }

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

  const familyStyle = family ? `'${family}', '${a.name}'` : `'${a.name}'`

  return (
    <div className="studio-shell merge-shell">
      <StudioHeader
        breadcrumb="Font Merge"
        statuses={[status === 'ready' ? 'ready' : status === 'error' ? 'failed' : 'draft']}
        actions={<Button as={Link} to="/studio/custom" variant="light" size="sm">Project Library</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="merge-page">
        <div className="merge-head">
          <div>
            <Eyebrow>MERGE — TWO OFL PARENTS, ONE CHILD FAMILY</Eyebrow>
            <h1>Two fonts. One child.</h1>
            <p>
              Parent A supplies the skeleton. Parent B supplies per-glyph widths, proportions and actual
              serif fragments. Every character is mapped one-to-one, normalized, and rebuilt as a
              cohesive third family — with one serif system, not a serif on a serif.
            </p>
          </div>
          <div className="merge-head-meta">
            <span>1 : 1 GLYPH MAP</span>
            <span>{stats?.mapped || 65} / 65 MAPPED</span>
            <span>{status.toUpperCase()}</span>
          </div>
        </div>

        <div className="merge-parents">
          <section className="merge-parent" aria-labelledby="parent-a">
            <div className="merge-parent-head"><span>A</span><p className="eyebrow" id="parent-a">SKELETON PARENT</p><small>{a.kind}</small></div>
            <label className="merge-select">
              <span className="sr-only">Skeleton parent font</span>
              <select value={aId} onChange={(event) => setAId(event.target.value)}>
                {BASE_FONTS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            <div className="merge-parent-specimen" style={{ fontFamily: a.kind === 'serif' ? `'${a.name}', serif` : `'${a.name}', sans-serif` }}>Aa</div>
            <p>{a.note}</p>
            <div className="merge-parent-traits">
              <span>{a.kind} · {a.license}</span>
              <span>{stats?.traitsA ? `x-height ${stats.traitsA.xHeight} · cap ${stats.traitsA.capHeight}` : 'measuring'}</span>
            </div>
          </section>

          <button type="button" className="merge-swap" onClick={swap} aria-label="Swap parents"><ArrowLeftRight size={17} aria-hidden="true" /><span>SWAP</span></button>

          <section className="merge-parent" aria-labelledby="parent-b">
            <div className="merge-parent-head"><span>B</span><p className="eyebrow" id="parent-b">FEATURE PARENT</p><small>{b.kind}</small></div>
            <label className="merge-select">
              <span className="sr-only">Trait parent font</span>
              <select value={bId} onChange={(event) => setBId(event.target.value)}>
                {BASE_FONTS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            <div className="merge-parent-specimen" style={{ fontFamily: b.kind === 'serif' ? `'${b.name}', serif` : `'${b.name}', sans-serif` }}>Aa</div>
            <p>{b.note}</p>
            <div className="merge-parent-traits">
              <span>{b.kind} · {b.license}</span>
              <span>{stats?.traitsB ? `x-height ${stats.traitsB.xHeight} · cap ${stats.traitsB.capHeight}` : 'measuring'}</span>
            </div>
          </section>

          <section className="merge-control" aria-labelledby="merge-control-title">
            <div className="merge-control-head"><p className="eyebrow" id="merge-control-title">CHILD RECIPE</p><GitMerge size={15} aria-hidden="true" /></div>
            <label className="merge-field">
              <span>FAMILY NAME</span>
              <input value={name} maxLength={48} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="merge-field">
              <span>FEATURE TRANSFER <output>{blend}%</output></span>
              <input type="range" min={0} max={100} step={1} value={blend} onChange={(event) => setBlend(Number(event.target.value))} />
            </label>
            <p className="merge-policy">{stats?.policy || 'measuring serif policy'}</p>
            <div className="merge-mode">
              <span>MERGE METHOD</span>
              <Segmented label="Merge method" size="sm" value={mode} onChange={setMode} options={[{ value: 'feature', label: 'Feature composite' }, { value: 'outline', label: 'Reference outline' }]} />
            </div>
            <FontQa buffer={buffer} compact label="CHILD QA" />
            <div className="merge-actions">
              <Button variant="dark-secondary" size="sm" onClick={() => { setBlend(50); setMessage('Reset to a 50 / 50 feature transfer.') }}><RefreshCw size={14} aria-hidden="true" /> Reset</Button>
              <Button variant="light" size="sm" onClick={saveChild} disabled={!stats}>Save child to project</Button>
              {saved ? <Button as={Link} to="/studio/canvas" variant="light" size="sm">Open Canvas</Button> : <Button variant="dark-secondary" size="sm" onClick={download} disabled={!buffer}><Download size={14} aria-hidden="true" /> Download child OTF</Button>}
              {saved ? <Button as={Link} to="/studio/preview?source=current" variant="dark-secondary" size="sm"><Image size={14} aria-hidden="true" /> Preview</Button> : null}
              {saved ? <Button variant="dark-secondary" size="sm" onClick={download} disabled={!buffer}><Download size={14} aria-hidden="true" /> Download OTF</Button> : null}
            </div>
            {message ? <p className="merge-message" role="status">{message}</p> : null}
          </section>
        </div>

        <div className="merge-grid">
          <section className="merge-preview" aria-labelledby="merge-preview-title">
            <div className="merge-preview-head">
              <div><p className="eyebrow" id="merge-preview-title">LIVE CHILD</p><span>{displayName} · {a.name} skeleton · {b.name} traits</span></div>
              <span className="merge-mapped">{stats?.mapped || 65} / 65</span>
            </div>
            <div className="merge-sheet" style={{ fontFamily: familyStyle }} aria-live="polite">
              <div className="merge-word">{preview || 'A point of view.'}</div>
              <div className="merge-alphabet" aria-label="Merged alphabet">
                {'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 - .'.split('').map((char, index) => <span key={`${char}-${index}`}>{char === ' ' ? '·' : char}</span>)}
              </div>
            </div>
          </section>

          <aside className="merge-side">
            <section className="merge-card">
              <div className="merge-card-head"><p className="eyebrow">PREVIEW TEXT</p><span>{preview.length} CHARS</span></div>
              <label className="merge-text">
                <span className="sr-only">Merged font preview text</span>
                <textarea value={preview} rows={3} onChange={(event) => setPreview(event.target.value)} />
              </label>
            </section>
            <section className="merge-card">
              <div className="merge-card-head"><p className="eyebrow">WHAT THE CHILD INHERITS</p><Sparkles size={14} aria-hidden="true" /></div>
              <Trait label="X-height" a={stats?.traitsA?.xHeight || '—'} b={stats?.traitsB?.xHeight || '—'} />
              <Trait label="Cap height" a={stats?.traitsA?.capHeight || '—'} b={stats?.traitsB?.capHeight || '—'} />
              <Trait label="Advance" a={stats?.traitsA?.averageAdvance || '—'} b={stats?.traitsB?.averageAdvance || '—'} />
              <div className="merge-trait"><span>SERIF POLICY</span><strong>{stats?.policy || '—'}</strong></div>
              <p className="merge-note">A is the skeleton. B contributes per-glyph widths and actual serif fragments. Native serifs are protected; the serif fragment is transplanted once only when the skeleton is sans and the donor is serif.</p>
            </section>
            <section className="merge-card">
              <div className="merge-card-head"><p className="eyebrow">LICENCES</p><span>OFL 1.1</span></div>
              <p className="merge-note">Both parents are SIL Open Font License 1.1. The child is renamed and modified. Keep the parent attribution with the OTF. A formal trademark/design review is still required.</p>
              <Link to="/studio/settings" className="text-link">Name the child in Settings <GitMerge size={12} aria-hidden="true" /></Link>
            </section>
          </aside>
        </div>
      </main>
    </div>
  )
}
