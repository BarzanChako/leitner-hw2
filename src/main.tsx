import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.tsx'
import { AppDataProvider } from './state/AppDataProvider.tsx'

const rootElement = document.getElementById('root')
if (rootElement === null) throw new Error('Root element #root not found')

createRoot(rootElement).render(
  <StrictMode>
    {/* Location updates are synchronous (no startTransition), so inputs controlled by URL
        search params (the /cards search box) never drop keystrokes. Nothing here suspends. */}
    <BrowserRouter useTransitions={false}>
      <AppDataProvider>
        <App />
      </AppDataProvider>
    </BrowserRouter>
  </StrictMode>,
)
