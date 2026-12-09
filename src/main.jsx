import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'
import { restoreCustomBases } from './engine/base-fonts.js'

// Uploaded fonts live in IndexedDB: restore them before the first paint
// so a saved project whose base is a custom font resolves on reload.
restoreCustomBases().catch(() => { /* no stored custom bases yet */ }).finally(() => {
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
})
