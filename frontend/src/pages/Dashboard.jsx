import { useEffect, useState, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
  BarChart, Bar,
} from 'recharts'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'
import { useTheme } from '../hooks/useTheme'
import ThreatDrawer from '../components/ThreatDrawer'
import { StatCardsSkel } from '../components/PageLoader'

/* ── Design constants ───────────────────────────────────────────── */
const STAT_CARDS = [
  { key: 'total_events',    label: 'Total Events',    color: 'blue',   icon: '📡' },
  { key: 'critical_events', label: 'Critical Events', color: 'red',    icon: '🚨' },
  { key: 'open_incidents',  label: 'Open Incidents',  color: 'orange', icon: '⚡' },
  { key: 'ai_analyses',     label: 'AI Analyses',     color: 'green',  icon: '🤖' },
]

const SEV = {
  critical: { color: '#ef4444', label: 'Critical' },
  high:     { color: '#f97316', label: 'High'     },
  medium:   { color: '#f59e0b', label: 'Medium'   },
  low:      { color: '#34d399', label: 'Low'      },
}

const STATUS_COLORS = {
  open:          '#ef4444',
  investigating: '#f97316',
  resolved:      '#34d399',
  closed:        '#64748b',
}

/* ── Helpers ────────────────────────────────────────────────────── */
function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

/* ── Risk Gauge — pure SVG speedometer, 200×110 ─────────────── */
function RiskGauge({ score, level }) {
  const COLORS = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', minimal: '#22d3ee' }
  const color  = COLORS[level] || '#22d3ee'

  const W = 200, H = 110
  const CX = 100, CY = 102   // arc center — sits at bottom of SVG
  const R  = 74               // arc center-line radius
  const SW = 18               // arc ring stroke width  (R±SW/2 = 83…65)
  const RO = R + SW / 2       // outer edge = 83

  // Semicircle: left → top → right, sweep=1 (clockwise in SVG = via top) ✓
  const arc   = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`
  const circ  = Math.PI * R                                    // arc length
  const offset = circ * (1 - Math.min(100, Math.max(0, score)) / 100)

  // 37 tick marks along outer edge
  const ticks = Array.from({ length: 37 }, (_, i) => {
    const a     = Math.PI * (1 - i / 36)   // π (left) → 0 (right)
    const major = i % 9 === 0
    const r1    = RO + 4
    const r2    = r1 + (major ? 7 : 3)
    const f     = n => +n.toFixed(2)
    return {
      x1: f(CX + r1 * Math.cos(a)), y1: f(CY - r1 * Math.sin(a)),
      x2: f(CX + r2 * Math.cos(a)), y2: f(CY - r2 * Math.sin(a)),
      major,
    }
  })

  // Needle direction
  const ang = Math.PI * (1 - score / 100)
  const f   = n => +n.toFixed(2)
  const nx  = f(CX + (RO + 8) * Math.cos(ang))
  const ny  = f(CY - (RO + 8) * Math.sin(ang))

  // Unique filter id per level (avoid cross-gauge conflicts)
  const gid = `rg-${level}`

  return (
    <div className="risk-gauge-wrap">
      <svg width={W} height={H} style={{ overflow: 'visible' }}>
        <defs>
          <filter id={gid} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          {/* Soft glow for needle only */}
          <filter id={`${gid}-n`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Background track */}
        <path d={arc} fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={SW} strokeLinecap="butt" />

        {/* Tick marks */}
        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
            stroke={t.major ? `${color}bb` : 'rgba(255,255,255,0.14)'}
            strokeWidth={t.major ? 1.5 : 0.8} strokeLinecap="round" />
        ))}

        {/* Filled arc — glow version underneath */}
        {score > 0 && (
          <path d={arc} fill="none" stroke={color}
            strokeWidth={SW + 6} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={offset}
            opacity={0.18} />
        )}

        {/* Filled arc — sharp on top */}
        {score > 0 && (
          <path d={arc} fill="none" stroke={color}
            strokeWidth={SW} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={offset}
            opacity={0.92} />
        )}

        {/* Inner echo arc */}
        {score > 0 && (() => {
          const ri = R - SW / 2 - 3   // just inside inner edge
          const arcI = `M ${CX - ri} ${CY} A ${ri} ${ri} 0 0 1 ${CX + ri} ${CY}`
          return (
            <path d={arcI} fill="none" stroke={color}
              strokeWidth={3} strokeLinecap="round" opacity={0.25}
              strokeDasharray={Math.PI * ri}
              strokeDashoffset={Math.PI * ri * (1 - score / 100)} />
          )
        })()}

        {/* Needle */}
        <line x1={CX} y1={CY} x2={nx} y2={ny}
          stroke={color} strokeWidth={2} strokeLinecap="round"
          filter={`url(#${gid}-n)`} />

        {/* Hub */}
        <circle cx={CX} cy={CY} r={7} fill={color} opacity={0.9} filter={`url(#${gid}-n)`} />
        <circle cx={CX} cy={CY} r={3.5} fill="#06111e" />
      </svg>

      <div className="risk-gauge-center">
        <span className="risk-gauge-score" style={{ color, textShadow: `0 0 16px ${color}66` }}>
          {score}
        </span>
        <span className="risk-gauge-lvl" style={{ color: `${color}cc` }}>
          {(level ?? 'minimal').toUpperCase()}
        </span>
      </div>
    </div>
  )
}

/* ── Custom Tooltip ─────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-label">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: p.color || p.fill }} />
          <span className="chart-tooltip-name">{p.name}</span>
          <span className="chart-tooltip-val">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

/* ── Racing Pie — full-circle thin-ring segment chart ─────────── */
const RP_SIZE  = 180
const RP_CX    = RP_SIZE / 2   // 90
const RP_CY    = RP_SIZE / 2   // 90
const RP_OUTER = 78
const RP_INNER = 58             // 20px ring width

function RacingPie({ data, total, centerLabel }) {
  if (!data.length) return null
  return (
    <div className="racing-pie-wrap">
      <PieChart width={RP_SIZE} height={RP_SIZE}>
        {/* Dim ghost track */}
        <Pie data={[{ v: 1 }]} cx={RP_CX} cy={RP_CY}
          startAngle={90} endAngle={-270}
          innerRadius={RP_INNER - 2} outerRadius={RP_OUTER + 2}
          dataKey="v" strokeWidth={0}
          isAnimationActive={false}
        >
          <Cell fill="rgba(255,255,255,0.04)" />
        </Pie>
        {/* Coloured segments */}
        <Pie data={data} cx={RP_CX} cy={RP_CY}
          startAngle={90} endAngle={-270}
          innerRadius={RP_INNER} outerRadius={RP_OUTER}
          paddingAngle={data.length > 1 ? 5 : 0}
          cornerRadius={9}
          dataKey="value" strokeWidth={0}
          animationBegin={0} animationDuration={900}
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
      </PieChart>
      <div className="racing-pie-center">
        <span className="racing-pie-total">{total}</span>
        <span className="racing-pie-label">{centerLabel}</span>
      </div>
    </div>
  )
}

/* ── Main Dashboard ─────────────────────────────────────────────── */
export default function Dashboard() {
  const { theme }   = useTheme()
  const isDark      = theme === 'dark'
  const axisColor   = isDark ? '#4d6680'              : '#6b7280'
  const gridColor   = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'

  const [stats,      setStats]      = useState(null)
  const [events,     setEvents]     = useState([])
  const [incidents,  setIncidents]  = useState([])
  const [analyses,   setAnalyses]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [drawer, setDrawer] = useState({ item: null, type: null })

  const navigate = useNavigate()

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [sRes, eRes, iRes, aRes] = await Promise.all([
        api.get('/api/dashboard/stats'),
        api.get('/api/security-events?per_page=100'),
        api.get('/api/incidents?per_page=50'),
        api.get('/api/ai-analyses?per_page=50'),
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
    const t = setInterval(() => fetchAll(true), 30000)
    return () => clearInterval(t)
  }, [fetchAll])

  /* ── Computed chart data ──────────────────────────────────────── */

  // 14-day stacked area: events grouped by date + severity
  const trendData = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (13 - i))
      return {
        date:    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        dateKey: d.toISOString().slice(0, 10),
        critical: 0, high: 0, medium: 0, low: 0,
      }
    })
    events.forEach(ev => {
      if (!ev.occured_at) return
      const dateKey = ev.occured_at.slice(0, 10)
      const day     = days.find(d => d.dateKey === dateKey)
      if (!day) return
      const sev = (ev.severity || 'low').toLowerCase()
      if (sev in SEV) day[sev]++
    })
    return days
  }, [events])

  // Severity distribution for donut
  const sevCounts = useMemo(() => {
    const c = { critical: 0, high: 0, medium: 0, low: 0 }
    events.forEach(ev => {
      const s = (ev.severity || 'low').toLowerCase()
      if (s in c) c[s]++
    })
    if (stats?.critical_events) c.critical = stats.critical_events
    return c
  }, [events, stats])

  const sevData = useMemo(() =>
    Object.entries(SEV)
      .map(([key, { color, label }]) => ({ name: label, value: sevCounts[key], color }))
      .filter(d => d.value > 0),
    [sevCounts]
  )

  const sevTotal = sevData.reduce((s, d) => s + d.value, 0)

  // Incident status distribution for donut
  const statusData = useMemo(() => {
    const c = {}
    incidents.forEach(inc => {
      const s = (inc.status || 'unknown').toLowerCase()
      c[s] = (c[s] || 0) + 1
    })
    return Object.entries(c).map(([name, value]) => ({
      name:  name.charAt(0).toUpperCase() + name.slice(1),
      value,
      color: STATUS_COLORS[name] || '#64748b',
    }))
  }, [incidents])

  const incTotal = statusData.reduce((s, d) => s + d.value, 0)

  // Top event types for horizontal bar chart
  const typeData = useMemo(() => {
    const c = {}
    events.forEach(ev => {
      if (!ev.event_type) return
      const t = ev.event_type.replace(/_/g, ' ')
      c[t] = (c[t] || 0) + 1
    })
    return Object.entries(c)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, count]) => ({ name, count }))
      .reverse()
  }, [events])

  // 3 most critical open/investigating incidents for compact table
  const criticalInc = useMemo(() =>
    [...incidents]
      .filter(i => ['open', 'investigating'].includes((i.status || '').toLowerCase()))
      .sort((a, b) => {
        const sevOrder = { critical: 0, high: 1, medium: 2, low: 3 }
        return (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9)
      })
      .slice(0, 3),
    [incidents]
  )

  const hostData = useMemo(() => {
    const c = {}
    events.forEach(ev => {
      if (!ev.source_host) return
      c[ev.source_host] = (c[ev.source_host] || 0) + 1
    })
    return Object.entries(c)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }))
      .reverse()
  }, [events])

  const analysisTypeData = useMemo(() => {
    const c = {}
    analyses.forEach(a => {
      if (!a.analysis_type) return
      const t = a.analysis_type.replace(/_/g, ' ')
      c[t] = (c[t] || 0) + 1
    })
    return Object.entries(c)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }))
      .reverse()
  }, [analyses])

  const riskScore = useMemo(() => {
    if (!stats) return 0
    const critical = stats.critical_events || 0
    const openInc  = stats.open_incidents  || 0
    const invest   = stats.investigating   || 0
    return Math.min(critical * 10 + openInc * 6 + invest * 4, 100)
  }, [stats])

  const riskLevel = riskScore >= 91 ? 'critical' : riskScore >= 71 ? 'high' : riskScore >= 41 ? 'medium' : 'minimal'

  if (loading) return (
    <Layout>
      <StatCardsSkel count={4} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
        <span className="sf-skel" style={{ height: 220, borderRadius: 12 }} />
        <span className="sf-skel" style={{ height: 220, borderRadius: 12 }} />
      </div>
      <span className="sf-skel" style={{ height: 180, borderRadius: 12, marginTop: 20, display: 'block' }} />
    </Layout>
  )

  return (
    <Layout>

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="dash-page-header">
        {lastUpdated && (
          <span className="dash-page-subtitle">
            Last updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · auto-refresh 30s
          </span>
        )}
        <button
          className="dash-btn dash-btn--ghost dash-btn--sm"
          onClick={() => fetchAll(true)}
          disabled={refreshing}
        >
          {refreshing ? '…' : '↻'}&nbsp;Refresh
        </button>
      </div>

      {/* ── System Status Bar ───────────────────────────────── */}
      <div className="sys-status-bar">
        <div className="sys-info-card">

          {/* Detection status — anchor item */}
          <div className="sys-info-item sys-info-item--status">
            <span className="sys-info-label">
              <span className="sys-status-dot-live" />
              Detection Engine
            </span>
            <strong className="sys-info-val" style={{ color: 'var(--success)', fontSize: 22, letterSpacing: '0.04em' }}>
              ACTIVE
            </strong>
            <span className="sys-info-sub">All sensors nominal</span>
          </div>

          <div className="sys-info-divider" />

          {/* Total Events */}
          <div className="sys-info-item">
            <span className="sys-info-label">Total Events</span>
            <strong className="sys-info-val" style={{ color: 'var(--accent)' }}>
              {stats?.total_events ?? '—'}
            </strong>
            <span className="sys-info-sub">
              {stats?.critical_events > 0
                ? <span style={{ color: '#ef4444', fontWeight: 700 }}>{stats.critical_events} critical</span>
                : 'No critical events'}
            </span>
          </div>

          <div className="sys-info-divider" />

          {/* Open Incidents */}
          {(() => {
            const n = (stats?.open_incidents || 0) + (stats?.investigating || 0)
            return (
              <div className="sys-info-item">
                <span className="sys-info-label">Active Incidents</span>
                <strong className="sys-info-val" style={{ color: n > 0 ? '#f97316' : 'var(--success)' }}>
                  {n}
                </strong>
                <span className="sys-info-sub">
                  {stats?.open_incidents ?? 0} open · {stats?.investigating ?? 0} investigating
                </span>
              </div>
            )
          })()}

          <div className="sys-info-divider" />

          {/* Critical Threats */}
          <div className="sys-info-item">
            <span className="sys-info-label">Critical Threats</span>
            <strong className="sys-info-val" style={{ color: stats?.critical_events > 0 ? '#ef4444' : 'var(--success)' }}>
              {stats?.critical_events ?? '—'}
            </strong>
            <span className="sys-info-sub">
              {stats?.critical_events > 0 ? 'Requires immediate action' : 'No active threats'}
            </span>
          </div>

          <div className="sys-info-divider" />

          {/* AI Analyses */}
          <div className="sys-info-item">
            <span className="sys-info-label">AI Analyses</span>
            <strong className="sys-info-val" style={{ color: '#818cf8' }}>
              {stats?.ai_analyses ?? '—'}
            </strong>
            <span className="sys-info-sub">{stats?.audit_logs ?? 0} audit entries</span>
          </div>

        </div>

        {/* Right: speedometer gauge */}
        <div className="sys-gauge-card">
          <span className="sys-gauge-label">Environment Risk Score</span>
          <RiskGauge score={riskScore} level={riskLevel} />
        </div>
      </div>

      {/* ── Stat Cards ───────────────────────────────────────── */}
      <div className="dash-stats">
        {STAT_CARDS.map(card => (
          <div key={card.key} className={`stat-card stat-card--${card.color}`}>
            <h2 className="stat-card-value">{stats?.[card.key] ?? '—'}</h2>
            <p className="stat-card-label">{card.label}</p>
            <span className="stat-card-icon" aria-hidden="true">{card.icon}</span>
          </div>
        ))}
      </div>

      {/* ── Row: Trend (2fr) + Incident Status donut (1fr) ──────── */}
      <div className="db-grid db-grid--2-1">

        <div className="dash-panel db-chart-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">Security Events — 14-Day Trend</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div className="chart-legend-row">
                {Object.entries(SEV).map(([key, { color, label }]) => (
                  <span key={key} className="chart-legend-item">
                    <span className="chart-legend-dot" style={{ background: color }} />
                    {label}
                  </span>
                ))}
              </div>
              <span className="live-badge">● LIVE</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={165}>
            <AreaChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gCrit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gHigh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f97316" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gMed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gLow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: axisColor, strokeWidth: 1, strokeDasharray: '4 4' }} />
              <Area type="monotone" dataKey="critical" name="Critical" stackId="1" stroke="#ef4444" strokeWidth={2} fill="url(#gCrit)" />
              <Area type="monotone" dataKey="high"     name="High"     stackId="1" stroke="#f97316" strokeWidth={2} fill="url(#gHigh)" />
              <Area type="monotone" dataKey="medium"   name="Medium"   stackId="1" stroke="#f59e0b" strokeWidth={2} fill="url(#gMed)" />
              <Area type="monotone" dataKey="low"      name="Low"      stackId="1" stroke="#34d399" strokeWidth={2} fill="url(#gLow)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="dash-panel">
          <h2 className="dash-panel-title">Incident Status</h2>
          {statusData.length === 0
            ? <p className="dash-table-empty">No incidents.</p>
            : <>
                <RacingPie data={statusData} total={incTotal} centerLabel="Incidents" />
                <div className="chart-legend-col">
                  {statusData.map(d => (
                    <div key={d.name} className="chart-legend-col-row">
                      <span className="chart-legend-dot" style={{ background: d.color }} />
                      <span className="chart-legend-col-label">{d.name}</span>
                      <span className="chart-legend-col-val" style={{ color: d.color }}>{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
          }
        </div>

      </div>

      {/* ── Row: Severity donut (1fr) + Event Types bar (2fr) ─── */}
      <div className="db-grid db-grid--1-2">

        <div className="dash-panel">
          <h2 className="dash-panel-title">Severity Distribution</h2>
          {sevData.length === 0
            ? <p className="dash-table-empty">No events.</p>
            : <>
                <RacingPie data={sevData} total={sevTotal} centerLabel="Events" />
                <div className="chart-legend-col">
                  {sevData.map(d => (
                    <div key={d.name} className="chart-legend-col-row">
                      <span className="chart-legend-dot" style={{ background: d.color }} />
                      <span className="chart-legend-col-label">{d.name}</span>
                      <span className="chart-legend-col-val" style={{ color: d.color }}>{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
          }
        </div>

        <div className="dash-panel">
          <h2 className="dash-panel-title">Top Event Types</h2>
          {typeData.length === 0
            ? <p className="dash-table-empty">No events.</p>
            : <ResponsiveContainer width="100%" height={200}>
                <BarChart data={typeData} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                  <Bar dataKey="count" name="Events" radius={[0, 4, 4, 0]} maxBarSize={18}>
                    {typeData.map((_, i) => (
                      <Cell key={i} fill={`rgba(59,130,246,${0.4 + (i / typeData.length) * 0.6})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
          }
        </div>

      </div>

      {/* ── Row: Top Hosts + AI Analysis Activity ──────────── */}
      <div className="db-grid db-grid--1-1">

        <div className="dash-panel">
          <h2 className="dash-panel-title">Top Affected Hosts</h2>
          {hostData.length === 0
            ? <p className="dash-table-empty">No host data in events.</p>
            : <ResponsiveContainer width="100%" height={170}>
                <BarChart data={hostData} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                  <Bar dataKey="count" name="Events" radius={[0, 4, 4, 0]} maxBarSize={16}>
                    {hostData.map((_, i) => (
                      <Cell key={i} fill={`rgba(239,68,68,${0.35 + (i / hostData.length) * 0.65})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
          }
        </div>

        <div className="dash-panel">
          <h2 className="dash-panel-title">AI Analysis by Type</h2>
          {analysisTypeData.length === 0
            ? <p className="dash-table-empty">No analyses yet.</p>
            : <ResponsiveContainer width="100%" height={170}>
                <BarChart data={analysisTypeData} layout="vertical" margin={{ top: 0, right: 32, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                  <Bar dataKey="value" name="Analyses" radius={[0, 4, 4, 0]} maxBarSize={16}>
                    {analysisTypeData.map((_, i) => (
                      <Cell key={i} fill={`rgba(99,102,241,${0.35 + (i / analysisTypeData.length) * 0.65})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
          }
        </div>

      </div>

      {/* ── 2-col: Critical Incidents + AI Queue ──────────────── */}
      <div className="db-grid db-grid--2-1">

        {/* Critical Active Incidents */}
        <div className="dash-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">Critical Active Incidents</h2>
            <Link to="/incidents" className="db-view-all">View all →</Link>
          </div>
          {criticalInc.length === 0 ? (
            <p className="dash-table-empty">No open incidents. 🟢</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Title</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {criticalInc.map(inc => (
                    <tr
                      key={inc.id}
                      className="clickable-row"
                      onClick={() => setDrawer({ item: inc, type: 'incident' })}
                      title="Click to view threat details"
                    >
                      <td>
                        <span className={`inc-dot inc-dot--${(inc.status || '').toLowerCase()}`} />
                      </td>
                      <td className="dash-table-muted" style={{ maxWidth: 220 }}>
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inc.title}
                        </span>
                      </td>
                      <td><SeverityBadge level={inc.severity} /></td>
                      <td>
                        <span className={`inc-status inc-status--${(inc.status || '').toLowerCase()}`}>
                          {inc.status}
                        </span>
                      </td>
                      <td className="dash-table-mono">{timeAgo(inc.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* AI Analysis Queue */}
        <div className="dash-panel">
          <div className="db-panel-head">
            <h2 className="dash-panel-title">AI Queue</h2>
            <Link to="/ai-analysis" className="db-view-all">View all →</Link>
          </div>
          {analyses.length === 0 ? (
            <p className="dash-table-empty">No analyses yet.</p>
          ) : (
            <div className="db-ai-list">
              {analyses.map(a => (
                <div
                  key={a.id}
                  className="db-ai-row clickable-row"
                  onClick={() => setDrawer({ item: a, type: 'analysis' })}
                  title="Click to view analysis details"
                >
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

      <ThreatDrawer
        item={drawer.item}
        type={drawer.type}
        onClose={() => setDrawer({ item: null, type: null })}
        onNavigateAI={() => navigate('/ai-analysis')}
      />
    </Layout>
  )
}
