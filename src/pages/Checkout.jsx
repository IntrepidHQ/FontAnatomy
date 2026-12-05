import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react'
import { getPack } from '../data/packs.js'
import { useShop } from '../shop'
import {
  Button,
  FieldShell,
} from '../components/Ui.jsx'
import { CheckoutHeader, StoreFooter } from '../components/Storefront.jsx'

const initialForm = {
  email: '',
  name: '',
  country: 'United States',
  card: '',
  expiry: '',
  cvc: '',
  consent: false,
}

function validate(form) {
  const errors = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a full email address for the prototype receipt.'
  if (!form.name.trim()) errors.name = 'Enter the name that should appear on the receipt.'
  if (!form.country) errors.country = 'Choose a country for the licence jurisdiction.'
  if (form.card.replace(/\s/g, '').length < 15) errors.card = 'Card number is too short — 15 or 16 digits.'
  if (!/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(form.expiry)) errors.expiry = 'Use MM / YY.'
  if (!/^\d{3,4}$/.test(form.cvc)) errors.cvc = '3 or 4 digits.'
  if (!form.consent) errors.consent = 'Agree to the licence terms to continue.'
  return errors
}

function formatCard(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`
}

export default function Checkout() {
  const navigate = useNavigate()
  const { cart, cartPack, license, completeOrder } = useShop()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [showPayBar, setShowPayBar] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const summaryRef = useRef(null)

  useEffect(() => {
    document.title = 'Checkout — Craydl Type Co.'
    const onScroll = () => setShowPayBar(window.innerWidth <= 860 && window.scrollY > 420)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      document.title = 'Craydl Type Co.'
    }
  }, [])

  const update = (key) => (event) => {
    const value = key === 'consent' ? event.target.checked : event.target.value
    setForm((current) => ({ ...current, [key]: value }))
    if (submitted) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const onSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      window.setTimeout(() => summaryRef.current?.focus(), 20)
      return
    }
    setProcessing(true)
    window.setTimeout(() => {
      completeOrder({ name: form.name, email: form.email, license, packId: cartPack.id })
      navigate('/order')
    }, 850)
  }

  if (!cart) {
    return (
      <>
        <CheckoutHeader step="1 OF 2 · PAYMENT" />
        <main id="main" className="checkout-page">
          <div className="container checkout-empty">
            <p className="eyebrow">CHECKOUT</p>
            <h1>Your cart is empty.</h1>
            <p>The {cartPack.name} is one product: six families, one proof style each, ${cartPack.price}.</p>
            <Button as={Link} to={`/pack/${cartPack.id}`}>View the pack <ArrowRight size={15} aria-hidden="true" /></Button>
          </div>
        </main>
        <StoreFooter />
      </>
    )
  }

  const errorCount = Object.keys(errors).filter((key) => errors[key]).length
  const hasErrors = submitted && errorCount > 0

  return (
    <>
      <CheckoutHeader step="1 OF 2 · PAYMENT" />
      <main id="main" className="checkout-page">
        <div className="container">
          <div className="checkout-title-row">
            <div>
              <p className="eyebrow">{cartPack.name.toUpperCase()} — ${cartPack.price}</p>
              <h1>Checkout</h1>
              <p className="checkout-intro">One pack, one price. The beta proof pack downloads as soon as the prototype order is created.</p>
            </div>
            <p className="checkout-demo-note"><LockKeyhole size={13} aria-hidden="true" /> Demo checkout — no card is charged and no data leaves this page.</p>
          </div>

          {hasErrors ? (
            <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby="error-summary-title">
              <p className="error-summary-title" id="error-summary-title">{errorCount} {errorCount === 1 ? 'field needs' : 'fields need'} attention</p>
              <p>Nothing was charged. Fix the fields below and pay again.</p>
              <ul>
                {errors.email ? <li><a href="#email" onClick={(event) => { event.preventDefault(); document.getElementById('email')?.focus() }}>{errors.email}</a></li> : null}
                {errors.name ? <li><a href="#name" onClick={(event) => { event.preventDefault(); document.getElementById('name')?.focus() }}>{errors.name}</a></li> : null}
                {errors.country ? <li><a href="#country" onClick={(event) => { event.preventDefault(); document.getElementById('country')?.focus() }}>{errors.country}</a></li> : null}
                {errors.card ? <li><a href="#card" onClick={(event) => { event.preventDefault(); document.getElementById('card')?.focus() }}>{errors.card}</a></li> : null}
                {errors.expiry ? <li><a href="#expiry" onClick={(event) => { event.preventDefault(); document.getElementById('expiry')?.focus() }}>{errors.expiry}</a></li> : null}
                {errors.cvc ? <li><a href="#cvc" onClick={(event) => { event.preventDefault(); document.getElementById('cvc')?.focus() }}>{errors.cvc}</a></li> : null}
                {errors.consent ? <li><a href="#consent" onClick={(event) => { event.preventDefault(); document.getElementById('consent')?.focus() }}>{errors.consent}</a></li> : null}
              </ul>
            </div>
          ) : null}

          <div className="checkout-grid">
            <form id="checkout-form" className="checkout-form" onSubmit={onSubmit} noValidate>
              <FieldShell label="EMAIL" htmlFor="email" hint="Recorded for the prototype order. The beta download is on the order page." error={errors.email}>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={update('email')}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : 'email-hint'}
                  placeholder="you@studio"
                />
              </FieldShell>

              <div className="form-two">
                <FieldShell label="FULL NAME" htmlFor="name" hint="Appears on the receipt only. Not published." error={errors.name}>
                  <input
                    id="name"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={form.name}
                    onChange={update('name')}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'name-error' : 'name-hint'}
                  />
                </FieldShell>
                <FieldShell label="COUNTRY" htmlFor="country" hint="Sets the licence jurisdiction." error={errors.country}>
                  <select
                    id="country"
                    name="country"
                    autoComplete="country-name"
                    value={form.country}
                    onChange={update('country')}
                    aria-invalid={Boolean(errors.country)}
                  >
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                    <option>Germany</option>
                    <option>Netherlands</option>
                    <option>Australia</option>
                    <option>Japan</option>
                  </select>
                </FieldShell>
              </div>

              <fieldset className="payment-block">
                <legend className="eyebrow">PAYMENT</legend>
                <FieldShell label="CARD NUMBER" htmlFor="card" error={errors.card}>
                  <input
                    id="card"
                    name="card"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    value={form.card}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, card: formatCard(event.target.value) }))
                      if (submitted) setErrors((current) => ({ ...current, card: undefined }))
                    }}
                    aria-invalid={Boolean(errors.card)}
                    aria-describedby={errors.card ? 'card-error' : undefined}
                    placeholder="4242 4242 4242 4242"
                  />
                </FieldShell>
                <div className="card-extras">
                  <FieldShell label="EXPIRY" htmlFor="expiry" error={errors.expiry}>
                    <input
                      id="expiry"
                      name="expiry"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={form.expiry}
                      onChange={(event) => {
                        setForm((current) => ({ ...current, expiry: formatExpiry(event.target.value) }))
                        if (submitted) setErrors((current) => ({ ...current, expiry: undefined }))
                      }}
                      aria-invalid={Boolean(errors.expiry)}
                      aria-describedby={errors.expiry ? 'expiry-error' : undefined}
                      placeholder="04 / 28"
                    />
                  </FieldShell>
                  <FieldShell label="CVC" htmlFor="cvc" hint="3 digits on the back." error={errors.cvc}>
                    <input
                      id="cvc"
                      name="cvc"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      value={form.cvc}
                      onChange={(event) => {
                        setForm((current) => ({ ...current, cvc: event.target.value.replace(/\D/g, '').slice(0, 4) }))
                        if (submitted) setErrors((current) => ({ ...current, cvc: undefined }))
                      }}
                      aria-invalid={Boolean(errors.cvc)}
                      aria-describedby={errors.cvc ? 'cvc-error' : 'cvc-hint'}
                      placeholder="•••"
                    />
                  </FieldShell>
                </div>
                <p className="payment-note"><ShieldCheck size={13} aria-hidden="true" /> Demo checkout — no card data is sent or stored. Wire Stripe or a merchant of record before launch.</p>
              </fieldset>

              <div className={`consent-block ${errors.consent ? 'has-error' : ''}`}>
                <label>
                  <input
                    id="consent"
                    type="checkbox"
                    checked={form.consent}
                    onChange={update('consent')}
                    aria-invalid={Boolean(errors.consent)}
                    aria-describedby={errors.consent ? 'consent-error' : undefined}
                  />
                  <span>I agree to the licence terms for the {license} option: 5 seats, desktop install, no redistribution of the files.</span>
                </label>
                <button type="button" className="text-link" aria-expanded={termsOpen} onClick={() => setTermsOpen((current) => !current)}>{termsOpen ? 'Hide terms' : 'Read terms'}</button>
                {termsOpen ? <p className="terms-panel">Beta proof licence — single desktop licence: 5 seats, desktop install, no redistribution of the files. The proof is for internal evaluation; the production family is not built yet. No payment is processed and no tax is collected on prototype orders.</p> : null}
                {errors.consent ? <p className="field-message field-message-error" id="consent-error">{errors.consent}</p> : null}
              </div>

              <div className="what-next">
                <p className="eyebrow">WHAT HAPPENS NEXT</p>
                <div className="what-next-grid">
                  <div><span>01</span><strong>Pay ${cartPack.price}</strong><p>One charge. No tax is collected on prototype orders.</p></div>
                  <div><span>02</span><strong>Beta pack</strong><p>Six proof OTFs download from this page. A production web kit is not built yet.</p></div>
                  <div><span>03</span><strong>Install</strong><p>OTF proof for desktop now; WOFF2 and production weights are not built yet.</p></div>
                </div>
              </div>
            </form>

            <aside className="order-summary" aria-labelledby="order-title">
              <p className="eyebrow">ORDER</p>
              <div className="summary-pack">
                <div className="summary-thumb" aria-hidden="true" style={{ fontFamily: cartPack.fonts[0].family }}>Rg</div>
                <div>
                  <h2 id="order-title">{cartPack.name}</h2>
                  <p>6 families · 1 proof style each · 66 glyphs</p>
                  <p>Licence: {license}</p>
                </div>
              </div>
              <dl className="summary-lines">
                <div><dt>Subtotal</dt><dd>${cartPack.price}.00</dd></div>
                <div><dt>Tax</dt><dd>$0.00 — no tax on prototype orders</dd></div>
                <div><dt>Discount</dt><dd>—</dd></div>
              </dl>
              <div className="summary-total"><span>TOTAL</span><div><strong>${cartPack.price}</strong><small>USD · one-time</small></div></div>
              <Button type="submit" form="checkout-form" className="summary-pay" disabled={processing}>
                {processing ? 'Processing…' : `Pay ${cartPack.price}`}
              </Button>
              <p className="summary-note">Pay stays enabled. Errors are announced and focused, never a silent disabled button.</p>
              <p className="summary-note">The beta pack downloads from the order page. No account, no upsell, no newsletter.</p>
            </aside>
          </div>
        </div>

        <div className={`mobile-pay-bar ${showPayBar ? 'is-visible' : ''}`}>
          <div><span>TOTAL</span><strong>${cartPack.price}</strong></div>
          <Button type="submit" form="checkout-form" disabled={processing}>{processing ? 'Processing…' : `Pay ${cartPack.price}`}</Button>
        </div>
      </main>
      <StoreFooter />
    </>
  )
}
