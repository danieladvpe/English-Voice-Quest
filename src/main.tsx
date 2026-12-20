import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LazyMotion, MotionConfig } from 'framer-motion'
import './index.css'
import App from './App.tsx'

const loadMotionFeatures = () => import('framer-motion').then((mod) => mod.domAnimation)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
)

// Carrega Nunito de forma assíncrona após o 1º paint (não-bloqueante e sem handler inline para manter CSP limpa).
if (typeof document !== 'undefined') {
  const loadNunitoFont = () => {
    if (document.querySelector('link[data-font="nunito"]')) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.dataset.font = 'nunito'
    link.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap'
    document.head.appendChild(link)
  }
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(loadNunitoFont, { timeout: 1500 })
  } else {
    globalThis.setTimeout(loadNunitoFont, 0)
  }
}

// Registra o Service Worker apenas em produção (compatível com raiz ou subcaminho GitHub Pages).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
