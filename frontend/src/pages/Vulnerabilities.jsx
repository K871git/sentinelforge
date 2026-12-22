import { useState, useEffect, useCallback, Fragment } from 'react'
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

const SEV_COLOR = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#22d3ee' }

function cvssColor(score) {
  if (score >= 9.0) return '#ef4444'
  if (score >= 7.0) return '#f97316'
  if (score >= 4.0) return '#f59e0b'
  return '#22d3ee'
}

function StatCard({ value, label, color, icon, loading }) {
  return (
    <div className="sec-stat-card" style={{ borderTopColor: `${color}80` }}>
      <div className="sec-stat-glow" style={{ background: `radial-gradient(ellipse at top right, ${color}18 0%, transparent 70%)` }} />
      {!loading && (
        <div style={{
          position: 'absolute', right: 8, bottom: -2,
          fontSize: 68, fontWeight: 900, color, opacity: 0.06,
          pointerEvents: 'none', userSelect: 'none', lineHeight: 1,
        }}>
          {(value ?? 0).toLocaleString()}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {label}
        </span>
        <span style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 30, height: 30, borderRadius: 8,
          background: `${color}15`, border: `1px solid ${color}30`, fontSize: 15,
        }}>
          {icon}
        </span>
      </div>
      <div className="sec-stat-num" style={{ color, textShadow: `0 0 20px ${color}40` }}>
        {loading ? <span className="sec-stat-skeleton" /> : (value ?? 0).toLocaleString()}
      </div>
    </div>
  )
}

function CvssBadge({ score }) {
  const color = cvssColor(score ?? 0)
  return (
    <span className="vuln-cvss-badge" style={{
      background: `${color}15`,
      border: `1px solid ${color}40`,
      color,
    }}>
      {score?.toFixed(1) ?? '—'}
    </span>
  )
}

export default function Vulnerabilities() {
  const [vulns, setVulns]               = useState([])
  const [meta, setMeta]                 = useState(null)
  const [page, setPage]                 = useState(1)
  const [loading, setLoading]           = useState(true)
  const [expanded, setExpanded]         = useState(null)
  const [stats, setStats]               = useState(null)
  const [filterSeverity, setFilterSeverity] = useState('')
  const [cvssFilter, setCvssFilter]     = useState('')

  const fetchVulns = useCallback(() => {
    setLoading(true)
    const params = { page }
    if (filterSeverity) params.severity = filterSeverity
    if (cvssFilter)     params.min_cvss = cvssFilter
    api.get('/api/vulnerabilities', { params })
      .then(r => {
        setVulns(r.data.data)
        setMeta(r.data.meta)
        if (r.data.stats) setStats(r.data.stats)
      })
      .finally(() => setLoading(false))
  }, [page, filterSeverity, cvssFilter])

  useEffect(() => { fetchVulns() }, [fetchVulns])

  const toggle = (id) => setExpanded(p => p === id ? null : id)

  const handleSevFilter = (val) => {
    setFilterSeverity(val)
    setPage(1)
    setExpanded(null)
  }

  const toggleCvssFilter = () => {
    setCvssFilter(f => f === '7' ? '' : '7')
    setPage(1)
    setExpanded(null)
  }

  return (
    <Layout>

      {/* ── Page Header ──────────────────────────────────────────── */}
      <div className="sec-page-header">
        <div>
          <h1 className="sec-page-title">Vulnerabilities</h1>
          <p className="sec-page-sub">
            {stats
              ? `${stats.total} CVEs tracked · ${stats.critical} critical · ${stats.high} high severity`
              : 'Loading...'}
          </p>
        </div>
      </div>

      {/* ── Stat Cards ───────────────────────────────────────────── */}
      <div className="sec-stat-grid">
        <StatCard value={stats?.total}    label="Total CVEs" color="#22d3ee" icon="🛡️" loading={loading} />
        <StatCard value={stats?.critical} label="Critical"   color="#ef4444" icon="🔴" loading={loading} />
        <StatCard value={stats?.high}     label="High"       color="#f97316" icon="⚠️" loading={loading} />
        <StatCard value={stats?.medium}   label="Medium"     color="#f59e0b" icon="⚡" loading={loading} />
      </div>

      {/* ── Filter Bar ───────────────────────────────────────────── */}
      <div className="sec-cmd-bar">
        <span className="sec-cmd-label">Severity</span>
        <div className="sec-sev-pills">
          {SEV_PILLS.map(p => (
            <button
              key={p.value}
              className={`sec-sev-pill${filterSeverity === p.value ? ' active' : ''}`}
              style={filterSeverity === p.value && p.color ? {
                borderColor: p.color, color: p.color,
                background: `${p.color}15`, boxShadow: `0 0 10px ${p.color}25`,
              } : {}}
              onClick={() => handleSevFilter(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="sec-cmd-divider" />
        <span className="sec-cmd-label">CVSS</span>
        <button
          className={`sec-sev-pill${cvssFilter === '7' ? ' active' : ''}`}
          style={cvssFilter === '7' ? { borderColor: '#ef4444', color: '#ef4444', background: 'rgba(239,68,68,0.15)', boxShadow: '0 0 10px rgba(239,68,68,0.25)' } : {}}
          onClick={toggleCvssFilter}
          title="Show only high-risk vulnerabilities (CVSS ≥ 7.0)"
        >
          ≥ 7.0 High Risk
        </button>
        {meta && (
          <span className="sec-results-count">{meta.total} CVE{meta.total !== 1 ? 's' : ''}</span>
        )}
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="vuln-table-wrap">
        <div className="vuln-table-scroll">
          <table className="vuln-table dash-table">
            <thead>
              <tr>
                <th style={{ width: 68 }}>CVSS</th>
                <th style={{ width: 115 }}>Severity</th>
                <th style={{ width: 148 }}>CVE ID</th>
                <th>Title</th>
                <th className="vuln-col-product" style={{ width: 220 }}>Affected System</th>
                <th className="vuln-col-published" style={{ width: 100 }}>Published</th>
                <th style={{ width: 28 }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkel rows={8} cols={['8%','12%','16%','30%','22%','12%']} />
              ) : vulns.length === 0 ? (
                <tr><td colSpan={7} className="dash-table-empty">No vulnerabilities found.</td></tr>
              ) : vulns.map(vuln => {
                const isOpen = expanded === vuln.id
                const sevCol = SEV_COLOR[vuln.severity] ?? 'var(--border)'
                return (
                  <Fragment key={vuln.id}>
                    <tr
                      className={`vuln-row vuln-sev-row--${vuln.severity}${isOpen ? ' vuln-row--open' : ''}`}
                      onClick={() => toggle(vuln.id)}
                    >
                      <td style={{ paddingLeft: 16 }}>
                        <CvssBadge score={vuln.cvss_score} />
                      </td>
                      <td><SeverityBadge level={vuln.severity} /></td>
                      <td>
                        <span className="vuln-cve-chip">{vuln.cve_id}</span>
                      </td>
                      <td className="vuln-title-cell">{vuln.title}</td>
                      <td className="vuln-col-product" style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {vuln.affected_product}
                        {vuln.affected_version ? ` ${vuln.affected_version}` : ''}
                      </td>
                      <td className="vuln-col-published">
                        <span className="sec-rel-time">{vuln.published_at ?? '—'}</span>
                      </td>
                      <td>
                        <span className="vuln-chevron" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="vuln-detail-row">
                        <td colSpan={7}>
                          <div className="vuln-detail-panel" style={{ borderLeftColor: sevCol }}>
                            <div className="vuln-detail-cols">

                              {/* Left: description + affected */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {vuln.description && (
                                  <div>
                                    <div className="vuln-detail-hed">Description</div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                                      {vuln.description}
                                    </p>
                                  </div>
                                )}
                                <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                                  <div>
                                    <div className="vuln-detail-hed">Affected Product</div>
                                    <span style={{ fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                                      {vuln.affected_product}{vuln.affected_version ? ` ${vuln.affected_version}` : ''}
                                    </span>
                                  </div>
                                  {vuln.published_at && (
                                    <div>
                                      <div className="vuln-detail-hed">Published</div>
                                      <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>{vuln.published_at}</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right: remediation + references */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {vuln.remediation && (
                                  <div className="vuln-rem-box">
                                    <div className="vuln-detail-hed" style={{ color: '#34d399', marginBottom: 8 }}>
                                      Remediation
                                    </div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.65 }}>
                                      {vuln.remediation}
                                    </p>
                                  </div>
                                )}
                                {vuln.references?.length > 0 && (
                                  <div>
                                    <div className="vuln-detail-hed">References</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                      {(Array.isArray(vuln.references) ? vuln.references : [vuln.references]).map((ref, i) => (
                                        <span key={i} style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
                                          {ref}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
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

        {/* ── Pagination ─────────────────────────────────────────── */}
        {meta && meta.last_page > 1 && (
          <div className="vuln-pagination">
            <button
              className="dash-btn dash-btn--ghost dash-btn--sm"
              disabled={page <= 1}
              onClick={() => { setPage(p => p - 1); setExpanded(null) }}
            >
              ← Prev
            </button>
            {Array.from({ length: Math.min(meta.last_page, 7) }, (_, i) => {
              const p = meta.last_page <= 7 ? i + 1
                : i === 0 ? 1
                : i === 6 ? meta.last_page
                : Math.max(2, Math.min(meta.last_page - 1, page - 2 + i))
              return (
                <button
                  key={p}
                  className={`dash-btn dash-btn--ghost dash-btn--sm${page === p ? ' vuln-page-active' : ''}`}
                  onClick={() => { setPage(p); setExpanded(null) }}
                >
                  {p}
                </button>
              )
            })}
            <button
              className="dash-btn dash-btn--ghost dash-btn--sm"
              disabled={page >= meta.last_page}
              onClick={() => { setPage(p => p + 1); setExpanded(null) }}
            >
              Next →
            </button>
          </div>
        )}
      </div>

    </Layout>
  )
}
