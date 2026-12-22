import { useState, useEffect, useMemo, useCallback } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const SEV_PILLS = [
  { label: 'All',      value: '' },
  { label: 'Critical', value: 'critical', color: '#ef4444' },
  { label: 'High',     value: 'high',     color: '#f97316' },
  { label: 'Medium',   value: 'medium',   color: '#f59e0b' },
  { label: 'Low',      value: 'low',      color: '#22d3ee' },
]

const SEV_COLOR = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#22d3ee' }

const CATEGORY_ICONS = {
  'Endpoint Security': '💻',
  'Network Security':  '🌐',
  'Identity & Access': '🔑',
  'Data Protection':   '🗄️',
  'Incident Response': '🚨',
  'Patch Management':  '🔧',
  'Monitoring':        '📡',
  'Email Security':    '📧',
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

export default function Checklist() {
  const [items, setItems]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [expanded, setExpanded]   = useState(null)
  const [filterSev, setFilterSev] = useState('')
  const [toggling, setToggling]   = useState(null)

  const load = useCallback(() => {
    api.get('/api/checklists')
      .then(r => setItems(r.data.data))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleToggle = useCallback(async (item, e) => {
    e.stopPropagation()
    if (toggling === item.id) return
    setToggling(item.id)
    try {
      const res = await api.patch(`/api/checklists/${item.id}/toggle`)
      setItems(prev => prev.map(i => i.id === item.id ? res.data.data : i))
    } finally {
      setToggling(null)
    }
  }, [toggling])

  const filtered = useMemo(() => {
    if (!filterSev) return items
    return items.filter(i => i.severity === filterSev)
  }, [items, filterSev])

  const grouped = useMemo(() => {
    return filtered.reduce((acc, item) => {
      const cat = item.category ?? 'General'
      if (!acc[cat]) acc[cat] = []
      acc[cat].push(item)
      return acc
    }, {})
  }, [filtered])

  const stats = useMemo(() => ({
    total:      items.length,
    completed:  items.filter(i => i.completed).length,
    critical:   items.filter(i => i.severity === 'critical').length,
    categories: [...new Set(items.map(i => i.category ?? 'General'))].length,
  }), [items])

  const overallPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
  const progColor  = overallPct === 100 ? '#22c55e' : overallPct > 50 ? '#f59e0b' : 'var(--accent)'

  return (
    <Layout>

      {/* ── Page Header ───────────────────────────────────────────── */}
      <div className="sec-page-header">
        <div>
          <h1 className="sec-page-title">Security Checklist</h1>
          <p className="sec-page-sub">
            {loading
              ? 'Loading controls...'
              : `${stats.total} controls across ${stats.categories} categories — ${stats.completed} completed`}
          </p>
        </div>
        {/* Overall progress pill */}
        {!loading && stats.total > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)' }}>
                Overall Completion
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 120, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${overallPct}%`, height: '100%', background: progColor, borderRadius: 3, transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)' }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 800, color: progColor, minWidth: 36 }}>{overallPct}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Stat Cards ────────────────────────────────────────────── */}
      <div className="sec-stat-grid">
        <StatCard value={stats.total}      label="Total Controls" color="#22d3ee" icon="☰"  loading={loading} />
        <StatCard value={stats.completed}  label="Completed"      color="#22c55e" icon="✓"  loading={loading} />
        <StatCard value={stats.critical}   label="Critical"       color="#ef4444" icon="🔴" loading={loading} />
        <StatCard value={stats.categories} label="Categories"     color="#a78bfa" icon="🗂️" loading={loading} />
      </div>

      {/* ── Filter Bar ────────────────────────────────────────────── */}
      <div className="sec-cmd-bar">
        <span className="sec-cmd-label">Severity</span>
        <div className="sec-sev-pills">
          {SEV_PILLS.map(p => (
            <button
              key={p.value}
              className={`sec-sev-pill${filterSev === p.value ? ' active' : ''}`}
              style={filterSev === p.value && p.color ? { borderColor: p.color, color: p.color, background: `${p.color}15`, boxShadow: `0 0 10px ${p.color}25` } : {}}
              onClick={() => { setFilterSev(p.value); setExpanded(null) }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span className="sec-results-count">
          {filtered.length} control{filtered.length !== 1 ? 's' : ''}
          {filtered.filter(i => i.completed).length > 0 && (
            <span style={{ marginLeft: 6, color: '#22c55e', fontWeight: 700 }}>
              · {filtered.filter(i => i.completed).length} done
            </span>
          )}
        </span>
      </div>

      {/* ── Grouped Checklist ─────────────────────────────────────── */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i}>
              <span className="sf-skel" style={{ height: 44, borderRadius: 8, display: 'block', marginBottom: 2 }} />
              {Array.from({ length: 3 }, (_, j) => (
                <span key={j} className="sf-skel" style={{ height: 54, borderRadius: 6, display: 'block', marginBottom: 2 }} />
              ))}
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="chk-empty">No controls match the selected filter.</div>
      ) : (
        Object.entries(grouped).map(([category, catItems]) => {
          const catDone     = catItems.filter(i => i.completed).length
          const catTotal    = catItems.length
          const catPct      = catTotal > 0 ? Math.round((catDone / catTotal) * 100) : 0
          const catCritical = catItems.filter(i => i.severity === 'critical').length
          const catHigh     = catItems.filter(i => i.severity === 'high').length
          const worstColor  = catCritical > 0 ? '#ef4444' : catHigh > 0 ? '#f97316' : '#22d3ee'
          const catProgColor = catPct === 100 ? '#22c55e' : catPct > 50 ? '#f59e0b' : 'var(--accent)'

          return (
            <div key={category} className="chk-category">

              {/* ── Category Header ─────────────────────────────── */}
              <div className="chk-cat-header">
                <div className="chk-cat-left">
                  <span className="chk-cat-icon" style={{ background: `${worstColor}12`, border: `1px solid ${worstColor}25` }}>
                    {CATEGORY_ICONS[category] ?? '🔒'}
                  </span>
                  <span className="chk-cat-title">{category}</span>
                  <span className="chk-cat-count">{catItems.length}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="chk-cat-badges">
                    {catCritical > 0 && (
                      <span className="chk-cat-sev-pill" style={{ color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)' }}>
                        {catCritical} critical
                      </span>
                    )}
                    {catHigh > 0 && (
                      <span className="chk-cat-sev-pill" style={{ color: '#f97316', borderColor: 'rgba(249,115,22,0.3)', background: 'rgba(249,115,22,0.08)' }}>
                        {catHigh} high
                      </span>
                    )}
                  </div>
                  {/* Category progress */}
                  <div className="chk-cat-prog">
                    <div className="chk-cat-prog-track">
                      <div className="chk-cat-prog-fill" style={{ width: `${catPct}%`, background: catProgColor }} />
                    </div>
                    <span className="chk-cat-prog-pct" style={{ color: catProgColor }}>{catPct}%</span>
                  </div>
                </div>
              </div>

              {/* ── Items Panel ──────────────────────────────────── */}
              <div className="chk-panel">
                {catItems.map((item, i) => {
                  const isOpen = expanded === item.id
                  const isDone = item.completed
                  const sevCol = SEV_COLOR[item.severity] ?? 'var(--border)'
                  return (
                    <div
                      key={item.id}
                      className={`chk-item chk-item--${item.severity}${isOpen ? ' chk-item--open' : ''}${isDone ? ' chk-item--done' : ''}${i < catItems.length - 1 ? ' chk-item--bordered' : ''}`}
                    >
                      <div
                        className="chk-item-body"
                        onClick={() => setExpanded(p => p === item.id ? null : item.id)}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}
                      >
                        {/* Completion toggle */}
                        <button
                          className={`chk-check-btn${isDone ? ' chk-check-btn--done' : ''}`}
                          onClick={e => handleToggle(item, e)}
                          disabled={toggling === item.id}
                          title={isDone ? 'Mark as incomplete' : 'Mark as complete'}
                          style={{ marginTop: 1, opacity: toggling === item.id ? 0.5 : 1 }}
                        >
                          {isDone ? '✓' : ''}
                        </button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <SeverityBadge level={item.severity} />
                            <span className="chk-item-title">{item.title}</span>
                          </div>
                          {item.description && (
                            <span className="chk-item-desc">{item.description}</span>
                          )}
                          {isDone && item.completed_by && (
                            <span style={{ fontSize: 10, color: '#22c55e', fontWeight: 600, marginTop: 3, display: 'block' }}>
                              ✓ Completed by {item.completed_by}
                            </span>
                          )}
                        </div>
                        <span className="chk-chevron" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', marginTop: 2, flexShrink: 0 }}>▼</span>
                      </div>

                      {/* Expanded guidance */}
                      {isOpen && (
                        <div className="chk-detail-panel" style={{ borderLeftColor: sevCol }}>
                          <div className="chk-detail-cols">
                            {item.description && (
                              <div>
                                <div className="chk-detail-hed">Description</div>
                                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                                  {item.description}
                                </p>
                              </div>
                            )}
                            {item.guidance && (
                              <div className="chk-guidance-box">
                                <div className="chk-detail-hed" style={{ color: '#a78bfa', marginBottom: 8 }}>How to Apply</div>
                                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.65 }}>
                                  {item.guidance}
                                </p>
                              </div>
                            )}
                          </div>
                          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span className="chk-key-chip">{item.checklist_key}</span>
                            <button
                              className={`chk-check-btn${isDone ? ' chk-check-btn--done' : ''}`}
                              onClick={e => handleToggle(item, e)}
                              disabled={toggling === item.id}
                              style={{ width: 'auto', borderRadius: 6, padding: '4px 12px', fontSize: 11, fontWeight: 700, gap: 5, display: 'flex', alignItems: 'center' }}
                            >
                              {isDone ? '✓ Completed' : 'Mark Complete'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

            </div>
          )
        })
      )}

    </Layout>
  )
}
