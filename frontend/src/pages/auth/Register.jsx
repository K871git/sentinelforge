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

const FIELDS = [
  { name: 'name',                  label: 'Full Name',        type: 'text',     icon: '👤', placeholder: 'John Doe',        auto: 'name' },
  { name: 'email',                 label: 'Email Address',    type: 'email',    icon: '✉',  placeholder: 'you@example.com', auto: 'email' },
  { name: 'password',              label: 'Password',         type: 'password', icon: '🔒', placeholder: '8+ characters',   auto: 'new-password' },
  { name: 'password_confirmation', label: 'Confirm Password', type: 'password', icon: '🔒', placeholder: 'Repeat password', auto: 'new-password' },
]

export default function Register() {
  const { register }  = useAuth()
  const navigate      = useNavigate()
  const { theme, toggle } = useTheme()
  const [form, setForm]       = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)
    try {
      await register(form)
      navigate('/login')
    } catch (err) {
      if (err.response?.status === 422) setErrors(err.response.data.errors || {})
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="lp-root">

      {/* ══ LEFT: Brand (always dark) — identical to Login ══ */}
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

      {/* ══ RIGHT: Form panel — same decorations, register form ══ */}
      <div className="lp-form-side">

        <div className="lp-blob lp-blob-1" />
        <div className="lp-blob lp-blob-2" />
        <div className="lp-blob lp-blob-3" />
        <div className="lp-blob lp-blob-4" />

        <div className="lp-ring-deco lp-ring-tr-1" />
        <div className="lp-ring-deco lp-ring-tr-2" />
        <div className="lp-ring-deco lp-ring-tr-3" />
        <div className="lp-ring-deco lp-ring-bl-1" />
        <div className="lp-ring-deco lp-ring-bl-2" />

        <div className="lp-hud lp-hud-tl" />
        <div className="lp-hud lp-hud-bl" />
        <div className="lp-hud lp-hud-br" />

        <button className="lp-theme-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        <div className="lp-card">

          {/* Mobile brand */}
          <div className="lp-mobile-brand">
            <img src="/img/logo/SF_logo-remove_bg.png" alt="SF" className="lp-mobile-logo" />
            <div>
              <div className="lp-mobile-name">SentinelForge</div>
              <div className="lp-mobile-tag">SECURITY OPERATIONS</div>
            </div>
          </div>

          <div className="lp-card-header">
            <h2>Create account</h2>
            <p>Join your security operations workspace</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-fields">
              {FIELDS.map(f => (
                <div key={f.name} className="form-field">
                  <label className="form-label">{f.label}</label>
                  <div className="form-input-wrap">
                    <input
                      type={f.type}
                      name={f.name}
                      value={form[f.name]}
                      onChange={handleChange}
                      placeholder={f.placeholder}
                      required
                      autoComplete={f.auto}
                      className={`form-input${errors[f.name] ? ' input-error' : ''}`}
                    />
                    <span className="form-input-icon">{f.icon}</span>
                  </div>
                  {errors[f.name] && <span className="form-field-error">{errors[f.name][0]}</span>}
                </div>
              ))}
            </div>

            <button type="submit" disabled={loading} className="login-submit">
              {loading ? <><span className="spinner" /> Creating account...</> : 'Create Account →'}
            </button>
          </form>

          <p className="form-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>

        </div>
      </div>
    </div>
  )
}
