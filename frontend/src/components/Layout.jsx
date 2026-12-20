import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import '../styles/dashboard.css'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const PAGE_TITLES = {
  '/dashboard':       'Dashboard',
  '/security-events': 'Security Events',
  '/incidents':       'Incidents',
  '/ai-analysis':     'AI Analysis',
}

const SIDEBAR_KEY = 'sf-sidebar-collapsed'

export default function Layout({ children }) {
  const location = useLocation()
  const isMobile = () => window.innerWidth <= 768

  const [collapsed, setCollapsed] = useState(() => {
    if (isMobile()) return true
    return localStorage.getItem(SIDEBAR_KEY) === 'true'
  })

  const toggleSidebar = () => {
    setCollapsed(prev => {
      const next = !prev
      if (!isMobile()) localStorage.setItem(SIDEBAR_KEY, String(next))
      return next
    })
  }

  useEffect(() => {
    const handler = () => {
      if (window.innerWidth <= 768) setCollapsed(true)
    }
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  // Torch glow — directly updates CSS vars, zero React re-renders
  useEffect(() => {
    const move = (e) => {
      document.documentElement.style.setProperty('--cx', `${e.clientX}px`)
      document.documentElement.style.setProperty('--cy', `${e.clientY}px`)
    }
    window.addEventListener('mousemove', move, { passive: true })
    return () => window.removeEventListener('mousemove', move)
  }, [])

  const pageTitle = PAGE_TITLES[location.pathname] || 'SentinelForge'
  const showOverlay = isMobile() && !collapsed

  return (
    <div className="dash-shell">
      {/* Torch glow rendered via CSS body::before — no div needed */}

      {showOverlay && (
        <div className="dash-sidebar-overlay" onClick={toggleSidebar} />
      )}

      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />

      <div className="dash-body">
        <Topbar title={pageTitle} onMenuToggle={toggleSidebar} />
        <main className="dash-main">
          {children}
        </main>
      </div>
    </div>
  )
}
