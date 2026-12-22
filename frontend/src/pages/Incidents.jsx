import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'
import { TableRowsSkel } from '../components/PageLoader'

const SEV_PILLS = [
  { label: 'All',      value: '' },
  { label: 'Critical', value: 'critical', color: '#ef4444' },
  { label: 'High',     value: 'high',     color: '#f97316' },
  { label: 'Medium',   value: 'medium',   color: '#f59e0b' },
  { label: 'Low',      value: 'low',      color: '#22d3ee' },
]
const STATUS_PILLS = [
  { label: 'All',           value: '' },
  { label: 'Open',          value: 'open',          color: '#ef4444' },
  { label: 'Investigating', value: 'investigating',  color: '#f97316' },
  { label: 'Resolved',      value: 'resolved',       color: '#22c55e' },
]
const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low']
const EMPTY_FORM = { title: '', severity: 'medium', detected_at: '', description: '', security_event_id: '' }

function relTime(d) {
  if (!d) return '—'
  const diff = (Date.now() - new Date(d)) / 1000
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function StatCard({ value, label, color, icon, loading }) {
  return (
    <div className="sec-stat-card" style={{ borderTopColor: `${color}80` }}>
      <div className="sec-stat-glow" style={{ background: `radial-gradient(ellipse at top right, ${color}18 0%, transparent 70%)` }} />
      {!loading && (
        <div style={{ position: 'absolute', right: 8, bottom: -2, fontSize: 68, fontWeight: 900, color, opacity: 0.06, pointerEvents: 'none', userSelect: 'none', lineHeight: 1 }}>
          {(value ?? 0).toLocaleString()}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8, background: `${color}15`, border: `1px solid ${color}30`, fontSize: 15 }}>{icon}</span>
      </div>
      <div className="sec-stat-num" style={{ color, textShadow: `0 0 20px ${color}40` }}>
        {loading ? <span className="sec-stat-skeleton" /> : (value ?? 0).toLocaleString()}
      </div>
    </div>
  )
}

/* ── Create Drawer ─────────────────────────────────────────────── */
function CreateDrawer({ open, onClose, onCreated }) {
  const [form, setForm]         = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]       = useState('')

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post('/api/incidents', { ...form, security_event_id: form.security_event_id || null })
      setForm(EMPTY_FORM)
      onCreated()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create incident.')
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <>
      {open && <div className="sf-drawer-overlay" onClick={onClose} />}
      <div className={`sf-drawer${open ? ' sf-drawer--open' : ''}`}>
        <div className="sf-drawer-head">
          <span className="sf-drawer-title">+ New Incident</span>
          <button className="sf-drawer-close" onClick={onClose}>×</button>
        </div>
        <div className="sf-drawer-body">
          {error && <div className="dash-alert dash-alert--error">{error}</div>}
          <form onSubmit={handleSubmit} className="dash-form" style={{ gap: 10 }}>

            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Title *
              </label>
              <input name="title" className="dash-input" placeholder="Incident title"
                value={form.title} onChange={handleChange} required />
            </div>

            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Severity
              </label>
              <select name="severity" className="dash-input" value={form.severity} onChange={handleChange}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Detected At *
              </label>
              <input name="detected_at" type="datetime-local" className="dash-input"
                value={form.detected_at} onChange={handleChange} required />
            </div>

            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Linked Event ID <span style={{ opacity: 0.5 }}>(optional)</span>
              </label>
              <input name="security_event_id" className="dash-input" placeholder="e.g. 42"
                value={form.security_event_id} onChange={handleChange} />
            </div>

            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Description <span style={{ opacity: 0.5 }}>(optional)</span>
              </label>
              <textarea name="description" className="dash-input" placeholder="What happened?" rows={4}
                value={form.description} onChange={handleChange} style={{ resize: 'vertical' }} />
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button type="button" className="dash-btn dash-btn--ghost" style={{ flex: 1 }} onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="dash-btn dash-btn--success" style={{ flex: 2 }} disabled={submitting}>
                {submitting ? 'Creating...' : '+ Create Incident'}
              </button>
            </div>

          </form>
        </div>
      </div>
    </>,
    document.body
  )
}

/* ── Main Page ─────────────────────────────────────────────────── */
export default function Incidents() {
  const navigate                        = useNavigate()
  const [incidents, setIncidents]       = useState([])
  const [stats, setStats]               = useState(null)
  const [loading, setLoading]           = useState(true)
  const [filters, setFilters]           = useState({ severity: '', status: '' })
  const [showDrawer, setShowDrawer]     = useState(false)
  const [statusUpdating, setStatusUpdating] = useState(null)

  const fetchIncidents = useCallback(() => {
    setLoading(true)
    const params = {}
    if (filters.severity) params.severity = filters.severity
    if (filters.status)   params.status   = filters.status
    api.get('/api/incidents', { params })
      .then(res => {
        setIncidents(res.data.data)
        if (res.data.stats) setStats(res.data.stats)
      })
      .finally(() => setLoading(false))
  }, [filters])

  useEffect(() => { fetchIncidents() }, [fetchIncidents])

  const latestFetch = useRef({})
  latestFetch.current = { fetchIncidents }
  useEffect(() => {
    const id = setInterval(() => latestFetch.current.fetchIncidents(), 30_000)
    return () => clearInterval(id)
  }, [])

  const handleInlineStatus = useCallback(async (incId, newStatus, e) => {
    e.stopPropagation()
    setStatusUpdating(incId)
    // Optimistic update
    setIncidents(prev => prev.map(i => i.id === incId ? { ...i, status: newStatus } : i))
    try {
      await api.put(`/api/incidents/${incId}`, { status: newStatus })
    } catch {
      fetchIncidents() // revert on error
    } finally {
      setStatusUpdating(null)
    }
  }, [fetchIncidents])

  const hasFilters   = filters.severity || filters.status
  const clearFilters = () => setFilters({ severity: '', status: '' })

  return (
    <Layout>
      <CreateDrawer
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        onCreated={fetchIncidents}
      />

      {/* ── Page Header ───────────────────────────────────────────── */}
      <div className="sec-page-header">
        <div>
          <h1 className="sec-page-title">Incidents</h1>
          <p className="sec-page-sub">
            {stats
              ? `${stats.total} total · ${stats.open ?? 0} open · ${stats.investigating ?? 0} investigating`
              : 'Loading...'}
          </p>
        </div>
        <button
          className="dash-btn dash-btn--primary"
          style={{ flexShrink: 0 }}
          onClick={() => setShowDrawer(true)}
        >
          + New Incident
        </button>
      </div>

      {/* ── Stat Cards ────────────────────────────────────────────── */}
      <div className="sec-stat-grid">
        <StatCard value={stats?.total}         label="Total Incidents" color="#22d3ee" icon="🛡️" loading={loading} />
        <StatCard value={stats?.critical}      label="Critical"        color="#ef4444" icon="🔴" loading={loading} />
        <StatCard value={stats?.investigating} label="Investigating"   color="#f97316" icon="🔍" loading={loading} />
        <StatCard value={stats?.resolved}      label="Resolved"        color="#22c55e" icon="✓"  loading={loading} />
      </div>

      {/* ── Filter Bar ────────────────────────────────────────────── */}
      <div className="sec-cmd-bar">
        <span className="sec-cmd-label">Severity</span>
        <div className="sec-sev-pills">
          {SEV_PILLS.map(p => (
            <button key={p.value}
              className={`sec-sev-pill${filters.severity === p.value ? ' active' : ''}`}
              style={filters.severity === p.value && p.color ? { borderColor: p.color, color: p.color, background: `${p.color}15`, boxShadow: `0 0 10px ${p.color}25` } : {}}
              onClick={() => setFilters(f => ({ ...f, severity: p.value }))}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="sec-cmd-divider" />
        <span className="sec-cmd-label">Status</span>
        <div className="sec-sev-pills">
          {STATUS_PILLS.map(p => (
            <button key={p.value}
              className={`sec-sev-pill${filters.status === p.value ? ' active' : ''}`}
              style={filters.status === p.value && p.color ? { borderColor: p.color, color: p.color, background: `${p.color}15`, boxShadow: `0 0 10px ${p.color}25` } : {}}
              onClick={() => setFilters(f => ({ ...f, status: p.value }))}
            >
              {p.label}
            </button>
          ))}
        </div>
        {hasFilters && (
          <>
            <div className="sec-cmd-divider" />
            <button className="sec-clear-btn" onClick={clearFilters}>✕ Clear</button>
          </>
        )}
        <span className="sec-results-count">
          {incidents.length} result{incidents.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Incidents Table ───────────────────────────────────────── */}
      <div className="inc-table-wrap">
        <div className="inc-table-scroll">
          <table className="inc-table dash-table">
            <thead>
              <tr>
                <th style={{ width: 128 }}>#</th>
                <th>Title</th>
                <th style={{ width: 115 }}>Severity</th>
                <th style={{ width: 165 }}>Status</th>
                <th className="inc-col-assigned" style={{ width: 130 }}>Assigned</th>
                <th className="inc-col-detected" style={{ width: 100 }}>Detected</th>
                <th style={{ width: 28 }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkel rows={8} cols={['14%','12%','10%','18%','12%','14%','10%']} />
              ) : incidents.length === 0 ? (
                <tr><td colSpan={7} className="dash-table-empty">No incidents found.</td></tr>
              ) : incidents.map(inc => (
                <tr
                  key={inc.id}
                  className={`inc-row inc-sev-row--${inc.severity}`}
                  onClick={() => navigate(`/incidents/${inc.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="dash-table-mono" style={{ fontSize: 11, color: 'var(--accent)', letterSpacing: '0.04em' }}>
                    {inc.incident_number}
                  </td>
                  <td className="inc-title-cell">{inc.title}</td>
                  <td><SeverityBadge level={inc.severity} /></td>

                  {/* Inline status change — stopPropagation so it doesn't navigate */}
                  <td onClick={e => e.stopPropagation()}>
                    <select
                      className={`inc-status-sel sel--${inc.status}`}
                      value={inc.status}
                      disabled={statusUpdating === inc.id}
                      onChange={e => handleInlineStatus(inc.id, e.target.value, e)}
                    >
                      <option value="open">● Open</option>
                      <option value="investigating">◎ Investigating</option>
                      <option value="resolved">✓ Resolved</option>
                    </select>
                  </td>

                  <td className="inc-col-assigned" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {inc.assigned_to ?? <span style={{ opacity: 0.4 }}>Unassigned</span>}
                  </td>
                  <td className="inc-col-detected">
                    <span className="sec-rel-time" title={inc.detected_at ? new Date(inc.detected_at).toLocaleString() : ''}>
                      {relTime(inc.detected_at)}
                    </span>
                  </td>
                  <td><span className="inc-view-arrow">›</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </Layout>
  )
}
