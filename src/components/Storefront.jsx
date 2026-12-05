import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Menu,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react'
import { PRICE } from '../data'
import { getPack } from '../data/packs.js'
import { useShop } from '../shop'
import {
  Button,
  Drawer,
  Eyebrow,
  IconButton,
  NumberStepper,
  Segmented,
  Wordmark,
  useToast,
} from './Ui.jsx'

/* ------------------------------------------------------------------ */
/* Header / footer                                                     */
/* ------------------------------------------------------------------ */

export function StoreHeader() {
  const { cart, setCartOpen } = useShop()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/storefront" aria-label="Craydl Type Co. home" onClick={closeMenu}>
            <Wordmark />
          </Link>
          <nav className="main-nav" aria-label="Primary">
            <Link to="/storefront#packs">Packs</Link>
            <Link to="/storefront#fonts">Specimens</Link>
            <Link to="/studio/custom">Custom</Link>
            <Link to="/storefront#about">About</Link>
          </nav>
          <div className="header-actions">
            <button type="button" className="cart-button" onClick={() => setCartOpen(true)}>
              <ShoppingBag size={14} aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-count">{cart}</span>
            </button>
            <button type="button" className="mobile-menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <Drawer
        open={menuOpen}
        onClose={closeMenu}
        title="Menu"
        side="left"
        footer={<p className="drawer-fineprint">Set in Craydl. Specimens are generated from the proof engine.</p>}
      >
        <nav className="drawer-nav" aria-label="Mobile">
          <Link to="/storefront#packs" onClick={closeMenu}>Packs</Link>
          <Link to="/storefront#fonts" onClick={closeMenu}>Specimens</Link>
          <Link to="/studio/custom" onClick={closeMenu}>Custom</Link>
          <Link to="/storefront#about" onClick={closeMenu}>About</Link>
        </nav>
      </Drawer>
    </>
  )
}

export function StoreFooter() {
  const { show } = useToast()
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link to="/storefront" className="footer-wordmark"><Wordmark /></Link>
        <nav className="footer-links" aria-label="Footer">
          <Link to="/studio/custom">Custom fonts</Link>
          <Link to="/pack">Licence</Link>
          <a href="mailto:hello@craydl.type">Contact</a>
          <button type="button" onClick={() => show('Beta proof licence: single desktop licence, internal evaluation only — no resale or redistribution. Production licence terms are set at checkout.')}>Legal</button>
        </nav>
        <p className="footer-copy">© Craydl Type Co. · Set in Craydl.</p>
      </div>
    </footer>
  )
}

export function CheckoutHeader({ step = '1 OF 2 · PAYMENT' }) {
  return (
    <header className="checkout-header">
      <div className="container checkout-header-inner">
        <Link to="/storefront" aria-label="Craydl Type Co. home"><Wordmark /></Link>
        <p>Guest checkout — no account is created</p>
        <span className="checkout-step">{step}</span>
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Type tester                                                         */
/* ------------------------------------------------------------------ */

export function Tester({ font, style = { weight: 400, italic: false }, initial = {}, features = {}, compact = false }) {
  const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 620px)').matches
  const defaultText = initial.text ?? (narrow ? 'A typeface with a point of view' : 'A typeface with a point of view')
  const defaultSize = initial.size ?? (narrow ? 36 : 64)
  const [text, setText] = useState(defaultText)
  const [size, setSize] = useState(defaultSize)
  const [tracking, setTracking] = useState(initial.tracking ?? 0)
  const [leading, setLeading] = useState(initial.leading ?? 1.05)
  const [theme, setTheme] = useState(initial.theme ?? 'light')

  const reset = () => {
    setText(defaultText)
    setSize(defaultSize)
    setTracking(initial.tracking ?? 0)
    setLeading(initial.leading ?? 1.05)
    setTheme(initial.theme ?? 'light')
  }

  const featureString = Object.entries(features)
    .filter(([, on]) => on)
    .map(([key]) => `"${key}" 1`)
    .join(', ')

  return (
    <section className={`tester ${theme === 'dark' ? 'is-dark' : ''} ${compact ? 'tester-compact' : ''}`} aria-label="Type tester">
      <div className="tester-head">
        <p className="eyebrow">TYPE TESTER — PROOF OTF</p>
        <p className="tester-note">Live remix proof. Production family releases are not part of this beta.</p>
      </div>
      <div className="tester-stage">
        <label className="sr-only" htmlFor="tester-input">Type tester sample text</label>
        <input
          id="tester-input"
          className="tester-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck="false"
          style={{
            fontSize: `min(${size}px, calc(2.8vw + 18px))`,
            lineHeight: leading,
            letterSpacing: `${tracking}em`,
            fontFamily: font.family,
            fontWeight: style.weight,
            fontStyle: style.italic ? 'italic' : 'normal',
            fontStretch: font.stretch,
            fontFeatureSettings: featureString || 'normal',
          }}
          aria-describedby="tester-hint"
        />
        <div className="tester-stage-meta">
          <p id="tester-hint">Click to edit — the sample text is yours.</p>
          <p>66 GLYPHS LOADED · 250 KB BUDGET</p>
        </div>
      </div>
      <div className="tester-controls">
        <div className="tester-control">
          <span className="control-label">SIZE</span>
          <NumberStepper id="tester-size" label="Size in pixels" value={size} onChange={setSize} min={12} max={220} step={1} unit="px" />
        </div>
        <div className="tester-control">
          <span className="control-label">TRACKING</span>
          <NumberStepper id="tester-tracking" label="Tracking in ems" value={tracking} onChange={setTracking} min={-0.08} max={0.2} step={0.005} decimals={3} unit="em" />
        </div>
        <div className="tester-control">
          <span className="control-label">LEADING</span>
          <NumberStepper id="tester-leading" label="Leading" value={leading} onChange={setLeading} min={0.8} max={2} step={0.01} decimals={2} />
        </div>
        <div className="tester-control tester-theme">
          <span className="control-label">THEME</span>
          <Segmented
            label="Tester theme"
            value={theme}
            onChange={setTheme}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
            size="sm"
          />
        </div>
        <button type="button" className="reset-button" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Font grid                                                           */
/* ------------------------------------------------------------------ */

export function FontGrid({ pack = getPack('founding'), limit }) {
  const fonts = limit ? pack.fonts.slice(0, limit) : pack.fonts
  return (
    <div className="font-grid" id="fonts">
      {fonts.map((font) => (
        <Link
          key={font.id}
          to={`/pack/${pack.id}?font=${font.id}`}
          className="font-tile"
          aria-label={`${font.name}, ${font.desc}. View in the ${pack.name}.`}
        >
          <div className="tile-head">
            <span className="tile-num">{font.name.toUpperCase()}</span>
            <span className="tile-state">HOVER / FOCUS</span>
          </div>
          <div
            className="tile-specimen"
            style={{
              fontFamily: font.family,
              fontWeight: font.weight,
              fontStyle: font.style,
              fontStretch: font.stretch,
              letterSpacing: font.tracking,
            }}
          >
            {font.name}
          </div>
          <div className="tile-meta">
            <p className="tile-name">Proof preview · 1 style</p>
            <p className="tile-desc">{font.desc}</p>
            <div className="dna-row">
              <div><span>SERIF</span><strong>{font.serif.toFixed(2)}</strong></div>
              <div><span>CONTRAST</span><strong>{font.contrast.toFixed(2)}</strong></div>
              <div><span>WIDTH</span><strong>{font.width}</strong></div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Founding edition                                                    */
/* ------------------------------------------------------------------ */

export function FoundingBlock({ pack = getPack('founding'), compact = false }) {
  const { addToCart } = useShop()
  return (
    <section className={`founding ${compact ? 'founding-compact' : ''}`} aria-labelledby="founding-title">
      <div className="founding-copy">
        <p className="eyebrow">{pack.edition}</p>
        <h2 id="founding-title">{pack.name}. ${pack.price}.</h2>
        <p className="founding-note">Six single-weight proof OTFs, delivered now.</p>
      </div>
      <div className="founding-buy">
        <div>
          <strong className="founding-price">${pack.price}</strong>
          <span className="founding-currency">USD · one-time</span>
        </div>
        <Button onClick={() => addToCart(pack.id, 'Desktop only')}>
          Buy the {pack.short.toLowerCase()} pack <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Licence picker                                                      */
/* ------------------------------------------------------------------ */

export const LICENCES = [
  { id: 'desktop', label: 'Desktop only', sub: 'OTF proof install · 5 seats', price: PRICE },
]

export function LicencePicker({ value, onChange, name = 'licence', stacked = false }) {
  return (
    <div className={`licence-picker ${stacked ? 'is-stacked' : ''}`} role="radiogroup" aria-label="Licence">
      {LICENCES.map((licence) => {
        const checked = value === licence.label
        return (
          <label key={licence.id} className={`licence-option ${checked ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name={name}
              value={licence.label}
              checked={checked}
              onChange={() => onChange(licence.label)}
            />
            <span className="licence-radio" aria-hidden="true">{checked ? <Check size={11} /> : null}</span>
            <span className="licence-text">
              <strong>{licence.label}</strong>
              <small>{licence.sub}</small>
            </span>
            <span className="licence-price">${licence.price}</span>
          </label>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Cart                                                                */
/* ------------------------------------------------------------------ */

export function CartDrawer() {
  const { cart, cartPack, cartOpen, setCartOpen, license, removeFromCart } = useShop()
  return (
    <Drawer
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Cart"
      footer={cart ? (
        <div className="cart-foot">
          <div className="cart-subtotal"><span>Subtotal</span><strong>${cartPack.price}.00</strong></div>
          <p className="cart-tax">No tax on prototype orders.</p>
          <Button as={Link} to="/checkout" onClick={() => setCartOpen(false)} className="cart-checkout">
            Checkout <ArrowRight size={15} aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    >
      {cart ? (
        <div className="cart-item">
          <div className="cart-thumb" aria-hidden="true" style={{ fontFamily: cartPack.fonts[0].family }}>Rg</div>
          <div className="cart-item-copy">
            <p className="eyebrow">{cartPack.edition}</p>
            <h3>{cartPack.name}</h3>
            <p>6 fonts · proof preview</p>
            <p>Licence: {license}</p>
          </div>
          <div className="cart-item-side">
            <strong>${cartPack.price}</strong>
            <button type="button" onClick={removeFromCart} aria-label={`Remove ${cartPack.name} from cart`}>
              <X size={14} aria-hidden="true" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="cart-empty">
          <p className="eyebrow">YOUR CART IS EMPTY</p>
          <h3>One pack. Six fonts.</h3>
          <p>The founding release is $35 for all six families, with desktop OTF proof files.</p>
          <Button as={Link} to="/pack" onClick={() => setCartOpen(false)}>View the pack <ArrowRight size={15} aria-hidden="true" /></Button>
        </div>
      )}
    </Drawer>
  )
}
