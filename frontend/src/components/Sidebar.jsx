import { memo, useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_LINKS = [
  { to: '/dashboard',       icon: '📊', label: 'Dashboard' },
  { to: '/security-events', icon: '⚡', label: 'Security Events' },
  { to: '/incidents',       icon: '🚨', label: 'Incidents' },
  { to: '/vulnerabilities', icon: '🛡️', label: 'Vulnerabilities' },
  { to: '/checklist',       icon: '✅', label: 'Checklist' },
  { to: '/ai-analysis',     icon: '🤖', label: 'AI Analysis' },
  { to: '/audit-logs',      icon: '📋', label: 'Audit Trail' },
]

function getInitials(name) {
  if (!name) return 'U'
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}

export default memo(function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen]   = useState(false)
  const [menuStyle, setMenuStyle] = useState({})
  const triggerRef = useRef(null)
  const menuRef    = useRef(null)

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    const handler = (e) => {
      const clickedTrigger = triggerRef.current?.contains(e.target)
      const clickedMenu    = menuRef.current?.contains(e.target)
      if (!clickedTrigger && !clickedMenu) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const handleTriggerClick = () => {
    if (menuOpen) { setMenuOpen(false); return }

    const rect = triggerRef.current.getBoundingClientRect()

    if (collapsed) {
      // Appear to the RIGHT of the sidebar
      setMenuStyle({
        position: 'fixed',
        left:   rect.right + 8,
        bottom: window.innerHeight - rect.bottom,
        width:  220,
      })
    } else {
      // Appear ABOVE the trigger, same width as sidebar footer area
      setMenuStyle({
        position: 'fixed',
        left:   rect.left + 8,
        bottom: window.innerHeight - rect.top + 6,
        width:  rect.width - 16,
      })
    }
    setMenuOpen(true)
  }

  return (
    <div className={`dash-sidebar${collapsed ? ' collapsed' : ''}`}>

      {/* Brand + collapse button */}
      <div className="dash-sidebar-brand">
        {!collapsed && <span className="dash-sidebar-brand-name">SentinelForge</span>}
        <button className="dash-collapse-btn" onClick={onToggle} aria-label="Toggle sidebar">
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Nav links */}
      <nav className="dash-nav">
        {NAV_LINKS.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            title={collapsed ? link.label : undefined}
            className={({ isActive }) => `dash-nav-link${isActive ? ' active' : ''}`}
          >
            <span className="dash-nav-icon">{link.icon}</span>
            {!collapsed && <span className="dash-nav-label">{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User trigger at bottom */}
      <div className="dash-user-wrap">
        <button
          ref={triggerRef}
          className="dash-user-trigger"
          onClick={handleTriggerClick}
          title={collapsed ? user?.name : undefined}
        >
          <div className="dash-user-avatar">{getInitials(user?.name)}</div>
          {!collapsed && (
            <div className="dash-user-info">
              <div className="dash-user-name">{user?.name}</div>
              <div className="dash-user-role">Security Analyst</div>
            </div>
          )}
        </button>
      </div>

      {/* Portal menu — escapes overflow:hidden */}
      {menuOpen && createPortal(
        <div ref={menuRef} className="dash-user-menu" style={menuStyle}>
          <div className="dash-user-menu-header">
            <div className="dash-user-menu-name">{user?.name}</div>
            <div className="dash-user-menu-email">{user?.email}</div>
          </div>
          <button className="dash-user-menu-item" onClick={() => setMenuOpen(false)}>
            ⚙️ &nbsp; Settings
          </button>
          <button
            className="dash-user-menu-item dash-user-menu-item--danger"
            onClick={logout}
          >
            ↩ &nbsp; Logout
          </button>
        </div>,
        document.body
      )}

    </div>
  )
})
