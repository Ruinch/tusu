import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/stage-insight.css'
import App from './App.tsx'
import './styles/route-pulse.css'
import './styles/dashboard-unslop.css'
import './styles/workflow-unslop.css'
import './styles/tools-unslop.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
