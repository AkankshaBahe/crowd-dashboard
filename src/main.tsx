import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// After a new deploy, a tab still running the old version asks for page files that no longer
// exist. Reload once to pick up the new version instead of showing a blank page.
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'cms.reloadedAt'
  if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return
  sessionStorage.setItem(KEY, String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
