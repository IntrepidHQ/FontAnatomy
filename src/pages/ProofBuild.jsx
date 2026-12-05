import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clipboard,
  Download,
  FileType2,
  RefreshCw,
  Type,
} from 'lucide-react'
import { REMIX_CHARS } from '../engine/remix.js'
import { validateProofFont } from '../engine/proof-font.js'
import { Button, Eyebrow, useToast } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'

const STEPS = [
  ['Read the project', 'The shared Base project, as it is on screen'],
  ['Compile the font', 'Remix or merge build from the project DNA'],
  ['Check the geometry', 'Contours, bounds, advances, vertical metrics'],
  ['Load the preview', 'FontFace load from the compiled buffer'],
  ['Verify the OTF', 'Browser-side cmap check on the same buffer'],
  ['Proof ready', 'Installable file and QA record'],
]

function bytesLabel(bytes) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

export default function ProofBuild() {
  const { show } = useToast()
  const { project, base } = useTypeProject()
  // The export builds from the same shared project the Base, Merge and
  // Preview screens edit — the hook compiles it and registers the FontFace.
  const { family, buffer, stats, status: hookStatus } = useProjectFont(project)
  const previewFamily = family
  const [buildKey, setBuildKey] = useState(0)
  const [validation, setValidation] = useState(null)
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [error, setError] = useState('')

  const styleLabel = stats?.styleName || 'Regular'

  useEffect(() => {
    document.title = 'Proof build — Craydl Studio'
  }, [])

  // While the project font recompiles, drop the previous build's QA record
  // and download link so the panel never shows stale results as current.
  useEffect(() => {
    if (hookStatus === 'rendering' || hookStatus === 'idle') {
      setValidation(null)
      setDownloadUrl(null)
    }
  }, [hookStatus])

  // Validate the compiled buffer and mint the download URL from that same
  // buffer. "Build again" bumps buildKey to re-validate and re-issue the
  // URL; the hook itself only recompiles when the project changes.
  useEffect(() => {
    if (!buffer) {
      setValidation(null)
      setDownloadUrl(null)
      return undefined
    }
    let cancelled = false
    let url = null
    setValidation(null)
    setError('')
    try {
      const checked = validateProofFont(buffer)
      if (cancelled) return undefined
      setValidation(checked)
      url = URL.createObjectURL(new Blob([buffer], { type: 'font/otf' }))
      setDownloadUrl(url)
    } catch (validationError) {
      if (!cancelled) {
        setValidation(null)
        setError(validationError instanceof Error ? validationError.message : String(validationError))
      }
    }
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [buffer, buildKey])

  const status = hookStatus === 'error' || (error && !validation)
    ? 'failed'
    : hookStatus === 'ready' && validation
      ? 'ready'
      : 'building'
  const errorMessage = hookStatus === 'error'
    ? 'The project font could not be built in this browser. Change a Base control or reload the page to try again.'
    : error
  const step = status === 'ready' ? 5
    : hookStatus === 'error' ? 1
    : error ? 4
    : hookStatus === 'rendering' ? 1
    : hookStatus === 'ready' ? 4
    : 0

  // QA record, mapped from the compiled project font. Merge builds carry no
  // per-glyph stats array, so contour/point totals show as '—' for merges.
  const glyphStats = Array.isArray(stats?.stats) ? stats.stats : []
  const totalContours = glyphStats.reduce((sum, entry) => sum + (entry.contours || 0), 0)
  const totalPoints = glyphStats.reduce((sum, entry) => sum + (entry.points || 0), 0)
  const glyphCount = stats?.glyphs ? stats.glyphs.length : null
  const proofCharacters = stats?.charCount ?? null
  const kernPairs = stats?.kernPairs ?? null
  const fileBytes = buffer ? buffer.byteLength : null

  const allPass = Boolean(
    validation?.hasA && validation?.hasZ && validation?.hasLowercase
    && validation?.hasZero && validation?.hasNine && validation?.hasSpace
    && (validation?.kernPairs || 0) > 0
    && (glyphCount == null || validation?.glyphCount === glyphCount),
  )

  const copyName = async () => {
    const name = stats?.familyName || 'Craydl Proof'
    try {
      await navigator.clipboard.writeText(name)
      show(`Font family name copied: ${name}.`)
    } catch {
      show('Could not copy to the clipboard in this browser.')
    }
  }

  const logState = (index) => {
    if (status === 'failed' && index === step) return 'failed'
    if (status === 'ready' || index < step) return 'done'
    if (index === step) return 'active'
    return 'pending'
  }


  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb={`${base.name} / Proof build`}
        statuses={status === 'ready' ? ['ready'] : status === 'failed' ? ['failed'] : ['building']}
        actions={(
          <Button as={Link} to="/studio/remix" variant="dark-secondary" size="sm">
            <ArrowLeft size={14} aria-hidden="true" /> Back to Base
          </Button>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="proof-page">
        <div className="proof-head">
          <div>
            <Eyebrow>PROOF BUILD — A–Z, a–z, 0–9</Eyebrow>
            <h1>Build the proof.</h1>
            <p>One project. One static OTF. Real outlines, real cmap, real metrics.</p>
          </div>
          <div className="proof-head-meta">
            <span className="proof-state" role="status" aria-live="polite">{status === 'ready' ? 'READY' : status === 'failed' ? 'FAILED' : 'BUILDING'}</span>
            <span>{base.name} · {styleLabel}</span><span>{base.note}</span>
          </div>
        </div>

        <div className="proof-grid">
          <aside className="proof-panel proof-left" aria-labelledby="build-log-title">
            <div className="proof-panel-head">
              <div><p className="eyebrow" id="build-log-title">BUILD LOG</p><span>{status === 'ready' ? '6 / 6 checks' : status === 'failed' ? 'STOPPED' : `${Math.min(step + 1, 6)} / 6`}</span></div>
              <span className={`proof-dot proof-dot-${status}`} aria-hidden="true" />
            </div>
            <ol className="build-log">
              {STEPS.map(([title, detail], index) => (
                <li key={title} className={`build-step is-${logState(index)}`}>
                  <span className="build-step-marker" aria-hidden="true">{logState(index) === 'done' ? <Check size={10} /> : String(index + 1).padStart(2, '0')}</span>
                  <span><strong>{title}</strong><small>{detail}</small></span>
                </li>
              ))}
            </ol>
            <div className="proof-dna">
              <p className="eyebrow">DNA SNAPSHOT</p>
              <div className="proof-dna-grid">
                <div><span>WEIGHT</span><strong>{project.params.weight}</strong></div>
                <div><span>CONTRAST</span><strong>{Number(project.params.contrast).toFixed(2)}</strong></div>
                <div><span>WIDTH</span><strong>{project.params.width}</strong></div>
                <div><span>SLANT</span><strong>{project.params.slant}°</strong></div>
                <div><span>SERIFS</span><strong>{project.params.serifs}</strong></div>
                <div><span>THICKNESS</span><strong>{project.params.thickness}</strong></div>
              </div>
            </div>
          </aside>

          <section className="proof-panel proof-center" aria-labelledby="proof-preview-title">
            <div className="proof-panel-head">
              <div><p className="eyebrow" id="proof-preview-title">GENERATED PROOF</p><span>{previewFamily ? 'LIVE FONTFACE' : 'GENERATING…'}</span></div>
              <span className="proof-badge">PROOF ONLY</span>
            </div>
            <div className="proof-preview-stage">
              <div
                className="proof-display"
                style={{ fontFamily: previewFamily ? `'${previewFamily}', 'Funnel Display'` : "'Funnel Display'" }}
              >
                Aa Bb Cc Dd
              </div>
              <div className="proof-digits" style={{ fontFamily: previewFamily ? `'${previewFamily}', 'Funnel Display'` : "'Funnel Display'" }}>
                0123456789
              </div>
              <p className="proof-preview-caption">A–Z · a–z · 0–9 · space · hyphen · period — rendered with the generated OTF, not the stand-in.</p>
            </div>
            <div className="proof-glyph-grid" role="group" aria-label="Generated proof glyph set">
              {REMIX_CHARS.split('').map((char, index) => (
                <div key={`${char}-${index}`} className="proof-glyph" style={{ fontFamily: previewFamily ? `'${previewFamily}', 'Funnel Display'` : "'Funnel Display'" }} aria-label={char === ' ' ? 'space' : char}>
                  {char === ' ' ? '·' : char}
                </div>
              ))}
            </div>
            <div className="proof-actions">
              {status === 'ready' && downloadUrl && stats ? (
                <Button as="a" href={downloadUrl} download={stats.fileName} variant="light">
                  <Download size={15} aria-hidden="true" /> Download OTF
                </Button>
              ) : (
                <Button variant="light" disabled>{status === 'failed' ? 'Build failed' : 'Building…'}</Button>
              )}
              <Button variant="dark-secondary" onClick={() => setBuildKey((current) => current + 1)} disabled={status === 'building'}>
                <RefreshCw size={14} aria-hidden="true" /> Build again
              </Button>
              <button type="button" className="text-link proof-copy" onClick={copyName}>
                <Clipboard size={13} aria-hidden="true" /> Copy family name
              </button>
            </div>
            {status === 'failed' && errorMessage ? <p className="proof-error" role="alert"><AlertTriangle size={13} aria-hidden="true" /> {errorMessage}</p> : null}
            {status === 'ready' ? (
              <p className="proof-install-note">
                Install the OTF to test it in Font Book, Word, Figma or a browser. This proof has {stats?.charCount || 65} characters,
                one weight, no GPOS class kerning and no variable axes.
              </p>
            ) : null}
          </section>

          <aside className="proof-panel proof-right" aria-labelledby="proof-qa-title">
            <div className="proof-panel-head">
              <div><p className="eyebrow" id="proof-qa-title">QA RECORD</p><span>{allPass ? 'ALL CHECKS PASS' : status === 'ready' ? 'REVIEW' : 'PENDING'}</span></div>
              {allPass ? <span className="qa-pass"><Check size={10} /> PASS</span> : <span className="qa-wait">WAIT</span>}
            </div>
            <dl className="proof-qa-list">
              <div><dt>FORMAT</dt><dd>OpenType / CFF</dd></div>
              <div><dt>FAMILY</dt><dd>{stats?.familyName || 'Craydl Proof'}</dd></div>
              <div><dt>STYLE</dt><dd>{validation?.style || stats?.styleName || 'Regular'}</dd></div>
              <div><dt>UNITS PER EM</dt><dd>{validation?.unitsPerEm || 1000}</dd></div>
              <div><dt>GLYPHS</dt><dd>{glyphCount || '—'} <span>incl. .notdef</span></dd></div>
              <div><dt>PROOF CHARS</dt><dd>{proofCharacters || '—'}</dd></div>
              <div><dt>CONTOURS</dt><dd>{totalContours ? totalContours.toLocaleString() : '—'}</dd></div>
              <div><dt>POINTS</dt><dd>{totalPoints ? totalPoints.toLocaleString() : '—'}</dd></div>
              <div><dt>FILE SIZE</dt><dd>{bytesLabel(fileBytes)}</dd></div>
              <div><dt>KERNING</dt><dd>{kernPairs || '—'} basic pairs</dd></div>
            </dl>
            <div className="proof-checks">
              {[
                ['OTF parsed', Boolean(validation?.parsed)],
                ['A–Z cmap', Boolean(validation?.hasA && validation?.hasZ)],
                ['0–9 cmap', Boolean(validation?.hasZero && validation?.hasNine)],
                ['Space present', Boolean(validation?.hasSpace)],
                ['Finite outlines', Boolean(totalPoints)],
                ['Lowercase cmap', Boolean(validation?.hasLowercase)],
                ['Kerning pairs', Boolean(validation?.kernPairs)],
                ['File compiled', Boolean(fileBytes)],
              ].map(([label, ok]) => (
                <div key={label} className={ok ? 'check-pass' : 'check-pending'}>
                  {ok ? <Check size={11} aria-hidden="true" /> : <span aria-hidden="true">·</span>}
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="proof-warning">
              <p className="eyebrow">WHAT THIS DOES NOT PROVE</p>
              <p>No GPOS class kerning, OpenType features, six masters, interpolation, hinting, fontbakery, OTS, or Windows install test yet. This is a single-weight proof, not the Founding Pack.</p>
            </div>
            <div className="proof-file-note">
              <FileType2 size={15} aria-hidden="true" />
              <p>{stats?.fileName || 'CraydlProof-Basic-Latin.otf'}<br /><span>Generated locally in the browser. Nothing is uploaded.</span></p>
            </div>
            <div className="proof-type-icon" aria-hidden="true"><Type size={16} /></div>
          </aside>
        </div>
      </main>
    </div>
  )
}
