import React, { Suspense, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ToastProvider, Button } from './components/Ui.jsx'
import { CartDrawer } from './components/Storefront.jsx'
import { ShopProvider } from './shop'
import { ProjectProvider } from './project/TypeProjectContext.jsx'
import Home from './pages/Home.jsx'
import StudioHome from './pages/StudioHome.jsx'
import StudioWorkspace from './pages/StudioWorkspace.jsx'
// Everything else loads on demand: the first visit used to pull the whole
// studio (all 20 pages) in one 1.1 MB chunk before showing anything.
const Pack = React.lazy(() => import('./pages/Pack.jsx'))
const Checkout = React.lazy(() => import('./pages/Checkout.jsx'))
const Order = React.lazy(() => import('./pages/Order.jsx'))
const Onboarding = React.lazy(() => import('./pages/Onboarding.jsx'))
const Anatomy = React.lazy(() => import('./pages/Anatomy.jsx'))
const CustomFont = React.lazy(() => import('./pages/CustomFont.jsx'))
const TypeBench = React.lazy(() => import('./pages/TypeBench.jsx'))
const RemixStudio = React.lazy(() => import('./pages/RemixStudio.jsx'))
const MotionLab = React.lazy(() => import('./pages/MotionLab.jsx'))
const MotionCanvas = React.lazy(() => import('./pages/MotionCanvas.jsx'))
const FontMerge = React.lazy(() => import('./pages/FontMerge.jsx'))
const FontBrief = React.lazy(() => import('./pages/FontBrief.jsx'))
const PreviewStudio = React.lazy(() => import('./pages/PreviewStudio.jsx'))
const ProjectSettings = React.lazy(() => import('./pages/ProjectSettings.jsx'))
const Effects = React.lazy(() => import('./pages/Effects.jsx'))
const ControlDeck = React.lazy(() => import('./pages/ControlDeck.jsx'))
const ProofBuild = React.lazy(() => import('./pages/ProofBuild.jsx'))
const ProjectsDashboard = React.lazy(() => import('./pages/ProjectsDashboard.jsx'))

function ScrollManager() {
  const location = useLocation()
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1)
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'auto' })
      }, 30)
      return () => window.clearTimeout(timer)
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    return undefined
  }, [location.pathname, location.hash])
  return null
}

function NotFound() {
  return (
    <main id="main" className="not-found">
      <div className="container">
        <p className="eyebrow">404</p>
        <h1>That page is not on the canvas.</h1>
        <p>The studio is the front door — start there. The storefront is one click away.</p>
        <div className="not-found-actions">
          <Button as={Link} to="/">Return to the studio</Button>
          <Button as={Link} to="/storefront" variant="secondary">Browse the storefront</Button>
        </div>
      </div>
    </main>
  )
}

// Old studio routes redirect into the workspace shell — and carry the query
// string with them, so deep-links (?packFont=, ?base=, ?a=&b=) survive.
function RedirectWithQuery({ to }) {
  const location = useLocation()
  const search = location.search
  const separator = to.includes('?') ? '&' : '?'
  return <Navigate to={search ? `${to}${separator}${search.slice(1)}` : to} replace />
}

export default function App() {
  useEffect(() => {
    const theme = window.localStorage.getItem('craydl-theme')
    if (theme) document.documentElement.dataset.theme = theme
  }, [])
  return (
    <ToastProvider>
      <ShopProvider>
        <ProjectProvider>
        <ScrollManager />
        <a className="skip-link" href="#main">Skip to content</a>
        <Suspense fallback={<div className="studio-shell proof-loading"><span>Opening…</span></div>}>
        <Routes>
          <Route path="/" element={<StudioHome />} />
          <Route path="/storefront" element={<Home />} />
          <Route path="/pack/:packId" element={<Pack />} />
          <Route path="/pack" element={<Pack />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order" element={<Order />} />
          <Route path="/studio" element={<StudioWorkspace />} />
          <Route path="/projects" element={<ProjectsDashboard />} />
          <Route path="/studio/start" element={<Onboarding />} />
          <Route path="/studio/deck" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/effects" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/brief" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/preview" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/merge" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/canvas" element={<MotionCanvas />} />
          {/* Internal motion library — not linked from the studio nav (Job 2, Dec 9). Reachable by direct URL only. */}
          <Route path="/studio/motion" element={<MotionLab />} />
          <Route path="/studio/settings" element={<ProjectSettings />} />
          <Route path="/studio/remix" element={<RedirectWithQuery to="/studio?panel=basefont" />} />
          <Route path="/studio/morph" element={<RedirectWithQuery to="/studio/motion" />} />
          <Route path="/studio/bench" element={<RedirectWithQuery to="/studio?panel=glyphs" />} />
          <Route path="/studio/custom" element={<RedirectWithQuery to="/studio?panel=export" />} />
          <Route path="/studio/anatomy" element={<Anatomy />} />
          <Route path="/studio/build" element={<RedirectWithQuery to="/studio?panel=export" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <CartDrawer />
        </ProjectProvider>
      </ShopProvider>
    </ToastProvider>
  )
}
