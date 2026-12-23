import { memo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../hooks/useTheme'

function getInitials(name) {
  if (!name) return 'U'
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}

export default memo(function Topbar({ title, onMenuToggle }) {
  const { user } = useAuth()
  const { theme, toggle } = useTheme()

  return (
    <div className="dash-topbar">
      <div className="dash-topbar-left">
        <span className="dash-topbar-title">{title}</span>
      </div>

      <div className="dash-topbar-right">
        <button className="topbar-icon-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        <div className="topbar-notif-wrap">
          <button className="topbar-icon-btn" aria-label="Notifications">
            🔔
          </button>
          <span className="topbar-notif-dot" />
        </div>

        <div className="topbar-divider" />

        <div className="topbar-user">
          <div className="topbar-avatar">{getInitials(user?.name)}</div>
          <span className="topbar-username">{user?.name}</span>
        </div>
      </div>
    </div>
  )
})
