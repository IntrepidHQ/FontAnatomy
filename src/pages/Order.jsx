import React, { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { Download, Mail, ShieldCheck } from 'lucide-react'
import { getPack } from '../data/packs.js'
import { INJECTED_KERN_PAIRS } from '../engine/kern.js'
import { useShop } from '../shop'
import { Button } from '../components/Ui.jsx'
import { CheckoutHeader, StoreFooter } from '../components/Storefront.jsx'

const BETA_META = `6 single-weight proof OTFs · 65 characters · ${INJECTED_KERN_PAIRS} kern pairs`

export default function Order() {
  const { lastOrder } = useShop()
  const pack = lastOrder ? getPack(lastOrder.packId) : null
  const betaPack = pack ? { name: pack.zip, href: `/pack/${pack.zip}`, meta: BETA_META } : null

  useEffect(() => {
    document.title = 'Order confirmed — Craydl Type Co.'
    return () => { document.title = 'Craydl Type Co.' }
  }, [])

  // No real order yet — back to the storefront instead of a seeded "confirmed" order.
  if (!lastOrder) return <Navigate to="/storefront" replace />

  return (
    <>
      <CheckoutHeader step="2 OF 2 · DELIVERY" />
      <main id="main" className="order-page">
        <div className="container">
          <div className="order-kicker">
            <p className="eyebrow">ORDER {lastOrder.id} · {lastOrder.name.toUpperCase()}</p>
            {lastOrder.demo ? <span className="demo-badge">PROTOTYPE ORDER</span> : null}
          </div>
          <div className="order-title-row">
            <div>
              <h1>Order confirmed.</h1>
              <p className="order-sub">Your {pack.name} beta proof pack is ready below. The production family is not built yet.</p>
            </div>
            <p className="order-demo-note"><ShieldCheck size={14} aria-hidden="true" /> No payment was processed. The beta proof ZIP is a real download; the production family is not built yet.</p>
          </div>

          <div className="order-grid">
            <div className="order-main">

              <section className="downloads" aria-labelledby="downloads-title">
                <p className="eyebrow" id="downloads-title">YOUR BETA PROOF PACK</p>
                <div className="download-row">
                  <div className="download-icon" aria-hidden="true"><Download size={17} /></div>
                  <div className="download-copy"><strong>{betaPack.name}</strong><span>{betaPack.meta}</span></div>
                  <Button as="a" href={betaPack.href} download={betaPack.name} aria-label={`Download ${betaPack.name}`} variant="secondary" size="sm">Download</Button>
                </div>
                <p className="order-pack-note">Inside: six proof OTFs, README, beta licence and a manifest with every file’s SHA-256. Production weights, WOFF2, variable fonts and a specimen PDF are still to come.</p>
              </section>

              <div className="order-notes">
                <div><p className="eyebrow">BETA ACCESS</p><p>Static prototype link. Re-download from this page; production will use signed links.</p></div>
                <div><p className="eyebrow">SUPPORT</p><p>Replies within one business day. Include your order number.</p></div>
              </div>

              <section className="after-download" aria-labelledby="after-title">
                <p className="eyebrow" id="after-title">AFTER THE DOWNLOAD</p>
                <div className="after-grid">
                  <div><strong>DESKTOP</strong><p>Install the six OTFs from the beta pack. Restart the app if a family does not appear.</p></div>
                  <div><strong>WEB</strong><p>WOFF2 is not in the beta. A production kit would be subsetted and self-hostable.</p></div>
                  <div><strong>FULL PACK</strong><p>The 36 static styles, variable fonts and specimen PDF are still in production.</p></div>
                </div>
              </section>
            </div>

            <aside className="order-side">
              <section className="order-bought" aria-labelledby="bought-title">
                <p className="eyebrow" id="bought-title">{pack.name.toUpperCase()} — BETA INCLUDES</p>
                <div className="order-specimen" aria-hidden="true" style={{ fontFamily: pack.fonts[0].family }}>Rg</div>
                <div className="order-bought-row"><span>FAMILIES</span><strong>6</strong></div>
                <div className="order-bought-row"><span>PROOF STYLES</span><strong>6</strong></div>
                <div className="order-bought-row"><span>GLYPHS / STYLE</span><strong>66</strong></div>
                <div className="order-bought-row"><span>CHARACTERS</span><strong>65</strong></div>
                <div className="order-bought-row"><span>FORMAT</span><strong>OTF / CFF</strong></div>
                <p className="order-closing">Set in {pack.fonts[0].name}. This is a beta proof; production families and full licence are not built yet. If a file will not install, write to us and we will fix it.</p>
              </section>
              <div className="order-receipt"><Mail size={15} aria-hidden="true" /><p>This prototype does not send email. Keep this page open; the beta pack download is the file above.</p></div>
            </aside>
          </div>

          <p className="order-font-list">The six: {pack.fonts.map((font) => font.name).join(' · ')}</p>
        </div>
      </main>
      <StoreFooter />
    </>
  )
}
