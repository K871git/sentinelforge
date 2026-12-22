import { useState, useEffect, useCallback, useRef, Fragment } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'
import { TableRowsSkel } from '../components/PageLoader'

/* ── Constants ───────────────────────────────────────────────── */
const DATE_RANGES = [
  { label: 'All Time', value: '' },
  { label: 'Today',    value: 'today' },
  { label: 'Last 7d',  value: '7d' },
  { label: 'Last 30d', value: '30d' },
]

const SEV_PILLS = [
  { label: 'All',      value: '' },
  { label: 'Critical', value: 'critical', color: '#ef4444' },
  { label: 'High',     value: 'high',     color: '#f97316' },
  { label: 'Medium',   value: 'medium',   color: '#f59e0b' },
  { label: 'Low',      value: 'low',      color: '#22d3ee' },
]

const SEV_COLOR = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#f59e0b',
  low:      '#22d3ee',
}

/* ── Helpers ─────────────────────────────────────────────────── */
function fromParam(range) {
  if (!range) return null
  const d = new Date()
  if (range === 'today')  { d.setHours(0, 0, 0, 0); return d.toISOString() }
  if (range === '7d')     { d.setDate(d.getDate() - 7);  return d.toISOString() }
  if (range === '30d')    { d.setDate(d.getDate() - 30); return d.toISOString() }
  return null
}

function relTime(iso) {
  if (!iso) return '—'
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60)    return `${s}s ago`
  if (s < 3600)  return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

function absTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function pct(part, total) {
  if (!total) return '0%'
  return `${((part / total) * 100).toFixed(0)}% of total`
}

/* ── Stat Card ────────────────────────────────────────────────── */
function StatCard({ value, label, color, icon, sublabel, loading, pulse }) {
  return (
    <div
      className={`sec-stat-card${pulse ? ' sec-stat-card--pulse' : ''}`}
      style={{ borderTopColor: `${color}80` }}
    >
      {/* Corner glow */}
      <div className="sec-stat-glow"
        style={{ background: `radial-gradient(circle at 100% 0%, ${color}1e, transparent 55%)` }} />

      {/* Ghost watermark */}
      {!loading && (
        <div style={{
          position: 'absolute', right: 8, bottom: -2,
          fontSize: 68, fontWeight: 900, lineHeight: 1,
          letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums',
          color, opacity: 0.06,
          pointerEvents: 'none', userSelect: 'none',
        }}>
          {(value ?? 0).toLocaleString()}
        </div>
      )}

      {/* Top row — label LEFT, icon RIGHT */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
        <span style={{
          fontSize: 10, fontWeight: 700,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase', letterSpacing: '0.1em',
          lineHeight: 1.4,
        }}>
          {label}
        </span>

        {/* Icon badge */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          width: 30, height: 30,
          borderRadius: 8,
          background: `${color}15`,
          border: `1px solid ${color}30`,
          fontSize: 15, lineHeight: 1,
        }}>
          {icon}
        </span>
      </div>

      {/* Number */}
      <div className="sec-stat-num" style={{ color, textShadow: `0 0 20px ${color}40` }}>
        {loading
          ? <span className="sec-stat-skeleton" />
          : (value ?? 0).toLocaleString()
        }
      </div>

      {/* Sublabel + pulse indicator row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
        {sublabel
          ? <div className="sec-stat-sub">{sublabel}</div>
          : <span />
        }
        {pulse && (
          <span className="sec-stat-pulse-dot"
            style={{ background: color, boxShadow: `0 0 6px ${color}`, flexShrink: 0 }} />
        )}
      </div>
    </div>
  )
}

/* ── Metadata renderer ────────────────────────────────────────── */
function MetaView({ metadata }) {
  if (!metadata) return (
    <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>None</span>
  )
  let obj = metadata
  if (typeof metadata === 'string') {
    try { obj = JSON.parse(metadata) }
    catch { return <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{metadata}</span> }
  }
  if (typeof obj !== 'object' || obj === null)
    return <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{String(obj)}</span>

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px 20px' }}>
      {Object.entries(obj).map(([k, v]) => (
        <span key={k} style={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{k}:</span>
          {' '}
          <span style={{ color: 'var(--text-primary)' }}>{String(v)}</span>
        </span>
      ))}
    </div>
  )
}

/* ── Main Page ────────────────────────────────────────────────── */
export default function SecurityEvents() {
  const [events, setEvents]           = useState([])
  const [stats, setStats]             = useState(null)
  const [loading, setLoading]         = useState(true)
  const [severity, setSeverity]       = useState('')
  const [eventType, setEventType]     = useState('')
  const [dateRange, setDateRange]     = useState('')
  const [page, setPage]               = useState(1)
  const [meta, setMeta]               = useState(null)
  const [expanded, setExpanded]       = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  // Stable ref so the 30s interval always calls latest fetch fns without resetting
  const latestFetch = useRef({})

  /* ── Fetchers ──────────────────────────────────────────────── */
  const fetchEvents = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (severity)  params.set('severity',   severity)
    if (eventType) params.set('event_type', eventType)
    const from = fromParam(dateRange)
    if (from) params.set('from', from)

    api.get(`/api/security-events?${params}`)
      .then(r => {
        setEvents(r.data.data)
        setMeta(r.data.meta)
        if (r.data.stats) setStats(r.data.stats)
        setLastUpdated(new Date())
      })
      .finally(() => setLoading(false))
  }, [severity, eventType, dateRange, page])

  latestFetch.current = { fetchEvents }

  /* ── Effects ───────────────────────────────────────────────── */
  useEffect(() => { fetchEvents() }, [fetchEvents])

  // 30s auto-refresh — interval never resets on filter change
  useEffect(() => {
    const id = setInterval(() => {
      latestFetch.current.fetchEvents()
    }, 30_000)
    return () => clearInterval(id)
  }, [])

  /* ── Derived ────────────────────────────────────────────────── */
  const eventTypes = stats?.event_types ? Object.keys(stats.event_types) : []
  const hasFilters = !!(severity || eventType || dateRange)

  /* ── Render ─────────────────────────────────────────────────── */
  return (
    <Layout>

      {/* ── Page Header ───────────────────────────────────────── */}
      <div className="sec-page-header">
        <div>
          <div className="sec-page-eyebrow">
            <span className="live-badge"><span className="live-dot" /> LIVE</span>
            {lastUpdated && (
              <span className="sec-upd-txt">
                Updated {relTime(lastUpdated.toISOString())}
              </span>
            )}
          </div>
          <h1 className="sec-page-title">Security Events</h1>
          <p className="sec-page-sub">
            {stats
              ? `${(stats.total ?? 0).toLocaleString()} total events · ${stats.critical ?? 0} critical threats active`
              : 'Loading threat intelligence...'
            }
          </p>
        </div>

        <button
          className="sec-refresh-btn"
          onClick={() => fetchEvents()}
        >
          ↻ Refresh
        </button>
      </div>

      {/* ── Stat Cards ──────────────────────────────────────────── */}
      <div className="sec-stat-grid">
        <StatCard
          label="Total Events"    value={stats?.total}
          color="var(--accent)"   icon="📡"
          sublabel={stats ? `${stats.medium ?? 0} medium · ${stats.low ?? 0} low` : null}
          loading={loading}
        />
        <StatCard
          label="Critical Threats" value={stats?.critical}
          color="#ef4444"           icon="🚨"
          sublabel={stats ? pct(stats.critical, stats.total) : null}
          loading={loading}   pulse={!!(stats?.critical > 0)}
        />
        <StatCard
          label="High Severity"  value={stats?.high}
          color="#f97316"         icon="⚠️"
          sublabel={stats ? pct(stats.high, stats.total) : null}
          loading={loading}
        />
        <StatCard
          label="Last 24 Hours"  value={stats?.last_24h}
          color="#22d3ee"         icon="⏱"
          sublabel="recent activity window"
          loading={loading}
        />
      </div>

      {/* ── Filter Command Bar ───────────────────────────────────── */}
      <div className="sec-cmd-bar">

        <span className="sec-cmd-label">Severity</span>
        <div className="sec-sev-pills">
          {SEV_PILLS.map(p => (
            <button
              key={p.value}
              className={`sec-sev-pill${severity === p.value ? ' active' : ''}`}
              style={severity === p.value && p.color ? {
                borderColor: p.color,
                color:       p.color,
                background:  `${p.color}18`,
                boxShadow:   `0 0 10px ${p.color}28`,
              } : {}}
              onClick={() => { setSeverity(p.value); setPage(1) }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sec-cmd-divider" />

        <div className="sec-filter-grp">
          <span className="sec-filter-grp-lbl">Type</span>
          <select
            className="sec-filter-sel"
            value={eventType}
            onChange={e => { setEventType(e.target.value); setPage(1) }}
          >
            <option value="">All Types</option>
            {!stats
              ? <option disabled value="">Loading types...</option>
              : eventTypes.map(t => (
                  <option key={t} value={t}>
                    {t} ({(stats.event_types[t] ?? 0).toLocaleString()})
                  </option>
                ))
            }
          </select>
        </div>

        <div className="sec-filter-grp">
          <span className="sec-filter-grp-lbl">Time</span>
          <select
            className="sec-filter-sel"
            value={dateRange}
            onChange={e => { setDateRange(e.target.value); setPage(1) }}
          >
            {DATE_RANGES.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            className="sec-clear-btn"
            onClick={() => { setSeverity(''); setEventType(''); setDateRange(''); setPage(1) }}
          >
            × Clear filters
          </button>
        )}

        <span className="sec-results-count">
          {meta
            ? `${meta.total.toLocaleString()} result${meta.total !== 1 ? 's' : ''}`
            : ''
          }
        </span>
      </div>

      {/* ── Data Table ──────────────────────────────────────────── */}
      <div className="sec-table-wrap">
        {loading ? (
          <table className="sec-table" style={{ width: '100%' }}>
            <tbody><TableRowsSkel rows={10} cols={['12%','10%','14%','22%','10%','14%','10%','8%']} /></tbody>
          </table>
        ) : events.length === 0 ? (
          <p className="dash-table-empty" style={{ padding: '40px 24px' }}>
            No events match the current filters.
          </p>
        ) : (
          <div className="sec-table-scroll">
            <table className="dash-table sec-table">
              <thead>
                <tr>
                  <th className="sec-col-id" style={{ width: 44 }}>#</th>
                  <th>Event Type</th>
                  <th style={{ width: 115 }}>Severity</th>
                  <th className="sec-col-action">Action</th>
                  <th className="sec-col-source" style={{ width: 158 }}>Source</th>
                  <th className="sec-col-ip" style={{ width: 142 }}>IP Address</th>
                  <th style={{ width: 88 }}>Occurred</th>
                  <th style={{ width: 28 }}></th>
                </tr>
              </thead>
              <tbody>
                {events.map(evt => {
                  const col    = SEV_COLOR[evt.severity] ?? 'transparent'
                  const isOpen = expanded === evt.id
                  return (
                    <Fragment key={evt.id}>

                      {/* ── Main row ────────────────────────── */}
                      <tr
                        onClick={() => setExpanded(p => p === evt.id ? null : evt.id)}
                        className={`sec-event-row sec-sev-row--${evt.severity}${isOpen ? ' sec-row--open' : ''}`}
                      >
                        <td className="sec-col-id dash-table-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          {evt.id}
                        </td>
                        <td>
                          <span className="sec-etype-tag">{evt.event_type}</span>
                        </td>
                        <td><SeverityBadge level={evt.severity} /></td>
                        <td className="sec-col-action sec-action-cell">{evt.action}</td>
                        <td className="sec-col-source" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{evt.source}</td>
                        <td className="sec-col-ip">
                          {evt.ip_address
                            ? <span className="sec-ip-chip">{evt.ip_address}</span>
                            : <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>—</span>
                          }
                        </td>
                        <td>
                          <span className="sec-rel-time" title={absTime(evt.occured_at)}>
                            {relTime(evt.occured_at)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', paddingRight: 12 }}>
                          <span className="sec-chevron">{isOpen ? '▲' : '▼'}</span>
                        </td>
                      </tr>

                      {/* ── Expanded detail row ──────────────── */}
                      {isOpen && (
                        <tr className="sec-detail-row">
                          <td colSpan={8} style={{ padding: 0 }}>
                            <div className="sec-detail-panel" style={{ borderLeftColor: col }}>
                              <div className="sec-detail-cols">

                                {/* Left: action description */}
                                <div className="sec-detail-col">
                                  <div className="sec-detail-blk">
                                    <div className="sec-detail-hed">Action Detail</div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.65 }}>
                                      {evt.action}
                                    </p>
                                  </div>
                                  {evt.description && (
                                    <div className="sec-detail-blk">
                                      <div className="sec-detail-hed">Description</div>
                                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                                        {evt.description}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {/* Right: metadata + meta fields */}
                                <div className="sec-detail-col">
                                  <div className="sec-detail-blk">
                                    <div className="sec-detail-hed">Metadata</div>
                                    <MetaView metadata={evt.metadata} />
                                  </div>

                                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                                    <div className="sec-detail-blk">
                                      <div className="sec-detail-hed">Reported By</div>
                                      <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>
                                        {evt.reported_by ?? 'System / Agent'}
                                      </span>
                                    </div>
                                    <div className="sec-detail-blk">
                                      <div className="sec-detail-hed">Exact Time</div>
                                      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                                        {absTime(evt.occured_at)}
                                      </span>
                                    </div>
                                    <div className="sec-detail-blk">
                                      <div className="sec-detail-hed">Record ID</div>
                                      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: col }}>
                                        #{evt.id}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                              </div>
                            </div>
                          </td>
                        </tr>
                      )}

                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ──────────────────────────────────────── */}
        {meta && meta.last_page > 1 && (
          <div className="dash-pagination">
            <button
              className="dash-btn dash-btn--ghost dash-btn--sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              ← Prev
            </button>
            <span className="dash-pagination-info">
              Page {meta.current_page} of {meta.last_page}
              {' · '}
              {meta.total.toLocaleString()} total
            </span>
            <button
              className="dash-btn dash-btn--ghost dash-btn--sm"
              onClick={() => setPage(p => p + 1)}
              disabled={page === meta.last_page}
            >
              Next →
            </button>
          </div>
        )}
      </div>

    </Layout>
  )
}
