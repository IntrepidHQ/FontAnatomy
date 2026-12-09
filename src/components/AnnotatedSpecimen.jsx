import React, { useEffect, useMemo, useState } from 'react'
import { Check, Download, Eraser, NotebookPen } from 'lucide-react'
import { Segmented } from './Ui.jsx'
import { GLOSSARY } from '../data/anatomy.js'
import { BASE_FONTS } from '../engine/base-fonts.js'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'
import { DynamicAnatomyStage } from './DynamicAnatomyStage.jsx'

const NOTES_KEY = 'craydl-anatomy-notes-v1'

const CRAYDL_FONTS = [
]

const REFERENCE_FONTS = [
  { id: 'study-locatro', name: 'Craydl Locatro Study', family: "'Craydl Locatro Study'", file: '/fonts/references/Craydl-locatro.otf' },
  { id: 'study-primal', name: 'Craydl Primal Study', family: "'Craydl Primal Study'", file: '/fonts/references/Craydl-primal-sailor.otf' },
  { id: 'study-vogun', name: 'Craydl Vogun Study', family: "'Craydl Vogun Study'", file: '/fonts/references/Craydl-vogun.otf' },
  { id: 'study-armored', name: 'Craydl Armored Study', family: "'Craydl Armored Study'", file: '/fonts/references/Craydl-armored.otf' },
  { id: 'study-monoblock', name: 'Craydl Monoblock Study', family: "'Craydl Monoblock Study'", file: '/fonts/references/Craydl-monoblock.otf' },
]


const GLOSSARY_MAP = new Map(GLOSSARY.map(([name, copy, category]) => [name.toLowerCase(), { copy, category }]))

const SAMPLE_LETTERS = {
  Baseline: 'H', 'Cap height': 'H', 'X-height': 'x', Ascender: 'b', Descender: 'g', Overshoot: 'O',
  Stem: 'I', Bowl: 'b', Counter: 'o', Aperture: 'c', Crossbar: 'A', Shoulder: 'h', Spine: 'S',
  Terminal: 'a', Serif: 'I', Bracket: 'I', Flare: 'I', Leg: 'R', Arm: 'E', Apex: 'A', Vertex: 'V',
  Junction: 'R', Crotch: 'K', 'Cross stroke': 't', Foot: 'L', Swash: 'Q', Ear: 'g', Link: 'g', Loop: 'g', Tail: 'Q', Dot: 'i', Sidebearing: 'H', 'Advance width': 'H',
  Kerning: 'AV', Tracking: 'AV', Leading: 'H', 'Stress / axis': 'O', Contrast: 'O',
}

const PART_CATALOG = GLOSSARY.map(([name, copy, category], index) => ({
  id: `${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name,
  copy,
  category,
  sample: SAMPLE_LETTERS[name] || 'A',
}))

const cssFamily = (family) => family?.startsWith("'") ? family : `'${family}'`

function readNotes() {
  try {
    const raw = window.localStorage.getItem(NOTES_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function AnnotatedSpecimen() {
  const { project } = useTypeProject()
  const { family: projectFamily, buffer: projectBuffer } = useProjectFont(project)
  const [fontId, setFontId] = useState('inter')
  const [partName, setPartName] = useState('Counter')
  const [notes, setNotes] = useState(readNotes)
  const [caseMode, setCaseMode] = useState('upper')
  const [serifMode, setSerifMode] = useState(false)

  const groups = useMemo(() => [
    {
      id: 'google',
      label: 'Google bases',
      fonts: BASE_FONTS.map((entry) => ({ id: entry.id, name: entry.name, family: cssFamily(entry.name), file: entry.file })),
    },
    { id: 'current', label: 'Current project', fonts: [{ id: 'current', name: project.name, family: cssFamily(projectFamily || 'Funnel Display'), buffer: projectBuffer, file: BASE_FONTS.find((entry) => entry.id === project.baseId)?.file }] },
    { id: 'study', label: 'Reinterpretations', fonts: REFERENCE_FONTS },
  ], [project.name, projectFamily, projectBuffer, project.baseId])

  const allFonts = groups.flatMap((group) => group.fonts)
  const selectedFont = allFonts.find((entry) => entry.id === fontId) || allFonts[0]
  const serifReference = allFonts.find((entry) => entry.id === 'libre-baskerville')
  const activeFont = serifMode && serifReference ? serifReference : selectedFont
  const activePart = PART_CATALOG.find((entry) => entry.name === partName) || PART_CATALOG[0]
  const fontNotes = notes[activeFont.id] || {}
  const noteValue = fontNotes[activePart.name] || ''
  const definition = activePart.copy
  const noteCount = Object.values(fontNotes).filter((value) => value && value.trim()).length

  useEffect(() => {
    try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes)) } catch { /* storage may be unavailable */ }
  }, [notes])

  const setNote = (value) => {
    setNotes((current) => ({
      ...current,
      [activeFont.id]: { ...(current[activeFont.id] || {}), [activePart.name]: value },
    }))
  }

  const clearNote = () => setNote('')

  const exportNotes = () => {
    const payload = { font: activeFont.name, family: activeFont.family, exportedAt: new Date().toISOString(), notes: fontNotes }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `craydl-anatomy-${activeFont.id}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="anatomy-annotated-section" aria-labelledby="annotated-title">
      <div className="anatomy-section-head">
        <div>
          <p className="eyebrow" id="annotated-title">PARTS AND NOTES</p>
          <span>Click a part. Write a note.</span>
        </div>
        
      </div>

      <div className="anatomy-font-groups">
        {groups.map((group) => (
          <div className="anatomy-font-group" key={group.id}>
            <span>{group.label}</span>
            <div className="anatomy-font-row">
              {group.fonts.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  className={`anatomy-font-card ${font.id === activeFont.id ? 'is-active' : ''}`}
                  aria-pressed={font.id === activeFont.id}
                  onClick={() => setFontId(font.id)}
                >
                  <b style={{ fontFamily: font.family }} aria-hidden="true">Aa</b>
                  <strong>{font.name}</strong>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="anatomy-case-controls">
        <Segmented label="Anatomy case" size="sm" value={caseMode} onChange={setCaseMode} options={[{ value: 'upper', label: 'Uppercase' }, { value: 'lower', label: 'Lowercase' }]} />
        <button type="button" className={`workspace-toggle ${serifMode ? 'is-active' : ''}`} aria-pressed={serifMode} onClick={() => setSerifMode((value) => !value)}><Check size={12} aria-hidden="true" /> Show serifs</button>
        <span>{caseMode === 'lower' ? 'The r has a shoulder.' : 'The capital R has a bowl and a leg.'}</span>
      </div>

      <div className="anatomy-annotated-layout">
        <div className="anatomy-annotated-stage-wrap">
          <DynamicAnatomyStage font={activeFont} selectedPart={activePart.name} onSelect={setPartName} caseMode={caseMode} showSerif={serifMode || activeFont.kind === 'serif'} />
          <p className="anatomy-annotated-caption">The lines use this font’s real shape. Hover a name to see the part.</p>
        </div>

        <aside className="anatomy-notes-panel" aria-labelledby="notes-title">
          <div className="anatomy-notes-head">
            <div><p className="eyebrow" id="notes-title">NOTE</p><span>{activePart.name}</span></div>
            <NotebookPen size={15} aria-hidden="true" />
          </div>
          <p className="anatomy-notes-definition">{definition}</p>
          <label className="anatomy-note-field">
            <span>YOUR NOTE</span>
            <textarea value={noteValue} onChange={(event) => setNote(event.target.value)} placeholder={`A note about the ${activePart.name.toLowerCase()} in ${activeFont.name}…`} rows={6} />
          </label>
          <div className="anatomy-notes-actions">
            <button type="button" className="text-link" onClick={clearNote} disabled={!noteValue}><Eraser size={11} aria-hidden="true" /> Clear note</button>
            <button type="button" className="text-link" onClick={exportNotes}><Download size={11} aria-hidden="true" /> Save notes</button>
          </div>
          <div className="anatomy-part-list" aria-label="Parts to annotate">
            {PART_CATALOG.map((part) => (
              <button key={part.id} type="button" className={part.name === activePart.name ? 'is-active' : ''} onClick={() => setPartName(part.name)}>
                {part.name}
                {fontNotes[part.name]?.trim() ? <i aria-label="Has a note" /> : null}
              </button>
            ))}
          </div>
          <p className="anatomy-notes-help">Notes save by themselves in this browser.</p>
        </aside>
      </div>

      <div className="anatomy-atlas-head">
        <div><p className="eyebrow">ALL THE PARTS</p><span>Click a part to open its note.</span></div>
        
      </div>
      <div className="anatomy-atlas">
        {PART_CATALOG.map((part) => (
          <button key={part.id} type="button" className={`anatomy-atlas-card ${part.name === activePart.name ? 'is-active' : ''}`} onClick={() => setPartName(part.name)}>
            <span className="anatomy-atlas-sample" style={{ fontFamily: activeFont.family }} aria-hidden="true">{part.sample}</span>
            <strong>{part.name}</strong>
            <small>{part.category}</small>
            <p>{part.copy}</p>
            <em>{fontNotes[part.name]?.trim() ? 'NOTE' : 'ADD'}</em>
          </button>
        ))}
      </div>
    </section>
  )
}
