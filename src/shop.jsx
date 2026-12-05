import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { PRICE } from './data'
import { getPack } from './data/packs.js'

const DEMO_ORDER = {
  id: 'CRD-2418',
  name: 'Guest',
  email: 'you@studio.nyc',
  license: 'Desktop only',
  total: PRICE,
  buyer: 38,
  packId: 'founding',
  packName: 'Founding Pack',
  demo: true,
}

const ShopContext = createContext(null)

function readStored(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value === null ? fallback : value
  } catch {
    return fallback
  }
}

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => Number(readStored('craydl-cart', 0)) || 0)
  const [cartPackId, setCartPackId] = useState(() => readStored('craydl-cart-pack', 'founding'))
  // Only one licence is sold now (Desktop only); any stored 'Desktop + Web'
  // value from the old picker is retired.
  const [license, setLicense] = useState(() => 'Desktop only')
  const [cartOpen, setCartOpen] = useState(false)
  // No order exists until a real checkout completes. The seeded demo order
  // (CRD-2418 / Guest / you@studio.nyc) used to render as a "confirmed"
  // order on a fresh visit — it is no longer treated as an order.
  const [lastOrder, setLastOrder] = useState(() => {
    try {
      const stored = window.localStorage.getItem('craydl-order')
      if (stored) {
        const parsed = JSON.parse(stored)
        const isSeed = parsed && parsed.id === 'CRD-2418' && parsed.name === 'Guest' && parsed.email === 'you@studio.nyc'
        if (!isSeed) return parsed
      }
    } catch { /* ignore */ }
    return null
  })

  useEffect(() => {
    try { window.localStorage.setItem('craydl-cart', String(cart)) } catch { /* no-op */ }
  }, [cart])

  useEffect(() => {
    try { window.localStorage.setItem('craydl-license', license) } catch { /* no-op */ }
  }, [license])

  useEffect(() => {
    try { window.localStorage.setItem('craydl-cart-pack', cartPackId) } catch { /* no-op */ }
  }, [cartPackId])

  useEffect(() => {
    try {
      if (lastOrder) window.localStorage.setItem('craydl-order', JSON.stringify(lastOrder))
      else window.localStorage.removeItem('craydl-order')
    } catch { /* no-op */ }
  }, [lastOrder])

  const addToCart = useCallback((packId = 'founding', nextLicense = license) => {
    setCartPackId(packId)
    setLicense(nextLicense)
    setCart(1)
    setCartOpen(true)
  }, [license])

  const buyNow = useCallback((packId = 'founding', nextLicense = license) => {
    setCartPackId(packId)
    setLicense(nextLicense)
    setCart(1)
    setCartOpen(false)
  }, [license])

  const removeFromCart = useCallback(() => {
    setCart(0)
    setCartOpen(false)
    setCartPackId('founding')
  }, [])

  const completeOrder = useCallback((details = {}) => {
    const packId = details.packId || cartPackId || 'founding'
    const pack = getPack(packId)
    const order = {
      id: `CRD-${Math.floor(2400 + Math.random() * 99)}`,
      name: details.name || DEMO_ORDER.name,
      email: details.email || DEMO_ORDER.email,
      license: details.license || license,
      total: pack.price,
      buyer: pack.sold + 1,
      packId: pack.id,
      packName: pack.name,
      demo: true,
    }
    setLastOrder(order)
    setCart(0)
    setCartPackId(pack.id)
    return order
  }, [license, cartPackId])

  const value = useMemo(() => ({
    cart,
    cartPackId,
    cartPack: getPack(cartPackId),
    license,
    setLicense,
    cartOpen,
    setCartOpen,
    addToCart,
    buyNow,
    removeFromCart,
    lastOrder,
    completeOrder,
  }), [cart, cartPackId, license, cartOpen, addToCart, buyNow, removeFromCart, lastOrder, completeOrder])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const context = useContext(ShopContext)
  if (!context) throw new Error('useShop must be used inside ShopProvider')
  return context
}
