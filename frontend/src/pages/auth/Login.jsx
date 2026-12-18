import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../hooks/useTheme'
import './Login.css'

const FEATURES = [
  { icon: '🛡️', label: 'Threat Detection',  desc: 'Real-time across all endpoints' },
  { icon: '📡', label: 'Network Analysis',   desc: 'Traffic & anomaly monitoring' },
  { icon: '🤖', label: 'AI Intelligence',    desc: 'Ollama-powered threat scoring' },
]

export default function Login() {
  const { login }  = useAuth()
  const navigate   = useNavigate()
  const { theme, toggle } = useTheme()
  const [email, setEmail]           = useState('')
  const [password, setPassword]     = useState('')
  const [showPassword, setShowPass] = useState(false)
  const [error, setError]           = useState('')
  const [loading, setLoading]       = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="lp-root">

      {/* ══ LEFT: Brand (always dark) ══ */}
      <div className="lp-brand">
        <div className="lp-scanline" />

        <div className="lp-brand-top">
          <div className="lp-mini-wrap">
            <img src="/img/logo/SF_logo-remove_bg.png" alt="SF" className="lp-mini-logo" />
          </div>
          <div>
            <div className="lp-mini-name">SentinelForge</div>
            <div className="lp-mini-tag">SECURITY OPERATIONS</div>
          </div>
        </div>

        <div className="lp-brand-center">
          <div className="lp-hero-wrap">
            <div className="lp-hero-glow" />
            <div className="lp-ring lp-ring-1" />
            <div className="lp-ring lp-ring-2" />
            <div className="lp-ring lp-ring-3" />
            <img src="/img/logo/SF_logo-remove_bg.png" alt="" className="lp-hero-logo" />
          </div>
          <h2 className="lp-headline">Defend. <span>Detect.</span><br />Respond.</h2>
          <p className="lp-sub">
            Unified XDR platform for real-time threat monitoring,
            incident investigation &amp; AI-powered intelligence.
          </p>
        </div>

        <div className="lp-features">
          {FEATURES.map(f => (
            <div key={f.label} className="lp-feat">
              <span className="lp-feat-icon">{f.icon}</span>
              <div>
                <div className="lp-feat-label">{f.label}</div>
                <div className="lp-feat-desc">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="lp-brand-footer">
          <span className="lp-status-dot" />
          All systems operational &nbsp;·&nbsp; v1.0 MVP
        </div>
      </div>

      {/* ══ RIGHT: Form panel (themed) ══ */}
      <div className="lp-form-side">

        {/* Moving blurred color blobs */}
        <div className="lp-blob lp-blob-1" />
        <div className="lp-blob lp-blob-2" />
        <div className="lp-blob lp-blob-3" />
        <div className="lp-blob lp-blob-4" />

        {/* Concentric ring outlines — corners */}
        <div className="lp-ring-deco lp-ring-tr-1" />
        <div className="lp-ring-deco lp-ring-tr-2" />
        <div className="lp-ring-deco lp-ring-tr-3" />
        <div className="lp-ring-deco lp-ring-bl-1" />
        <div className="lp-ring-deco lp-ring-bl-2" />

        {/* HUD corner brackets */}
        <div className="lp-hud lp-hud-tl" />
        <div className="lp-hud lp-hud-bl" />
        <div className="lp-hud lp-hud-br" />

        {/* Theme toggle */}
        <button className="lp-theme-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* Glassmorphic form card */}
        <div className="lp-card">

          {/* Mobile only: brand shown when left panel is hidden */}
          <div className="lp-mobile-brand">
            <img src="/img/logo/SF_logo-remove_bg.png" alt="SF" className="lp-mobile-logo" />
            <div>
              <div className="lp-mobile-name">SentinelForge</div>
              <div className="lp-mobile-tag">SECURITY OPERATIONS</div>
            </div>
          </div>

          <div className="lp-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to your security workspace</p>
          </div>

          {error && <div className="form-alert"><span>⚠</span> {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-fields">
              <div className="form-field">
                <label className="form-label">Email Address</label>
                <div className="form-input-wrap">
                  <input
                    type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="admin@sentinel.dev"
                    required autoComplete="email"
                    className="form-input"
                  />
                  <span className="form-input-icon">✉</span>
                </div>
              </div>
              <div className="form-field">
                <label className="form-label">Password</label>
                <div className="form-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required autoComplete="current-password"
                    className="form-input"
                  />
                  <button
                    type="button"
                    className="form-input-toggle"
                    onClick={() => setShowPass(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? '🙈' : '👁'}
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="login-submit">
              {loading ? <><span className="spinner" /> Authenticating...</> : 'Sign In →'}
            </button>
          </form>

          <p className="form-footer">No account? <Link to="/register">Create one</Link></p>

        </div>
      </div>
    </div>
  )
}
