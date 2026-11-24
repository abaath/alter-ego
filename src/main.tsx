import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/cinzel'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'
import { GameProvider } from './state/GameProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProvider>
      <App />
    </GameProvider>
  </StrictMode>,
)
