import React, { useEffect, useState } from 'react'
import { Check, CircleAlert, CircleX, ShieldCheck } from 'lucide-react'
import { analyzeFont } from '../engine/fontQa.js'

export function FontQa({ buffer, compact = false, label = 'FONT QA' }) {
  const [report, setReport] = useState(null)
  useEffect(() => {
    if (!buffer) { setReport(null); return }
    let active = true
    try { if (active) setReport(analyzeFont(buffer)) } catch { if (active) setReport(null) }
    return () => { active = false }
  }, [buffer])
  if (!buffer || !report) return <div className={`font-qa ${compact ? 'is-compact' : ''}`}><span className="font-qa-badge is-pending">QA PENDING</span></div>
  const state = report.releaseEligible ? 'release' : report.proofEligible ? 'proof' : 'fail'
  const Icon = state === 'release' ? ShieldCheck : state === 'proof' ? CircleAlert : CircleX
  return (
    <div className={`font-qa ${compact ? 'is-compact' : ''} is-${state}`}>
      <div className="font-qa-head">
        <span className="font-qa-badge"><Icon size={11} aria-hidden="true" /> {state === 'release' ? 'RELEASE READY' : state === 'proof' ? 'PROOF ONLY' : 'QA FAILED'}</span>
        <span className="font-qa-score">{report.score}/100</span>
      </div>
      <p className="font-qa-label">{label} · {report.glyphs} glyphs · {report.kernPairs} kern pairs · {report.hasGPOS ? 'GPOS' : 'no GPOS'}</p>
      {!compact ? (
        <details className="font-qa-details">
          <summary>{report.releaseEligible ? 'Release checks' : report.proofEligible ? 'Why this is proof-only' : 'Show blockers'}</summary>
          <div className="font-qa-checks">
            {report.checks.map((check) => (
              <div key={check.id} className={`font-qa-check is-${check.status}`}>
                {check.status === 'pass' ? <Check size={10} aria-hidden="true" /> : <CircleX size={10} aria-hidden="true" />}
                <span>{check.label}</span>
                <small>{check.detail}</small>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}
