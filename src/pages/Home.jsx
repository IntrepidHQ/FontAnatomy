import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PACKS, getPack } from '../data/packs.js'
import { useShop } from '../shop'
import { ScrollVelocity } from '../components/motion/ReactBits.jsx'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'
import {
  Button,
  Eyebrow,
} from '../components/Ui.jsx'
import {
  FontGrid,
  FoundingBlock,
  StoreFooter,
  StoreHeader,
  Tester,
} from '../components/Storefront.jsx'

export default function Home() {
  const navigate = useNavigate()
  const { buyNow } = useShop()
  const [packId, setPackId] = useState('founding')
  const pack = getPack(packId)
  const leadFont = pack.fonts[0]

  const startPurchase = () => {
    buyNow(pack.id, 'Desktop only')
    navigate('/checkout')
  }

  const jumpToTester = () => {
    document.getElementById('tester')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <>
      <StoreHeader />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <div className="hero-copy">
              <Eyebrow>PACK {pack.num} — {pack.edition}</Eyebrow>
              <h1>Make type yours.<br />Not the template’s.</h1>
              <p className="hero-lead">{pack.description}</p>
              <div className="hero-actions">
                <Button onClick={startPurchase}>
                  Buy the {pack.short.toLowerCase()} pack — ${pack.price} <ArrowRight size={15} aria-hidden="true" />
                </Button>
                <Button variant="secondary" onClick={jumpToTester}>Test the type</Button>
              </div>
            </div>
            <div className="hero-specimen" aria-hidden="true">
              <div
                className="hero-glyph"
                style={{
                  fontFamily: leadFont.family,
                  fontWeight: leadFont.weight,
                  fontStyle: leadFont.style,
                  letterSpacing: leadFont.tracking,
                }}
              >
                Rg
              </div>
              <div className="hero-specimen-meta">
                <span>{leadFont.name} — {leadFont.desc}</span>
                <span>PROOF PREVIEW · OTF/CFF</span>
              </div>
            </div>
          </div>
        </section>

        <section className="tester-band" id="tester">
          <div className="container">
            <Tester font={leadFont} />
          </div>
        </section>

        <section className="pack-section" id="packs" aria-labelledby="packs-title">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow" id="packs-title">THREE REMIX PROOF RELEASES — SIX FACES EACH</p>
                <h2 className="section-title">Choose a volume.</h2>
              </div>
              <p className="section-note">
                Each volume is a six-face remix proof release with its own Craydl names and DNA.
                The previews are rebuilt from SIL Open Font License bases; attribution travels with the pack. Production families are not included yet.
              </p>
            </div>
            <div className="pack-selector">
              {PACKS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`pack-card ${entry.id === pack.id ? 'is-active' : ''}`}
                  aria-pressed={entry.id === pack.id}
                  onClick={() => setPackId(entry.id)}
                >
                  <span className="pack-card-num">{entry.num}</span>
                  <div className="pack-card-copy">
                    <strong>{entry.name}</strong>
                    <span>{entry.tagline}</span>
                    <small>{entry.fonts.length} families · proof release</small>
                  </div>
                  <span className="pack-card-price">${entry.price}</span>
                </button>
              ))}
            </div>
            <div className="pack-actions">
              <Button as={Link} to={`/pack/${pack.id}`} variant="secondary" size="sm">View {pack.name} details <ArrowRight size={14} aria-hidden="true" /></Button>
              <Link to="/studio/remix" className="text-link">Enter Type Lab <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/studio/canvas" className="text-link">Open the Motion Canvas <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link to="/studio/merge" className="text-link">Merge two fonts <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        <section className="home-motion-band" aria-labelledby="home-motion-title">
          <div className="container">
            <div className="home-motion-head">
              <div>
                <p className="eyebrow" id="home-motion-title">LIVE SPECIMENS — NOT A STATIC PDF</p>
                <h2 className="section-title">Six voices. One motion system.</h2>
              </div>
              <Link to="/studio/motion" className="text-link">Open Motion Lab <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
            <ScrollVelocity
              texts={['KESSEL ✦ VELLUM ✦ CORSO', 'QUARTO ✦ MIEL ✦ VANTAGE']}
              velocity={12}
              fontSize="clamp(28px, 4.8vw, 70px)"
              skewWithVelocity={8}
              draggable
              separator=" ✦ "
              outlineAlternate
              color="#111"
              style={{ fontFamily: "'Craydl Vantage', sans-serif" }}
            />
          </div>
        </section>

        <section className="font-section" aria-labelledby="six-title">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow" id="six-title">{pack.name.toUpperCase()} — SIX CRAYDL FAMILIES</p>
                <h2 className="section-title">The catalogue is the hero.</h2>
              </div>
              <p className="section-note">
                Hover or focus a tile for its specimen. These are Craydl remixes of OFL bases.
                This is a proof release; the production family is not built yet.
              </p>
            </div>
            <FontGrid pack={pack} />
            <div className="font-summary" aria-label="Pack summary">
              <div><strong>6</strong><span>FAMILIES</span></div>
              <div><strong>1</strong><span>PROOF STYLE / FAMILY</span></div>
              <div><strong>66</strong><span>GLYPHS / STYLE</span></div>
              <div><strong>{INJECTED_KERN_PAIRS}</strong><span>KERN PAIRS</span></div>
              <div><strong>OTF/CFF</strong><span>BETA FORMAT</span></div>
            </div>
          </div>
        </section>

        <section className="founding-band">
          <div className="container">
            <FoundingBlock pack={pack} />
          </div>
        </section>

        <section className="about-band" id="about" aria-labelledby="about-title">
          <div className="container about-grid">
            <div>
              <p className="eyebrow">ABOUT CRAYDL</p>
              <h2 id="about-title">For the anti-template web.</h2>
            </div>
            <div className="about-copy">
              <p>
                Most sites begin with the same short list of fonts. Craydl starts with an open-source base,
                lets you merge a second voice, and gives you the controls to make the result belong to one site.
              </p>
              <p>
                Customize the skeleton, the serifs, the spacing, a single curve, or a whole alphabet. 
                One system — as many voices as there are ideas. No two sites need to look the same.
              </p>
              <Link className="text-link" to="/studio/merge">Merge two Google fonts <ArrowRight size={14} aria-hidden="true" /></Link>
              <Link className="text-link" to={`/pack/${pack.id}`}>Read the {pack.name} details <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>
      </main>
      <StoreFooter />
    </>
  )
}
