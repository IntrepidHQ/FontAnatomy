import React, { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Download } from 'lucide-react'
import {
  STYLES,
  GLYPH_MAP,
  GLYPH_COUNTS,
  GLYPH_METRICS,
  OPEN_TYPE_FEATURES,
  PACK_INCLUDED,
  PRODUCTION_DETAILS,
  WOFF_BUDGET,
} from '../data'
import { PACKS, getPack } from '../data/packs.js'
import { useShop } from '../shop'
import {
  Button,
  Switch,
  useToast,
} from '../components/Ui.jsx'
import {
  LicencePicker,
  StoreFooter,
  StoreHeader,
} from '../components/Storefront.jsx'

function glyphLabel(char) {
  return `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`
}

export default function Pack() {
  const { packId: routePackId } = useParams()
  const pack = getPack(routePackId)
  const fonts = pack.fonts
  const [searchParams] = useSearchParams()
  const queryFont = searchParams.get('font')
  const [selectedId, setSelectedId] = useState(fonts.some((font) => font.id === queryFont) ? queryFont : fonts[0].id)
  const [showBuyBar, setShowBuyBar] = useState(false)
  const [styleId, setStyleId] = useState('regular')
  const [selectedGlyph, setSelectedGlyph] = useState('R')
  const [features, setFeatures] = useState(() => Object.fromEntries(OPEN_TYPE_FEATURES.map((feature) => [feature.id, feature.on])))
  const { license, setLicense, addToCart } = useShop()
  const { show } = useToast()

  useEffect(() => {
    if (queryFont && fonts.some((font) => font.id === queryFont)) setSelectedId(queryFont)
    else if (!fonts.some((font) => font.id === selectedId)) setSelectedId(fonts[0].id)
  }, [queryFont, pack.id, fonts, selectedId])

  useEffect(() => {
    document.title = `${pack.name} — Craydl Type Co.`
    const onScroll = () => setShowBuyBar(window.innerWidth <= 620 && window.scrollY > 480)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      document.title = 'Craydl Type Co.'
    }
  }, [pack.name])

  const font = fonts.find((entry) => entry.id === selectedId) || fonts[0]
  const style = STYLES.find((entry) => entry.id === styleId) || STYLES[2]
  const featureString = useMemo(() => Object.entries(features)
    .filter(([, on]) => on)
    .map(([key]) => `"${key}" 1`)
    .join(', '), [features])
  const metrics = GLYPH_METRICS[selectedGlyph] || GLYPH_METRICS.default

  const specimenStyle = {
    fontFamily: font.family,
    fontWeight: style.weight,
    fontStyle: style.italic ? 'italic' : 'normal',
    fontStretch: font.stretch,
    letterSpacing: font.tracking,
    fontFeatureSettings: featureString || 'normal',
  }

  const add = () => addToCart(pack.id, license)

  return (
    <>
      <StoreHeader />
      <main id="main" className="pack-page">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/#packs">Packs</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{pack.name}</span>
          </nav>

          <nav className="pack-switcher" aria-label="Choose a pack">
            {PACKS.map((entry) => (
              <Link key={entry.id} to={`/pack/${entry.id}`} className={entry.id === pack.id ? 'is-active' : ''} aria-current={entry.id === pack.id ? 'page' : undefined}>
                <span>{entry.num}</span>{entry.name}
              </Link>
            ))}
          </nav>

          <section className="pack-hero">
            <div className="pack-hero-copy">
              <p className="eyebrow">PACK {pack.num} — {pack.edition}</p>
              <h1>The {pack.name}</h1>
              <p className="pack-promise">{pack.description}</p>
              <LicencePicker value={license} onChange={setLicense} />
              <div className="pack-buy-row">
                <div className="pack-qa"><strong>PROOF QA</strong> · 65 glyphs · release gate blocked</div>
                <div className="pack-price">
                  <strong>${pack.price}</strong>
                  <span>USD · one price for the pack · tax at checkout</span>
                </div>
                <Button onClick={add}>Add to cart <ArrowRight size={15} aria-hidden="true" /></Button>
                <button type="button" className="text-link pack-spec-link" onClick={() => show('The specimen PDF is a placeholder in this prototype. The full 418-glyph proof belongs to the font build.')}>
                  <Download size={14} aria-hidden="true" /> Download specimen PDF
                </button>
              </div>
            </div>
            <div className="pack-hero-specimen" aria-hidden="true">
              <div className="pack-rg" style={specimenStyle}>Rg</div>
              <div className="pack-rg-meta"><span>{font.name.toUpperCase()} — {style.label.toUpperCase()}</span><span>CAP 700 · X-HEIGHT 512</span></div>
            </div>
          </section>
        </div>

        <section className="pack-browser" aria-labelledby="browser-title">
          <div className="container">
            <div className="pack-browser-head">
              <p className="eyebrow" id="browser-title">FONT BROWSER — SIX FAMILIES, SIX POINTS OF VIEW</p>
              <span className="pack-browser-count">6 REMIX FAMILIES · ONE PROOF STYLE EACH</span>
            </div>
            <div className="font-tabs" role="group" aria-label="Font family">
              {fonts.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={entry.id === font.id}
                  className={`font-tab ${entry.id === font.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedId(entry.id)}
                >
                  <span>{entry.num}</span>
                  <strong>{entry.name}</strong>
                  <small>{entry.desc}</small>
                </button>
              ))}
            </div>

            <div className="style-row">
              <span className="eyebrow">STYLE</span>
              <div className="style-buttons" role="group" aria-label="Style">
                {STYLES.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={entry.id === style.id ? 'is-active' : ''}
                    aria-pressed={entry.id === style.id}
                    onClick={() => setStyleId(entry.id)}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
              <span className="style-hint">Proof preview generated from Craydl's engine</span>
            </div>

            <div className="pack-specimen" aria-live="polite">
              <div className="pack-specimen-line pack-specimen-78" style={specimenStyle}>Aa Bb Cc Dd Ee</div>
              <div className="pack-specimen-line pack-specimen-38" style={specimenStyle}>The quick brown fox jumps over the lazy dog</div>
              <div className="pack-specimen-line pack-specimen-20" style={specimenStyle}>Oat cake chocolate bar jujubes sweet roll. Lemon drops gummi bears biscuit toffee.</div>
              <div className="pack-specimen-line pack-specimen-12" style={specimenStyle}>
                {font.name} {style.label} — 1,000 UPM, cap height 700, x-height 512, ascender 750, descender −250. Proof preview; the production web kit and hinted TTF are not built yet.
              </div>
            </div>

            <div className="glyph-section">
              <div className="glyph-head">
                <div>
                  <span className="eyebrow">GLYPH MAP</span>
                  <span className="glyph-note">65 proof characters · generated from the current family</span>
                </div>
                <div className="glyph-counts">
                  {GLYPH_COUNTS.map(([label, count]) => <span key={label}><strong>{count}</strong> {label}</span>)}
                </div>
              </div>
              <div className="glyph-map" role="group" aria-label="Representative glyph map. Scroll horizontally to view more." tabIndex={0}>
                {GLYPH_MAP.map((char) => (
                  <button
                    key={char}
                    type="button"
                    className={`glyph-tile ${selectedGlyph === char ? 'is-selected' : ''}`}
                    aria-pressed={selectedGlyph === char}
                    aria-label={`${char}, ${glyphLabel(char)}`}
                    onClick={() => setSelectedGlyph(char)}
                    style={{ fontFamily: font.family, fontStyle: style.italic ? 'italic' : 'normal', fontWeight: style.weight }}
                  >
                    <span>{char}</span>
                    {selectedGlyph === char ? <small>{glyphLabel(char)}</small> : null}
                  </button>
                ))}
              </div>
              <div className="glyph-foot">
                <p>The beta proof has 65 characters. The planned 418-glyph production map, with codepoints and sidebearings, is not built yet.</p>
                <p className="glyph-readout">
                  {selectedGlyph} · {glyphLabel(selectedGlyph)} · advance {metrics.advance} · {metrics.contours} contours · {metrics.points} points
                </p>
              </div>
            </div>

            <div className="feature-section">
              <div className="feature-head">
                <span className="eyebrow">OPENTYPE</span>
                <span>Toggle to preview. Features ship in every static style.</span>
              </div>
              <div className="feature-grid">
                {OPEN_TYPE_FEATURES.map((feature) => (
                  <div className="feature-card" key={feature.id}>
                    <div className="feature-card-head">
                      <span className="feature-tag">{feature.tag}</span>
                      <Switch
                        label={`Toggle ${feature.tag} in specimen`}
                        checked={features[feature.id]}
                        onChange={(next) => setFeatures((current) => ({ ...current, [feature.id]: next }))}
                      />
                    </div>
                    <p>{feature.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pack-detail-grid">
              <section aria-labelledby="included-title">
                <h2 id="included-title" className="eyebrow">WHAT'S INCLUDED</h2>
                <ul className="included-list">
                  {PACK_INCLUDED.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
              <section aria-labelledby="production-title">
                <h2 id="production-title" className="eyebrow">PRODUCTION DETAILS</h2>
                <dl className="production-list">
                  {PRODUCTION_DETAILS.map(([key, value]) => (
                    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
                  ))}
                  <div><dt>WEB BUDGET</dt><dd>under {WOFF_BUDGET} KB per style</dd></div>
                </dl>
              </section>
            </div>
          </div>
        </section>

        <div className="container pack-bottom-note">
          <p><strong>One price. One pack.</strong> 6 families, one proof style each. <Link to="/studio/remix" className="text-link">Start from a Google base</Link> or <Link to="/studio/motion" className="text-link">see these faces move</Link>.</p>
          <Button onClick={add}>Add to cart — ${pack.price} <ArrowRight size={15} aria-hidden="true" /></Button>
        </div>
      </main>

      <div className={`mobile-buy-bar ${showBuyBar ? 'is-visible' : ''}`}>
        <div><strong>${pack.price}</strong><span>USD · tax at checkout</span></div>
        <Button onClick={add}>Add to cart</Button>
      </div>
      <StoreFooter />
    </>
  )
}
