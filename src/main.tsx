import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/cinzel'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'
import { GameProvider } from './state/GameProvider'
import { NotificationProvider } from './state/NotificationProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* "user": follow the system's reduced-motion setting for every Motion animation. */}
    <MotionConfig reducedMotion="user">
      {/* Notifications wrap the game so loading and saving can show notices. */}
      <NotificationProvider>
        <GameProvider>
          <App />
        </GameProvider>
      </NotificationProvider>
    </MotionConfig>
  </StrictMode>,
)
