import '@fontsource-variable/figtree'
// opsz axis: optical sizing for the display font (FRONTEND_REDESIGN §5.3)
import '@fontsource-variable/fraunces/opsz.css'
import './index.css'

import { installRubberBand, watchSystemTheme } from '@alovia/ui'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { missingConfig } from './app/config'

watchSystemTheme()

// mobile-native: the phone status bar takes the header colour of the theme chosen in the app,
// which can differ from the OS setting the theme-color media queries follow.
function syncThemeColor() {
  const surface = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-surface')
    .trim()
  if (!surface) return // styles not applied yet: keep the static values from index.html
  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
    meta.setAttribute('content', surface)
}
syncThemeColor()
new MutationObserver(syncThemeColor).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-theme'],
})
installRubberBand() // DEC-127: resistance past scroll edges on touch phones
const root = createRoot(document.getElementById('root') as HTMLElement)

if (missingConfig.length > 0) {
  // Shown to the developer instead of a blank page; names only, never values.
  root.render(
    <main className="p-6">
      <h1>App not configured</h1>
      <p>Missing settings in apps/patient-web/.env: {missingConfig.join(', ')}</p>
    </main>,
  )
} else {
  // services create the auth client from the settings, so load them only when they exist
  void import('./app/App').then(({ App }) =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
}
