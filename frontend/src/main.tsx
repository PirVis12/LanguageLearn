import '@fontsource/baloo-thambi-2/500.css'
import '@fontsource/baloo-thambi-2/700.css'
import '@fontsource/noto-sans-tamil/500.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app/App'
import './app/tokens.css'
import './app/global.css'
import { LanguageProvider } from './shared/LanguageProvider'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </LanguageProvider>
  </StrictMode>,
)
