import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Binary, Focus, Gauge, Grid2X2, Move3d, MoveRight, ScanEye, ScanLine, Sparkles, Spline, Target, Timer } from 'lucide-react'
import { Button, Eyebrow } from '../components/Ui.jsx'
import { StudioHeader, StudioLinkBar } from '../components/Studio.jsx'
import { useTypeProject } from '../project/TypeProjectContext.jsx'
import { useProjectFont } from '../project/useProjectFont.js'
import TextPressure from '../components/motion/TextPressure.jsx'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'
import VariableProximity from '../components/motion/VariableProximity.jsx'
import { CountUp, ScrollVelocity, TrueFocus, DecryptedText, CurvedLoop, TechText } from '../components/motion/ReactBits.jsx'
import WarpText from '../components/motion/WarpLens.jsx'
import PixelText from '../components/motion/PixelText.jsx'

const ROLE_ICONS = { Pressure: Gauge, Proximity: Target, CountUp: Timer, TrueFocus: Focus, Velocity: MoveRight, Decrypt: Binary, Curve: Spline, Warp: ScanEye, Tech: ScanLine, Pixelate: Grid2X2 }

const ROLES = [
  ['Pressure', 'Variable display', 'Kessel VF'],
  ['Proximity', 'Optical serif', 'Quarto VF'],
  ['CountUp', 'Tabular figures', 'Miel / Nunito'],
  ['TrueFocus', 'Editorial voice', 'Vellum / Instrument'],
  ['Velocity', 'Wide display', 'Vantage / Anybody'],
  ['Decrypt', 'Technical texture', 'Relay / Inter'],
  ['Curve', 'Slanted display', 'Siren / Funnel'],
  ['Warp', 'High-contrast display', 'Quarto / Bodoni'],
  ['Tech', 'Geometric outline', 'Corso / Syne'],
  ['Pixelate', 'Outline sampling', 'Any Craydl'],
]

export default function MotionLab() {
  const proximityRef = useRef(null)
  const { project, base } = useTypeProject()
  const { family } = useProjectFont(project)
  const previewFamily = family ? `'${family}', '${base.name}'` : `'${base.name}'`
  return (
    <div className="studio-shell motion-shell">
      <StudioHeader
        breadcrumb="Motion specimens"
        statuses={['live']}
        actions={<Button as={Link} to="/studio/remix" variant="light" size="sm">Open base remix</Button>}
      />
      <StudioLinkBar />
      <main id="main" className="motion-page">
        <div className="motion-head">
          <div>
            <Eyebrow>MOTION — THE SPECIMEN IS THE PRODUCT</Eyebrow>
            <h1>Type that proves it can move.</h1>
            <p>
              A type specimen should show behaviour, not just a static poster. Each effect below is paired with the
              family trait it makes legible: pressure for Kessel variable display, proximity for Quarto optical serif, odometers
              for figures, focus for editorial voices, and warp for high-contrast faces.
            </p>
          </div>
          <div className="motion-index" aria-label="Effect to typeface map">
            <div className="motion-current"><span>LIVE PROJECT</span><strong>{project.name}</strong><small>{base.name} · <Link to="/studio/remix">edit</Link></small></div>
            {ROLES.map(([name, role, family], index) => (
              <div key={name}><span>{String(index + 1).padStart(2, '0')}</span><strong><span className="motion-index-icon">{(() => { const Icon = ROLE_ICONS[name]; return Icon ? <Icon size={11} aria-hidden="true" /> : null })()}</span>{name}</strong><small>{role} / {project.name}</small></div>
            ))}
          </div>
        </div>

        <section className="motion-hero" aria-labelledby="pressure-title">
          <div className="motion-label-row">
            <div><span className="motion-number">01</span><h2 id="pressure-title">Pressure</h2></div>
            <p>Move across the word. Width and weight follow the cursor; click for a pressure ripple. Best for display cuts with a variable width axis.</p>
          </div>
          <div className="motion-dark-stage pressure-stage">
            <TextPressure
              text="SHIFT THE TYPE"
              fontFamily={previewFamily}
              width
              weight
              italic
              flex
              idle="wave"
              idleSpeed={0.7}
              clickRipple
              radius={0.55}
              smoothing={0.35}
              minFontSize={42}
              textColor="#f2f0e8"
              pressureColor="#b8d6a8"
              stroke={false}
            />
            <div className="motion-stage-foot"><span>{project.name.toUpperCase()} / CURRENT</span><span>WIDTH / WEIGHT / PRESSURE</span></div>
          </div>
        </section>

        <div className="motion-grid">
          <section className="motion-card motion-card-light" aria-labelledby="proximity-title">
            <div className="motion-label-row">
              <div><span className="motion-number">02</span><h2 id="proximity-title">Proximity</h2></div>
              <p>Optical size and weight change letter by letter. For serifs, this is how a text cut should breathe under the hand.</p>
            </div>
            <div ref={proximityRef} className="motion-stage proximity-stage">
              <VariableProximity
                label="Optical serif"
                containerRef={proximityRef}
                fromFontVariationSettings="'wght' 400, 'opsz' 8"
                toFontVariationSettings="'wght' 900, 'opsz' 72"
                radius={150}
                falloff="gaussian"
                smoothing={0.25}
                scale={1.04}
                lift={0.03}
                idleWave
                fontSize="clamp(3.5rem, 8vw, 7.5rem)"
                style={{ fontFamily: previewFamily, color: '#111', lineHeight: 0.9, letterSpacing: '-0.045em' }}
              />
              <div className="motion-stage-foot dark"><span>{project.name.toUpperCase()} / CURRENT</span><span>OPTICAL / WEIGHT</span></div>
            </div>
          </section>

          <section className="motion-card motion-card-light" aria-labelledby="focus-title">
            <div className="motion-label-row">
              <div><span className="motion-number">03</span><h2 id="focus-title">True focus</h2></div>
              <p>Editorial brackets turn a sentence into a reading rhythm. For serif families, the pause is part of the specimen.</p>
            </div>
            <div className="motion-stage focus-stage" style={{ fontFamily: previewFamily, color: '#111' }}>
              <TrueFocus
                sentence="SERIF SANS DISPLAY TEXT"
                focusStyle="brackets"
                borderColor="#111"
                blurAmount={2}
                focusScale={1.04}
                animationDuration={0.45}
                pauseBetweenAnimations={0.8}
                cornerSize={16}
                borderWidth={1.5}
              />
            </div>
          </section>

          <section className="motion-card motion-card-dark motion-card-wide" aria-labelledby="count-title">
            <div className="motion-label-row">
              <div><span className="motion-number">04</span><h2 id="count-title">CountUp</h2></div>
              <p>Numbers are a typeface test. Tabular figures should hold their columns while the odometer moves.</p>
            </div>
            <div className="count-stage">
              <div className="count-main" style={{ fontFamily: previewFamily }}>
                <CountUp from={0} to={100} direction="down" loop loopDelay={900} duration={2.8} trigger="load" className="count-number" />
                <span className="count-label">families possible<br />countdown / loop</span>
              </div>
              <div className="count-side">
                <div><CountUp from={0} to={65} duration={2} trigger="load" /><span>CHARACTERS</span></div>
                <div><CountUp from={0} to={INJECTED_KERN_PAIRS} duration={1.8} trigger="load" /><span>KERN PAIRS</span></div>
                <div><CountUp from={0} to={18} duration={2.1} trigger="load" /><span>REMIX FAMILIES</span></div>
              </div>
            </div>
          </section>

          <section className="motion-card motion-card-dark motion-card-wide" aria-labelledby="velocity-title">
            <div className="motion-label-row">
              <div><span className="motion-number">05</span><h2 id="velocity-title">Scroll velocity</h2></div>
              <p>Wide display faces need room to run. The marquee is draggable, and the rows lean into their own speed.</p>
            </div>
            <div className="velocity-stage" style={{ fontFamily: previewFamily }}>
              <ScrollVelocity
                texts={[`${project.name.toUpperCase()} — LIVE PROJECT`, 'CRAYDL TYPE CO.']}
                velocity={70}
                fontSize="clamp(2.6rem, 5.2vw, 5rem)"
                skewWithVelocity={14}
                draggable
                separator=" ✦ "
                outlineAlternate
              />
            </div>
          </section>

          <section className="motion-card motion-card-dark" aria-labelledby="decrypt-title">
            <div className="motion-label-row">
              <div><span className="motion-number">06</span><h2 id="decrypt-title">Decrypted text</h2></div>
              <p>Technical facts arrive as texture. Scramble is a proofing voice for build logs, QA and specifications.</p>
            </div>
            <div className="decrypt-stage" style={{ fontFamily: previewFamily }}>
              <DecryptedText
                text={`OTF / CFF / 65 GLYPHS / ${INJECTED_KERN_PAIRS} KERN PAIRS`}
                animateOn="inViewHover"
                effect="fade"
                speed={38}
                sequential
                revealDirection="start"
                scrambleColor="#d86f4b"
                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%+/—"
                parentClassName="decrypt-line"
              />
            </div>
          </section>

          <section className="motion-card motion-card-light" aria-labelledby="curve-title">
            <div className="motion-label-row">
              <div><span className="motion-number">07</span><h2 id="curve-title">Curved loop</h2></div>
              <p>Slanted and display cuts want a line, not a box. Drag the arc; the letters keep their drawing.</p>
            </div>
            <div className="curve-stage" style={{ fontFamily: previewFamily, color: '#111' }}>
              <CurvedLoop
                marqueeText={`${project.name.toUpperCase()} ✦ A CRAYDL DISPLAY FAMILY ✦`}
                shape="arc"
                speed={0.1}
                curveAmount={140}
                fontSize={44}
                fontWeight={500}
                separator=" ✦ "
                interactive
                draggable
              />
            </div>
          </section>

          <section className="motion-card motion-card-dark motion-card-wide" aria-labelledby="warp-title">
            <div className="motion-label-row">
              <div><span className="motion-number">08</span><h2 id="warp-title">Warp</h2></div>
              <p>High-contrast serifs survive distortion because their thick and thin strokes stay legible. Click for a shockwave.</p>
            </div>
            <div className="warp-stage" style={{ '--paper': '#151513' }}>
              <WarpText
                text="QUARTO"
                fontFamily={previewFamily}
                fontWeight={400}
                fontSize="clamp(4rem, 9vw, 8rem)"
                letterSpacing="-0.05em"
                color="#f2f0e8"
                chromatic={0.3}
                lens="bulge"
                pointerStrength={0.9}
                idleDrift={0.2}
                clickRipple
                style={{ height: '100%' }}
              />
            </div>
          </section>

          <section className="motion-card motion-card-dark motion-card-wide" aria-labelledby="tech-title">
            <div className="motion-label-row">
              <div><span className="motion-number">09</span><h2 id="tech-title">Tech text</h2></div>
              <p>Selection frames, guide lines and specks show the drawing underneath. This is a typeface behaving like a technical object.</p>
            </div>
            <div className="tech-stage" style={{ fontFamily: previewFamily, '--paper': '#151513' }}>
              <TechText
                text="A—Z 0—9"
                fontWeight={720}
                fontSize={180}
                color="#f2f0e8"
                accentColor="#b8d6a8"
                specks={16}
                selection
                labels
                guides
                reveal="letter"
                dashed
                intro="none"
              />
              <div className="motion-stage-foot"><span>{project.name.toUpperCase()} / CURRENT</span><span>VECTOR OUTLINE / METRICS</span></div>
            </div>
          </section>
          <section className="motion-card motion-card-dark motion-card-wide" aria-labelledby="pixel-title">
            <div className="motion-label-row">
              <div><span className="motion-number">10</span><h2 id="pixel-title">Pixelate</h2></div>
              <p>Any outline becomes a block portrait. The canvas samples the real font, so the pixel cut keeps the parent's counters and rhythm.</p>
            </div>
            <div className="pixel-stage">
              <PixelText text="PIXEL TYPE" fontFamily={previewFamily} fontWeight={720} fontSize={130} color="#f2f0e8" pixelSize={9} speed={0.7} animate />
              <div className="motion-stage-foot"><span>{project.name.toUpperCase()} / CURRENT</span><span>RASTER / PIXEL SAMPLE</span><Grid2X2 size={13} aria-hidden="true" /></div>
            </div>
          </section>

        </div>

        <footer className="motion-footer">
          <div><Sparkles size={16} aria-hidden="true" /><span>Every effect is a different reading of the same drawing system — not a filter.</span></div>
          <div className="motion-footer-actions">
            <Link to="/studio/remix" className="text-link">Start from a base <ArrowRight size={13} aria-hidden="true" /></Link>
            <Link to="/studio/build" className="text-link">Export a proof <ArrowRight size={13} aria-hidden="true" /></Link>
            <Link to="/studio/bench" className="text-link">Inspect the drawing <Move3d size={13} aria-hidden="true" /></Link>
          </div>
        </footer>
      </main>
    </div>
  )
}
