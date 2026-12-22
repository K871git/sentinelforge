import { useState, useEffect, useCallback, Fragment } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import { TableRowsSkel } from '../components/PageLoader'

const ACTION_PILLS = [
  { label: 'All',     value: '' },
  { label: 'Created', value: 'created', color: '#22c55e' },
  { label: 'Updated', value: 'updated', color: '#f59e0b' },
  { label: 'Deleted', value: 'deleted', color: '#ef4444' },
]
const MODEL_PILLS = [
  { label: 'All',            value: '' },
  { label: 'Incident',       value: 'Incident' },
  { label: 'Security Event', value: 'SecurityEvent' },
  { label: 'Investigation',  value: 'Investigation' },
]
const DATE_RANGE_PILLS = [
  { label: 'All Time',  value: '' },
  { label: 'Last 24h',  value: '24h' },
  { label: 'Last 7d',   value: '7d' },
  { label: 'Last 30d',  value: '30d' },
]
const ACTION_META = {
  created: { color: '#22c55e', label: 'Created' },
  updated: { color: '#f59e0b', label: 'Updated' },
  deleted: { color: '#ef4444', label: 'Deleted' },
}
const MODEL_COLOR = {
  Incident:              '#f97316',
  SecurityEvent:         '#ef4444',
  Investigation:         '#a78bfa',
  IncidentInvestigation: '#a78bfa',
}

function translateModel(m) {
  if (!m) return '—'
  const MAP = {
    SecurityEvent:         'Security Event',
    IncidentInvestigation: 'Investigation',
    Vulnerability:         'Vulnerability',
    Incident:              'Incident',
    AuditLog:              'Audit Log',
    SecurityChecklist:     'Checklist',
  }
  return MAP[m] ?? m.replace(/([A-Z])/g, ' $1').trim()
}

function fromDateParam(range) {
  if (!range) return null
  const d = new Date()
  if (range === '24h')  { d.setHours(d.getHours() - 24); return d.toISOString() }
  if (range === '7d')   { d.setDate(d.getDate() - 7);    return d.toISOString() }
  if (range === '30d')  { d.setDate(d.getDate() - 30);   return d.toISOString() }
  return null
}

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function relTime(d) {
  if (!d) return ''
  const s = (Date.now() - new Date(d)) / 1000
  if (s < 60)     return 'just now'
  if (s < 3600)   return `${Math.floor(s / 60)}m ago`
  if (s < 86400)  return `${Math.floor(s / 3600)}h ago`
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`
  return ''
}
function valStr(v) {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'string') return `"${v.slice(0, 44)}${v.length > 44 ? '…' : ''}"`
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 50)
  return String(v)
}
function parseDiff(oldVal, newVal) {
  const o = oldVal || {}, n = newVal || {}
  const oEmpty = !oldVal || Object.keys(o).length === 0
  const nEmpty = !newVal || Object.keys(n).length === 0
  if (oEmpty && nEmpty) return []
  if (oEmpty) return Object.entries(n).slice(0, 6).map(([k, v]) => ({ key: k, old: null, new: v }))
  if (nEmpty) return Object.entries(o).slice(0, 6).map(([k, v]) => ({ key: k, old: v, new: null }))
  const keys = new Set([...Object.keys(o), ...Object.keys(n)])
  return [...keys]
    .filter(k => JSON.stringify(o[k]) !== JSON.stringify(n[k]))
    .map(k => ({ key: k, old: o[k], new: n[k] }))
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

export default function AuditLogs() {
  const [logs, setLogs]                 = useState([])
  const [meta, setMeta]                 = useState(null)
  const [page, setPage]                 = useState(1)
  const [loading, setLoading]           = useState(true)
  const [stats, setStats]               = useState(null)
  const [filterAction, setFilterAction] = useState('')
  const [filterModel,  setFilterModel]  = useState('')
  const [dateRange,    setDateRange]    = useState('')
  const [expanded, setExpanded]         = useState(null)

  const fetchLogs = useCallback(() => {
    setLoading(true)
    const params = { page }
    if (filterAction) params.action = filterAction
    if (filterModel)  params.model  = filterModel
    const from = fromDateParam(dateRange)
    if (from) params.from = from
    api.get('/api/audit-logs', { params })
      .then(r => {
        setLogs(r.data.data)
        setMeta(r.data.meta)
        if (r.data.stats) setStats(r.data.stats)
      })
      .finally(() => setLoading(false))
  }, [page, filterAction, filterModel, dateRange])

  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { setPage(1); setExpanded(null) }, [filterAction, filterModel, dateRange])

  const hasFilters  = filterAction || filterModel || dateRange
  const clearFilters = () => { setFilterAction(''); setFilterModel(''); setDateRange('') }

  return (
    <Layout>

      {/* ── Page Header ──────────────────────────────────────────── */}
      <div className="sec-page-header">
        <div>
          <h1 className="sec-page-title">Audit Trail</h1>
          <p className="sec-page-sub">
            {meta
              ? `${meta.total.toLocaleString()} entries · complete history of system actions and data changes`
              : 'Loading...'}
          </p>
        </div>
      </div>

      {/* ── Stat Cards ───────────────────────────────────────────── */}
      <div className="sec-stat-grid">
        <StatCard value={stats?.total}   label="Total Entries" color="#22d3ee" icon="📋" loading={loading} />
        <StatCard value={stats?.created} label="Created"       color="#22c55e" icon="✚"  loading={loading} />
        <StatCard value={stats?.updated} label="Updated"       color="#f59e0b" icon="✎"  loading={loading} />
        <StatCard value={stats?.deleted} label="Deleted"       color="#ef4444" icon="✕"  loading={loading} />
      </div>

      {/* ── Filter Bar ───────────────────────────────────────────── */}
      <div className="sec-cmd-bar">
        <span className="sec-cmd-label">Action</span>
        <div className="sec-sev-pills">
          {ACTION_PILLS.map(p => (
            <button key={p.value}
              className={`sec-sev-pill${filterAction === p.value ? ' active' : ''}`}
              style={filterAction === p.value && p.color ? { borderColor: p.color, color: p.color, background: `${p.color}15`, boxShadow: `0 0 10px ${p.color}25` } : {}}
              onClick={() => setFilterAction(p.value)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="sec-cmd-divider" />

        <span className="sec-cmd-label">Model</span>
        <div className="sec-sev-pills">
          {MODEL_PILLS.map(p => (
            <button key={p.value}
              className={`sec-sev-pill${filterModel === p.value ? ' active' : ''}`}
              style={filterModel === p.value && p.value ? { borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--accent-light)', boxShadow: '0 0 10px var(--accent-glow)' } : {}}
              onClick={() => setFilterModel(p.value)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="sec-cmd-divider" />

        <span className="sec-cmd-label">Time</span>
        <div className="sec-sev-pills">
          {DATE_RANGE_PILLS.map(p => (
            <button key={p.value}
              className={`sec-sev-pill${dateRange === p.value ? ' active' : ''}`}
              onClick={() => setDateRange(p.value)}>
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
        {meta && <span className="sec-results-count">{meta.total.toLocaleString()} entries</span>}
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="aud-table-wrap">
        <div className="aud-table-scroll">
          <table className="aud-table dash-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>When</th>
                <th style={{ width: 148 }}>User</th>
                <th style={{ width: 100 }}>Action</th>
                <th style={{ width: 180 }}>Record</th>
                <th>Changes</th>
                <th className="aud-col-ip" style={{ width: 115 }}>IP</th>
                <th style={{ width: 28 }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkel rows={8} cols={['14%','16%','10%','12%','30%','12%','6%']} />
              ) : logs.length === 0 ? (
                <tr><td colSpan={7} className="dash-table-empty">No entries found.</td></tr>
              ) : logs.map(log => {
                const isOpen  = expanded === log.id
                const diff    = parseDiff(log.old_values, log.new_values)
                const preview = diff.slice(0, 2)
                const am      = ACTION_META[log.action] ?? { color: 'var(--accent)', label: log.action }
                const mc      = MODEL_COLOR[log.model]  ?? 'var(--text-secondary)'
                const rel     = relTime(log.created_at)

                return (
                  <Fragment key={log.id}>
                    <tr
                      className={`aud-row aud-row--${log.action}${isOpen ? ' aud-row--open' : ''}`}
                      onClick={() => setExpanded(p => p === log.id ? null : log.id)}
                    >
                      {/* When */}
                      <td>
                        <div style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {fmt(log.created_at)}
                        </div>
                        {rel && <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>{rel}</div>}
                      </td>

                      {/* User */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="aud-avatar">{(log.user ?? 'S')[0].toUpperCase()}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>
                            {log.user ?? 'System'}
                          </span>
                        </div>
                      </td>

                      {/* Action badge */}
                      <td>
                        <span className="aud-action-badge" style={{ color: am.color, background: `${am.color}15`, borderColor: `${am.color}35` }}>
                          {am.label}
                        </span>
                      </td>

                      {/* Record = Model + ID */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className="aud-model-chip" style={{ color: mc, background: `${mc}12`, borderColor: `${mc}30` }}>
                            {translateModel(log.model)}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                            #{log.model_id}
                          </span>
                        </div>
                      </td>

                      {/* Changes preview */}
                      <td>
                        {diff.length === 0 ? (
                          <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>—</span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {preview.map((d, i) => (
                              <div key={i} className="aud-diff-line">
                                <span className="aud-diff-key">{d.key}</span>
                                {d.old !== null && d.old !== undefined && (
                                  <span className="aud-diff-old">{valStr(d.old)}</span>
                                )}
                                {d.old !== null && d.old !== undefined && d.new !== null && d.new !== undefined && (
                                  <span className="aud-diff-arr">→</span>
                                )}
                                {d.new !== null && d.new !== undefined && (
                                  <span className="aud-diff-new">{valStr(d.new)}</span>
                                )}
                              </div>
                            ))}
                            {diff.length > 2 && (
                              <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                                +{diff.length - 2} more field{diff.length - 2 !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* IP */}
                      <td className="aud-col-ip">
                        {log.ip_address
                          ? <span className="sec-ip-chip">{log.ip_address}</span>
                          : <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>—</span>}
                      </td>

                      {/* Chevron */}
                      <td>
                        <span className="aud-chevron" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
                      </td>
                    </tr>

                    {/* Expanded full diff */}
                    {isOpen && (
                      <tr className="aud-detail-row">
                        <td colSpan={7}>
                          <div className="aud-detail-panel" style={{ borderLeftColor: am.color }}>
                            {diff.length === 0 ? (
                              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No field changes recorded for this entry.</span>
                            ) : (
                              <>
                                <div className="aud-detail-title">
                                  Full Change Set
                                  <span className="aud-detail-count">{diff.length} field{diff.length !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="aud-diff-grid">
                                  {diff.map((d, i) => (
                                    <div key={i} className="aud-diff-row-full">
                                      <span className="aud-diff-key-full">{d.key}</span>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                                        {d.old !== null && d.old !== undefined
                                          ? <span className="aud-diff-val aud-diff-val--old">{valStr(d.old)}</span>
                                          : <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontStyle: 'italic' }}>empty</span>}
                                        {d.old !== null && d.old !== undefined && d.new !== null && d.new !== undefined && (
                                          <span className="aud-diff-arr" style={{ fontSize: 13 }}>→</span>
                                        )}
                                        {d.new !== null && d.new !== undefined
                                          ? <span className="aud-diff-val aud-diff-val--new">{valStr(d.new)}</span>
                                          : <span style={{ fontSize: 11, color: '#ef4444', fontStyle: 'italic' }}>removed</span>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </>
                            )}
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

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="vuln-pagination">
            <button className="dash-btn dash-btn--ghost dash-btn--sm" disabled={page <= 1}
              onClick={() => { setPage(p => p - 1); setExpanded(null) }}>
              ← Prev
            </button>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '0 8px' }}>
              Page {meta.current_page} of {meta.last_page} · {meta.total.toLocaleString()} entries
            </span>
            <button className="dash-btn dash-btn--ghost dash-btn--sm" disabled={page >= meta.last_page}
              onClick={() => { setPage(p => p + 1); setExpanded(null) }}>
              Next →
            </button>
          </div>
        )}
      </div>

    </Layout>
  )
}
