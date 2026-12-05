import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Type } from 'lucide-react'
import {
  ALL_LETTERS,
  GLOSSARY,
  METRICS,
  PARAMETER_ANATOMY,
  PART_CARDS,
} from '../data/anatomy.js'
import { Button, Eyebrow, Segmented } from '../components/Ui.jsx'
import { BASE_FONTS } from '../engine/base-fonts.js'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { AnnotatedSpecimen } from '../components/AnnotatedSpecimen.jsx'

const ANATOMY_FONTS = BASE_FONTS

export default function Anatomy() {
  const [activeId, setActiveId] = useState('stem')
  const [fontId, setFontId] = useState('inter')
  const activeFont = ANATOMY_FONTS.find((entry) => entry.id === fontId) || ANATOMY_FONTS[0]
  const specimenFont = activeFont.name === 'Libre Baskerville' ? "'Libre Baskerville'" : `'${activeFont.name}'`
  const active = PARAMETER_ANATOMY.find((entry) => entry.id === activeId) || PARAMETER_ANATOMY[0]
  const affected = new Set(active.letters)

  return (
    <div className="studio-shell">
      <StudioHeader
        breadcrumb="Type anatomy"
        statuses={['ready']}
        actions={(
          <div className="studio-top-actions">
            <Button as={Link} to="/studio/remix" variant="dark-secondary" size="sm">Back to base</Button>
            <Button as={Link} to="/studio/build" variant="light" size="sm">Build proof</Button>
          </div>
        )}
      />
      <StudioLinkBar />
      <main id="main" className="anatomy-page">
        <div className="anatomy-head">
          <div>
            <Eyebrow>TYPE ANATOMY — THE WORKING VOCABULARY</Eyebrow>
            <h1>The names of the parts.</h1>
            <p>
              Use these words when you ask for a change. Every parameter below is a global instruction:
              move the stem weight and the whole alphabet gains weight; open the bracket and every
              serifed stem changes its join.
            </p>
          </div>
          <div className="anatomy-head-meta">
            <span>{GLOSSARY.length} TERMS</span>
            <span>14 PARAMETERS</span>
            <span>{activeFont.name.toUpperCase()}</span>
          </div>
        </div>

        <AnnotatedSpecimen />

        <section className="anatomy-font-picker" aria-labelledby="anatomy-font-title">
          <div className="anatomy-section-head">
            <div><p className="eyebrow" id="anatomy-font-title">THE GOOGLE SET</p><span>Every Google base, shown in its own outline.</span></div>
            <Segmented label="Sans or serif specimen" size="sm" value={fontId === 'inter' ? 'inter' : fontId === 'libre-baskerville' ? 'libre-baskerville' : 'other'} onChange={(value) => { if (value === 'inter' || value === 'libre-baskerville') setFontId(value) }} options={[{ value: 'inter', label: 'Inter' }, { value: 'libre-baskerville', label: 'Baskerville' }]} />
          </div>
          <div className="anatomy-font-options" role="group" aria-label="Choose a Google font specimen">
            {ANATOMY_FONTS.map((entry) => (
              <button key={entry.id} type="button" className={entry.id === activeFont.id ? 'is-active' : ''} aria-pressed={entry.id === activeFont.id} onClick={() => setFontId(entry.id)}>
                <span style={{ fontFamily: `'${entry.name}'` }}>Aa</span>
                <strong>{entry.name}</strong>
                <small>{entry.note}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="anatomy-metrics-panel" aria-labelledby="metrics-title">
          <div className="anatomy-section-head">
            <div><p className="eyebrow" id="metrics-title">THE VERTICAL FRAME</p><span>Every letter sits inside these lines.</span></div>
            <span className="anatomy-panel-note">Proof font · live generated OTF</span>
          </div>
          <div className="anatomy-metrics-stage">
            <div className="anatomy-metrics-word" style={{ fontFamily: specimenFont }}>Handgloves</div>
            {METRICS.map((metric) => (
              <div className="anatomy-metric-line" style={{ top: `calc(20px + var(--word-size) * ${metric.offset})` }} key={metric.id}>
                <span className="anatomy-metric-label">{metric.label}<strong>{metric.value}</strong><small>{metric.detail}</small></span>
              </div>
            ))}
          </div>
          <p className="anatomy-metrics-note">
            The baseline is not a drawn line in the font; it is the coordinate that all sitting letters share.
            The ascender and descender lines belong to the font metrics. Curved letters overshoot the baseline,
            x-height and cap height by a small optical amount.
          </p>
        </section>

        <section className="anatomy-parts-section" aria-labelledby="parts-title">
          <div className="anatomy-section-head">
            <div><p className="eyebrow" id="parts-title">THE LETTER, DISASSEMBLED</p><span>Four letters that cover most of the vocabulary.</span></div>
          </div>
          <div className="anatomy-parts">
            {PART_CARDS.map((card) => (
              <article className="anatomy-part-card" key={card.letter}>
                <div className="anatomy-part-glyph" aria-hidden="true" style={{ fontFamily: specimenFont }}>{card.letter}</div>
                <div className="anatomy-part-copy">
                  <h2>{card.title}</h2>
                  <p>{card.copy}</p>
                  <ul>
                    {card.parts.map((part) => <li key={part}>{part}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="anatomy-glossary-section" aria-labelledby="glossary-title">
          <div className="anatomy-section-head">
            <div><p className="eyebrow" id="glossary-title">THE GLOSSARY</p><span>Textbook terms, not approximations.</span></div>
            <span className="anatomy-panel-note">{GLOSSARY.length} terms</span>
          </div>
          <dl className="anatomy-glossary">
            {GLOSSARY.map(([term, definition, group]) => (
              <div className="anatomy-term" key={term}>
                <dt>{term}</dt>
                <dd>{definition}<span>{group}</span></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="anatomy-parameter-section" aria-labelledby="parameters-title">
          <div className="anatomy-section-head">
            <div><p className="eyebrow" id="parameters-title">PARAMETER → ANATOMY</p><span>What changes, and where it travels.</span></div>
            <span className="anatomy-panel-note">14 controls · one engine</span>
          </div>
          <div className="anatomy-parameter-grid">
            <div className="anatomy-param-chips" role="group" aria-label="Choose a parameter">
              {PARAMETER_ANATOMY.map((param) => (
                <button
                  key={param.id}
                  type="button"
                  className={`anatomy-param-chip ${param.id === active.id ? 'is-active' : ''}`}
                  aria-pressed={param.id === active.id}
                  onClick={() => setActiveId(param.id)}
                >
                  <span>{param.label}</span>
                  <small>{param.value}</small>
                </button>
              ))}
            </div>
            <div className="anatomy-param-detail" aria-live="polite">
              <div className="anatomy-param-title">
                <div><p className="eyebrow">ACTIVE PARAMETER</p><h2>{active.label}</h2></div>
                <Type size={20} aria-hidden="true" />
              </div>
              <p className="anatomy-param-definition">{active.definition}</p>
              <div className="anatomy-part-tags">
                {active.parts.map((part) => <span key={part}>{part}</span>)}
              </div>
              <p className="anatomy-param-effect">{active.effect}</p>
              <div className="anatomy-affected-head"><span>THE CHANGE TRAVELS TO</span><span>{affected.size} letters</span></div>
              <div className="anatomy-affected-strip" aria-label={`Letters affected by ${active.label}`}>
                {ALL_LETTERS.split('').map((letter) => (
                  <span key={letter} className={affected.has(letter) ? 'is-affected' : ''} aria-label={`${letter}${affected.has(letter) ? ', affected' : ''}`}>{letter}</span>
                ))}
              </div>
              <p className="anatomy-param-foot">
                This is the proof engine’s current reach. Base Remix uses the same parameter
                set; move it there to see the full alphabet change live.
              </p>
              <div className="anatomy-actions">
                <Button as={Link} to="/studio/remix" variant="light" size="sm">Open the base editor <ArrowRight size={14} aria-hidden="true" /></Button>
                <Button as={Link} to="/studio/build" variant="dark-secondary" size="sm">Build the proof</Button>
              </div>
            </div>
          </div>
        </section>

        <p className="anatomy-closing">
          A parameter is not a single edit. It is a rule about a part — and the alphabet is the proof that the rule travelled.
        </p>
      </main>
    </div>
  )
}
