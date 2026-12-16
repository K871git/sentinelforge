# SentinelForge — Day 2 UI Guide (CSS Architecture + JSX)
**Companion to:** `Sentinel_going_day2.md`
**Goal:** Dashboard UI with shared CSS — no inline styles, no duplicated color values

---

## CSS Architecture

```
frontend/src/
├── styles/
│   ├── theme.css         ← global — vars + .card .badge-* .btn-primary .spinner
│   │                        imported ONCE in main.jsx
│   ├── dashboard.css     ← NEW — all dashboard page styles
│   │                        imported ONCE in Layout.jsx
│   └── (Login.css        ← auth only — lp-* + form-* shared by Register.jsx)
```

**Rule:** No hardcoded colors in JSX. All color comes from CSS classes or `var(--xxx)` vars.  
**Rule:** New dashboard page? Use classes from `dashboard.css`. No new CSS file needed.  
**Rule:** New shared pattern? Add a class to `dashboard.css`, use it everywhere.

---

## What Each File Covers

| File | Provides | Used by |
|---|---|---|
| `theme.css` | CSS vars, `.badge-*`, `.card`, `.btn-primary`, `.spinner` | Every page |
| `dashboard.css` | Layout shell, sidebar, stat cards, tables, buttons, forms, AI UI | All dashboard pages |
| `Login.css` | `lp-*` layout, `form-*` inputs | Login.jsx + Register.jsx |

---

## Import dashboard.css

Add ONE import in `Layout.jsx`:

```jsx
import '../../styles/dashboard.css'
```

That's it. Every page that uses `<Layout>` gets all dashboard styles automatically.

---

## Component Files

---

### SeverityBadge.jsx
**File:** `frontend/src/components/SeverityBadge.jsx`

Uses `.badge` and `.badge-{level}` already defined in `theme.css` — zero new CSS.

```jsx
export default function SeverityBadge({ level }) {
  return <span className={`badge badge-${level}`}>{level}</span>
}
```

---

### Sidebar.jsx
**File:** `frontend/src/components/Sidebar.jsx`

```jsx
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard',       label: 'Dashboard' },
  { to: '/security-events', label: 'Security Events' },
  { to: '/incidents',       label: 'Incidents' },
  { to: '/ai-analysis',     label: 'AI Analysis' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <div className="dash-sidebar">
      <div className="dash-sidebar-brand">
        <h2>SentinelForge</h2>
        <p>{user?.name}</p>
      </div>

      <nav className="dash-nav">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `dash-nav-link${isActive ? ' active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="dash-sidebar-footer">
        <button className="dash-logout" onClick={logout}>
          Logout
        </button>
      </div>
    </div>
  )
}
```

---

### Layout.jsx
**File:** `frontend/src/components/Layout.jsx`

```jsx
import '../../styles/dashboard.css'
import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div className="dash-shell">
      <Sidebar />
      <main className="dash-main">
        {children}
      </main>
    </div>
  )
}
```

---

### usePolling.js
**File:** `frontend/src/hooks/usePolling.js`

No CSS — logic unchanged from Day 2 guide.

```js
import { useEffect, useRef } from 'react'

export default function usePolling(callback, interval, active) {
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    if (!active) return
    const tick = () => savedCallback.current()
    tick()
    const id = setInterval(tick, interval)
    return () => clearInterval(id)
  }, [interval, active])
}
```

> `useRef` for callback — prevents stale closure. `active` flag stops polling when done.

---

### Dashboard.jsx
**File:** `frontend/src/pages/Dashboard.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'

const STAT_CARDS = [
  { key: 'total_events',     label: 'Total Events',     color: 'blue'   },
  { key: 'critical_events',  label: 'Critical Events',  color: 'red'    },
  { key: 'open_incidents',   label: 'Open Incidents',   color: 'orange' },
  { key: 'total_incidents',  label: 'Total Incidents',  color: 'purple' },
  { key: 'total_analyses',   label: 'AI Analyses',      color: 'green'  },
  { key: 'pending_analyses', label: 'Pending Analyses', color: 'yellow' },
]

export default function Dashboard() {
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    api.get('/api/dashboard/stats')
      .then(res => setStats(res.data.data))
      .catch(() => setError('Failed to load stats.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Layout><p className="dash-loading">Loading...</p></Layout>
  if (error)   return <Layout><p className="dash-error">{error}</p></Layout>

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">Dashboard</h1>
      </div>

      <div className="dash-stats">
        {STAT_CARDS.map(card => (
          <div key={card.key} className={`stat-card stat-card--${card.color}`}>
            <p className="stat-card-label">{card.label}</p>
            <h2 className="stat-card-value">{stats?.[card.key] ?? '—'}</h2>
          </div>
        ))}
      </div>
    </Layout>
  )
}
```

> `STAT_CARDS` array — adding a new stat = one object, not a new JSX block. Pattern: data-driven render.

---

### SecurityEvents.jsx
**File:** `frontend/src/pages/SecurityEvents.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const TABLE_HEADERS = ['Event Type', 'Severity', 'Source', 'IP Address', 'Occurred At']

export default function SecurityEvents() {
  const [events, setEvents]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [severity, setSeverity] = useState('')
  const [page, setPage]         = useState(1)
  const [meta, setMeta]         = useState(null)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (severity) params.append('severity', severity)

    api.get(`/api/security-events?${params}`)
      .then(res => {
        setEvents(res.data.data)
        setMeta(res.data.meta)
      })
      .finally(() => setLoading(false))
  }, [severity, page])

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">Security Events</h1>

        <div className="dash-filter-row">
          <select
            className="dash-input"
            style={{ width: 'auto' }}
            value={severity}
            onChange={e => { setSeverity(e.target.value); setPage(1) }}
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="dash-loading">Loading...</p>
      ) : (
        <>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  {TABLE_HEADERS.map(h => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {events.map(event => (
                  <tr key={event.id}>
                    <td>{event.event_type}</td>
                    <td><SeverityBadge level={event.severity} /></td>
                    <td className="dash-table-muted">{event.source}</td>
                    <td className="dash-table-mono">{event.ip_address || '—'}</td>
                    <td className="dash-table-muted">
                      {new Date(event.occured_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {events.length === 0 && (
                  <tr>
                    <td colSpan={5} className="dash-table-empty">No events found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {meta && (
            <div className="dash-pagination">
              <button
                className="dash-btn dash-btn--ghost dash-btn--sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Prev
              </button>
              <span className="dash-pagination-info">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                className="dash-btn dash-btn--ghost dash-btn--sm"
                onClick={() => setPage(p => p + 1)}
                disabled={page === meta.last_page}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </Layout>
  )
}
```

---

### Incidents.jsx
**File:** `frontend/src/pages/Incidents.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low']

const EMPTY_FORM = {
  title: '',
  severity: 'medium',
  detected_at: '',
  description: '',
  security_event_id: '',
}

export default function Incidents() {
  const [incidents, setIncidents]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError]   = useState('')
  const [form, setForm]             = useState(EMPTY_FORM)

  const load = () => {
    setLoading(true)
    api.get('/api/incidents')
      .then(res => setIncidents(res.data.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleCreate = async e => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      await api.post('/api/incidents', {
        ...form,
        security_event_id: form.security_event_id || null,
      })
      setShowForm(false)
      setForm(EMPTY_FORM)
      load()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create incident.')
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (id, status) => {
    await api.put(`/api/incidents/${id}`, { status })
    load()
  }

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">Incidents</h1>
        <button
          className="dash-btn dash-btn--primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ New Incident'}
        </button>
      </div>

      {showForm && (
        <div className="dash-panel">
          <p className="dash-panel-title">Create Incident</p>
          {formError && <div className="dash-alert dash-alert--error">{formError}</div>}

          <form onSubmit={handleCreate} className="dash-form">
            <input
              name="title"
              className="dash-input"
              placeholder="Incident title *"
              value={form.title}
              onChange={handleChange}
              required
            />

            <select
              name="severity"
              className="dash-input"
              value={form.severity}
              onChange={handleChange}
            >
              {SEVERITY_OPTIONS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <input
              name="detected_at"
              type="datetime-local"
              className="dash-input"
              value={form.detected_at}
              onChange={handleChange}
              required
            />

            <input
              name="security_event_id"
              className="dash-input"
              placeholder="Security Event ID (optional)"
              value={form.security_event_id}
              onChange={handleChange}
            />

            <textarea
              name="description"
              className="dash-input"
              placeholder="Description (optional)"
              value={form.description}
              onChange={handleChange}
              rows={3}
            />

            <button
              type="submit"
              className="dash-btn dash-btn--success dash-btn--full"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Incident'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <p className="dash-loading">Loading...</p>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                {['#', 'Title', 'Severity', 'Status', 'Detected', 'Action'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {incidents.map(inc => (
                <tr key={inc.id}>
                  <td className="dash-table-mono">{inc.incident_number}</td>
                  <td>{inc.title}</td>
                  <td><SeverityBadge level={inc.severity} /></td>
                  <td>
                    <span className={`inc-status inc-status--${inc.status}`}>
                      {inc.status}
                    </span>
                  </td>
                  <td className="dash-table-muted">
                    {new Date(inc.detected_at).toLocaleDateString()}
                  </td>
                  <td>
                    {inc.status === 'open' && (
                      <button
                        className="dash-btn dash-btn--warning dash-btn--sm"
                        onClick={() => updateStatus(inc.id, 'investigating')}
                      >
                        Investigate
                      </button>
                    )}
                    {inc.status === 'investigating' && (
                      <button
                        className="dash-btn dash-btn--success dash-btn--sm"
                        onClick={() => updateStatus(inc.id, 'resolved')}
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {incidents.length === 0 && (
                <tr>
                  <td colSpan={6} className="dash-table-empty">No incidents found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  )
}
```

---

### AiAnalysis.jsx
**File:** `frontend/src/pages/AiAnalysis.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import usePolling from '../hooks/usePolling'

const ANALYSIS_TYPES = [
  'threat_analysis',
  'log_summary',
  'incident_triage',
  'vulnerability_scan',
  'report_summary',
]

const EMPTY_FORM = { analysis_type: 'threat_analysis', input: { prompt: '' } }

export default function AiAnalysis() {
  const [analyses, setAnalyses]           = useState([])
  const [form, setForm]                   = useState(EMPTY_FORM)
  const [submitting, setSubmitting]       = useState(false)
  const [error, setError]                 = useState('')
  const [pollingId, setPollingId]         = useState(null)
  const [pollingResult, setPollingResult] = useState(null)

  const loadAnalyses = () => {
    api.get('/api/ai-analyses').then(res => setAnalyses(res.data.data || []))
  }

  useEffect(() => { loadAnalyses() }, [])

  usePolling(
    () => {
      if (!pollingId) return
      api.get(`/api/ai-analyses/${pollingId}`).then(res => {
        const data = res.data.data
        if (data.status === 'completed' || data.status === 'failed') {
          setPollingResult(data)
          setPollingId(null)
          loadAnalyses()
        }
      })
    },
    3000,
    !!pollingId
  )

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setPollingResult(null)
    setSubmitting(true)
    try {
      const res = await api.post('/api/ai-analyses', form)
      setPollingId(res.data.data.id)
      setForm(EMPTY_FORM)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">AI Analysis</h1>
      </div>

      {/* Submit Form */}
      <div className="dash-panel">
        <p className="dash-panel-title">New Analysis</p>

        {error && <div className="dash-alert dash-alert--error">{error}</div>}

        <form onSubmit={handleSubmit} className="dash-form">
          <select
            className="dash-input"
            value={form.analysis_type}
            onChange={e => setForm({ ...form, analysis_type: e.target.value })}
          >
            {ANALYSIS_TYPES.map(t => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>

          <textarea
            className="dash-input"
            placeholder="Enter your prompt... (min 10 characters)"
            value={form.input.prompt}
            onChange={e => setForm({ ...form, input: { prompt: e.target.value } })}
            rows={5}
            required
          />

          <button
            type="submit"
            className="dash-btn dash-btn--primary dash-btn--full"
            disabled={submitting || !!pollingId}
          >
            {submitting ? 'Submitting...' : pollingId ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>

        {pollingId && !pollingResult && (
          <div className="ai-polling">
            AI is analyzing... polling every 3 seconds
          </div>
        )}

        {pollingResult && (
          <div className={`ai-result ai-result--${pollingResult.status}`}>
            <p className="ai-result-status">
              {pollingResult.status === 'completed' ? 'Analysis Complete' : 'Analysis Failed'}
            </p>
            {pollingResult.status === 'completed' ? (
              <p className="ai-result-text">{pollingResult.result?.response}</p>
            ) : (
              <p className="ai-result-text">{pollingResult.error_message || 'Unknown error.'}</p>
            )}
          </div>
        )}
      </div>

      {/* Previous Analyses */}
      <h3 style={{ color: 'var(--text-primary)', marginBottom: 16 }}>Previous Analyses</h3>
      <div className="ai-history-list">
        {analyses.map(a => (
          <div key={a.id} className="ai-history-card">
            <div className="ai-history-header">
              <span className="ai-history-type">{a.analysis_type}</span>
              <span className="ai-history-time">{new Date(a.created_at).toLocaleString()}</span>
            </div>
            <p className={`ai-history-status ai-history-status--${a.status}`}>{a.status}</p>
            {a.status === 'completed' && a.result?.response && (
              <p className="ai-history-preview">
                {a.result.response.slice(0, 200)}...
              </p>
            )}
          </div>
        ))}
        {analyses.length === 0 && (
          <p className="dash-loading">No analyses yet.</p>
        )}
      </div>
    </Layout>
  )
}
```

---

### App.jsx
**File:** `frontend/src/App.jsx`

Unchanged from original Day 2 guide — just adding new routes:

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import SecurityEvents from './pages/SecurityEvents'
import Incidents from './pages/Incidents'
import AiAnalysis from './pages/AiAnalysis'

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard"       element={<Protected><Dashboard /></Protected>} />
          <Route path="/security-events" element={<Protected><SecurityEvents /></Protected>} />
          <Route path="/incidents"       element={<Protected><Incidents /></Protected>} />
          <Route path="/ai-analysis"     element={<Protected><AiAnalysis /></Protected>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

---

## Class Reuse Map

| Class | Used in |
|---|---|
| `dash-shell`, `dash-sidebar`, `dash-main` | Layout.jsx only |
| `dash-sidebar-brand`, `dash-nav`, `dash-nav-link`, `dash-logout` | Sidebar.jsx only |
| `dash-page-header`, `dash-page-title` | Dashboard, SecurityEvents, Incidents, AiAnalysis |
| `dash-btn`, `dash-btn--*` | Incidents, SecurityEvents pagination, AiAnalysis |
| `dash-table-wrap`, `dash-table`, `dash-table th/td` | SecurityEvents, Incidents |
| `dash-table-muted`, `dash-table-mono`, `dash-table-empty` | SecurityEvents, Incidents |
| `dash-panel`, `dash-panel-title`, `dash-form`, `dash-input` | Incidents, AiAnalysis |
| `dash-alert`, `dash-alert--*` | Incidents, AiAnalysis |
| `dash-loading`, `dash-error` | Dashboard, SecurityEvents, Incidents, AiAnalysis |
| `dash-pagination`, `dash-pagination-info` | SecurityEvents |
| `stat-card`, `stat-card--*` | Dashboard only |
| `inc-status`, `inc-status--*` | Incidents only |
| `ai-polling`, `ai-result`, `ai-history-*` | AiAnalysis only |
| `badge`, `badge-*` | SeverityBadge (from theme.css) |

---

## Day 2 UI Checklist

```
CSS:
[ ] frontend/src/styles/dashboard.css created
[ ] dashboard.css imported in Layout.jsx (one line)
[ ] No inline styles in any dashboard JSX

COMPONENTS:
[ ] SeverityBadge.jsx — uses .badge .badge-{level} from theme.css
[ ] Sidebar.jsx — uses .dash-sidebar-* .dash-nav-link .dash-logout
[ ] Layout.jsx — uses .dash-shell .dash-main, imports dashboard.css

PAGES:
[ ] Dashboard.jsx — stat cards, data-driven STAT_CARDS array
[ ] SecurityEvents.jsx — table, filter select, pagination
[ ] Incidents.jsx — table, create form panel, status update buttons
[ ] AiAnalysis.jsx — form panel, polling indicator, result box, history list

ROUTING:
[ ] App.jsx — 4 protected routes added

VERIFY:
[ ] npm run dev — no console errors
[ ] /dashboard loads stats cards
[ ] /security-events shows events table, filter works
[ ] /incidents shows table, create form works, status buttons work
[ ] /ai-analysis form submits, polling shows, result displays
[ ] Sidebar active link highlights on each page
[ ] Logout button works
[ ] Light/dark theme toggle — content area switches, sidebar stays dark
```
