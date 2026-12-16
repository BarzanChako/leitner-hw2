import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppDataProvider } from './state/AppDataProvider.tsx'

const rootElement = document.getElementById('root')
if (rootElement === null) throw new Error('Root element #root not found')

createRoot(rootElement).render(
  <StrictMode>
    <AppDataProvider>
      <App />
    </AppDataProvider>
  </StrictMode>,
)
