import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const STAT_CARDS = [
  { key: 'total_events',    label: 'Total Events',    color: 'blue',   icon: '📡' },
  { key: 'critical_events', label: 'Critical Events', color: 'red',    icon: '🚨' },
  { key: 'open_incidents',  label: 'Open Incidents',  color: 'orange', icon: '⚡' },
  { key: 'investigating',   label: 'Investigating',   color: 'yellow', icon: '🔍' },
  { key: 'ai_analyses',     label: 'AI Analyses',     color: 'green',  icon: '🤖' },
  { key: 'audit_logs',      label: 'Audit Logs',      color: 'purple', icon: '📋' },
]

const SEV_ORDER = ['critical', 'high', 'medium', 'low']
const SEV_COLORS = {
  critical: 'var(--sev-critical)',
  high:     'var(--sev-high)',
  medium:   'var(--sev-medium)',
  low:      'var(--sev-low)',
}

function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function StatusDot({ status }) {
  return <span className={`inc-dot inc-dot--${(status || 'closed').toLowerCase()}`} />
}

export default function Dashboard() {
  const [stats,      setStats]      = useState(null)
  const [events,     setEvents]     = useState([])
  const [incidents,  setIncidents]  = useState([])
  const [analyses,   setAnalyses]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [sRes, eRes, iRes, aRes] = await Promise.all([
        api.get('/api/dashboard/stats'),
        api.get('/api/security-events?per_page=6'),
        api.get('/api/incidents?per_page=5'),
        api.get('/api/ai-analyses?per_page=4'),
      ])
      setStats(sRes.data.data ?? sRes.data)
      setEvents(eRes.data.data ?? [])
      setIncidents(iRes.data.data ?? [])
      setAnalyses(aRes.data.data ?? [])
      setLastUpdated(new Date())
    } catch (e) {
      console.error('Dashboard fetch failed', e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(() => fetchAll(true), 30000)
    return () => clearInterval(interval)
  }, [fetchAll])

  // Severity distribution from the events sample we already fetched
  const sevCounts = events.reduce((acc, e) => {
    const s = (e.severity || 'low').toLowerCase()
    acc[s] = (acc[s] || 0) + 1
    return acc
  }, {})
  if (stats?.critical_events) sevCounts.critical = stats.critical_events

  const totalForPct = stats?.total_events || 1

  if (loading) return <Layout><p className="dash-loading">Loading dashboard…</p></Layout>

  return (
    <Layout>

      {/* ── Page Header ──────────────────────────────────────── */}
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Dashboard</h1>
          <p className="dash-page-subtitle">
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString()} · auto-refresh 30s`
              : 'Fetching data…'}
          </p>
        </div>
        <button
          className="dash-btn dash-btn--ghost dash-btn--sm"
          onClick={() => fetchAll(true)}
          disabled={refreshing}
        >
          {refreshing ? '…' : '↻'}&nbsp; Refresh
        </button>
      </div>

      {/* ── Stat Cards ───────────────────────────────────────── */}
      <div className="dash-stats">
        {STAT_CARDS.map(card => (
          <div key={card.key} className={`stat-card stat-card--${card.color}`}>
            <span className="stat-card-icon">{card.icon}</span>
            <h2 className="stat-card-value">{stats?.[card.key] ?? '—'}</h2>
            <p className="stat-card-label">{card.label}</p>
          </div>
        ))}
      </div>

      {/* ── Main Row: Events + Incidents ─────────────────────── */}
      <div className="db-grid db-grid--2-1">

        {/* Recent Security Events */}
        <div className="dash-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">Recent Security Events</h2>
            <Link to="/security-events" className="db-view-all">View all →</Link>
          </div>
          {events.length === 0 ? (
            <p className="dash-table-empty">No events recorded yet.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Event Type</th>
                    <th>Source Host</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(ev => (
                    <tr key={ev.id}>
                      <td><SeverityBadge level={ev.severity} /></td>
                      <td className="dash-table-muted">{ev.event_type || '—'}</td>
                      <td className="dash-table-mono">{ev.source_host || '—'}</td>
                      <td className="dash-table-mono">{timeAgo(ev.occured_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Active Incidents */}
        <div className="dash-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">Active Incidents</h2>
            <Link to="/incidents" className="db-view-all">View all →</Link>
          </div>
          {incidents.length === 0 ? (
            <p className="dash-table-empty">No active incidents.</p>
          ) : (
            <div className="db-incident-list">
              {incidents.map(inc => (
                <div key={inc.id} className="db-incident-row">
                  <StatusDot status={inc.status} />
                  <div className="db-incident-body">
                    <div className="db-incident-title">{inc.title}</div>
                    <div className="db-incident-meta">
                      <SeverityBadge level={inc.severity} />
                      <span className="dash-table-mono">{timeAgo(inc.created_at)}</span>
                    </div>
                  </div>
                  <span className={`inc-status inc-status--${(inc.status || '').toLowerCase()}`}>
                    {inc.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ── Bottom Row: Threat Distribution + AI Queue ───────── */}
      <div className="db-grid db-grid--1-1">

        {/* Threat Distribution */}
        <div className="dash-panel">
          <h2 className="dash-panel-title">Threat Distribution</h2>
          <div className="db-threat-bars">
            {SEV_ORDER.map(sev => {
              const count = sevCounts[sev] || 0
              const pct   = Math.round((count / totalForPct) * 100)
              return (
                <div key={sev} className="db-threat-row">
                  <span className="db-threat-label">
                    {sev.charAt(0).toUpperCase() + sev.slice(1)}
                  </span>
                  <div className="db-threat-track">
                    <div
                      className="db-threat-fill"
                      style={{
                        width:      `${Math.max(pct, count > 0 ? 3 : 0)}%`,
                        background: SEV_COLORS[sev],
                      }}
                    />
                  </div>
                  <span className="db-threat-count" style={{ color: SEV_COLORS[sev] }}>
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
          <p className="db-threat-note">
            Based on {events.length} recent events · critical count from live stats
          </p>
        </div>

        {/* AI Analysis Queue */}
        <div className="dash-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">AI Analysis Queue</h2>
            <Link to="/ai-analysis" className="db-view-all">View all →</Link>
          </div>
          {analyses.length === 0 ? (
            <p className="dash-table-empty">No analyses yet.</p>
          ) : (
            <div className="db-ai-list">
              {analyses.map(a => (
                <div key={a.id} className="db-ai-row">
                  <span className={`db-ai-status-icon db-ai-status-icon--${a.status}`}>
                    {a.status === 'completed' ? '✓' : a.status === 'failed' ? '✗' : '⟳'}
                  </span>
                  <div className="db-ai-body">
                    <div className="db-ai-type">{a.analysis_type || 'Analysis'}</div>
                    <div className="db-ai-time">{timeAgo(a.created_at)}</div>
                  </div>
                  <span className={`ai-history-status ai-history-status--${a.status}`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </Layout>
  )
}
