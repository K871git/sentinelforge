import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const ACTIVITY_TYPES = [
  { value: 'log_review',       label: 'Log Review' },
  { value: 'network_analysis', label: 'Network Analysis' },
  { value: 'malware_analysis', label: 'Malware Analysis' },
  { value: 'user_interview',   label: 'User Interview' },
  { value: 'system_forensics', label: 'System Forensics' },
  { value: 'remediation',      label: 'Remediation' },
]

const ACTIVITY_COLOR = {
  log_review:       'var(--accent)',
  network_analysis: '#818cf8',
  malware_analysis: '#ef4444',
  user_interview:   '#22c55e',
  system_forensics: '#f97316',
  remediation:      '#22d3ee',
}

const STATUS_STEPS = [
  { key: 'open',          label: 'Open',          icon: '!' },
  { key: 'investigating', label: 'Investigating',  icon: '◎' },
  { key: 'resolved',      label: 'Resolved',       icon: '✓' },
]

const EMPTY_NOTE = { activity_type: 'log_review', notes: '', findings: '' }

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/* ── Skeleton ──────────────────────────────────────────────────── */
function DetailSkeleton() {
  return (
    <Layout>
      <div className="dash-page-header">
        <span className="sf-skel" style={{ width: 120, height: 32, borderRadius: 6 }} />
      </div>
      <div className="inc-detail-skel">
        <span className="sf-skel" style={{ height: 72, borderRadius: 10 }} />
        <span className="sf-skel" style={{ height: 110, borderRadius: 10 }} />
        <span className="sf-skel" style={{ height: 220, borderRadius: 10 }} />
        <span className="sf-skel" style={{ height: 180, borderRadius: 10 }} />
      </div>
    </Layout>
  )
}

export default function IncidentDetail() {
  const { id }                        = useParams()
  const navigate                      = useNavigate()
  const [incident, setIncident]       = useState(null)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [submitting, setSubmitting]   = useState(false)
  const [noteForm, setNoteForm]       = useState(EMPTY_NOTE)
  const [noteError, setNoteError]     = useState('')
  const [statusLoading, setStatusLoading] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    api.get(`/api/incidents/${id}`)
      .then(r => setIncident(r.data.data))
      .catch(() => setError('Incident not found or you do not have access.'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { load() }, [load])

  const handleStatusChange = async (newStatus) => {
    setStatusLoading(true)
    try {
      await api.put(`/api/incidents/${id}`, { status: newStatus })
      load()
    } catch {
      alert('Failed to update status.')
    } finally {
      setStatusLoading(false)
    }
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    setNoteError('')
    if (!noteForm.notes.trim()) { setNoteError('Notes are required.'); return }
    setSubmitting(true)
    try {
      await api.post(`/api/incidents/${id}/investigations`, noteForm)
      setNoteForm(EMPTY_NOTE)
      load()
    } catch (err) {
      setNoteError(err.response?.data?.message || 'Failed to add note.')
    } finally {
      setSubmitting(false)
    }
  }

  /* ── Loading / Error ─────────────────────────────────────────── */
  if (loading) return <DetailSkeleton />

  if (error) return (
    <Layout>
      <div className="dash-page-header">
        <button className="dash-btn dash-btn--ghost" onClick={() => navigate('/incidents')}>← Back</button>
      </div>
      <div className="dash-panel">
        <p style={{ color: 'var(--sev-critical)', fontSize: 14 }}>{error}</p>
      </div>
    </Layout>
  )

  const investigations = incident?.investigations ?? []
  const stepIdx        = STATUS_STEPS.findIndex(s => s.key === incident.status)

  /* ── Render ──────────────────────────────────────────────────── */
  return (
    <Layout>

      {/* ── Page Header ───────────────────────────────────────────── */}
      <div className="dash-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="dash-btn dash-btn--ghost" onClick={() => navigate('/incidents')}>
            ← Incidents
          </button>
          <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-mono)', letterSpacing: '0.04em' }}>
            {incident.incident_number}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {incident.status === 'open' && (
            <button className="dash-btn dash-btn--warning" onClick={() => handleStatusChange('investigating')} disabled={statusLoading}>
              🔍 Start Investigation
            </button>
          )}
          {incident.status === 'investigating' && (
            <button className="dash-btn dash-btn--success" onClick={() => handleStatusChange('resolved')} disabled={statusLoading}>
              ✓ Mark Resolved
            </button>
          )}
          {incident.status === 'resolved' && (
            <span style={{ fontSize: 12, color: 'var(--success)', padding: '7px 14px', border: '1px solid var(--success)', borderRadius: 'var(--radius-sm)' }}>
              ✓ Resolved
            </span>
          )}
        </div>
      </div>

      {/* ── Status Progress Steps ─────────────────────────────────── */}
      <div className="inc-steps">
        {STATUS_STEPS.map((step, i) => {
          const isDone   = i < stepIdx
          const isActive = i === stepIdx
          return (
            <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: i < STATUS_STEPS.length - 1 ? 1 : 0 }}>
              <div className={`inc-step${isDone ? ' inc-step--done' : ''}${isActive ? ' inc-step--active' : ''}`}>
                <div className="inc-step-circle">
                  {isDone ? '✓' : step.icon}
                </div>
                <span className="inc-step-label">{step.label}</span>
              </div>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`inc-step-connector${isDone ? ' inc-step-connector--done' : ''}`} />
              )}
            </div>
          )
        })}
      </div>

      {/* ── Main 2-col layout ─────────────────────────────────────── */}
      <div className="inc-detail-grid">

        {/* Left: title + description */}
        <div className="dash-panel" style={{ margin: 0 }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 20, color: 'var(--text-primary)', lineHeight: 1.3 }}>
            {incident.title}
          </h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            <SeverityBadge level={incident.severity} />
            <span className={`inc-pill inc-pill--${incident.status}`}>
              {incident.status === 'open' && '● '}
              {incident.status === 'investigating' && '◎ '}
              {incident.status === 'resolved' && '✓ '}
              {incident.status}
            </span>
            {incident.reported_by && (
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Reported by {incident.reported_by}
              </span>
            )}
          </div>
          {incident.description ? (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {incident.description}
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', opacity: 0.5, fontStyle: 'italic' }}>
              No description provided.
            </p>
          )}
        </div>

        {/* Right: metadata panel */}
        <div className="inc-detail-meta-panel">
          <div className="inc-detail-meta-row">
            <span className="inc-detail-meta-label">Detected</span>
            <span className="inc-detail-meta-val">{fmt(incident.detected_at)}</span>
          </div>
          {incident.resolved_at && (
            <div className="inc-detail-meta-row">
              <span className="inc-detail-meta-label">Resolved</span>
              <span className="inc-detail-meta-val" style={{ color: 'var(--success)' }}>{fmt(incident.resolved_at)}</span>
            </div>
          )}
          <div className="inc-detail-meta-row">
            <span className="inc-detail-meta-label">Assigned To</span>
            <span className="inc-detail-meta-val">
              {incident.assigned_to ?? <span style={{ opacity: 0.45 }}>Unassigned</span>}
            </span>
          </div>
          <div className="inc-detail-meta-row">
            <span className="inc-detail-meta-label">Investigation Notes</span>
            <span className="inc-detail-meta-val">{investigations.length}</span>
          </div>
          {incident.security_event_id && (
            <div className="inc-detail-meta-row">
              <span className="inc-detail-meta-label">Linked Event</span>
              <span className="inc-detail-meta-val" style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                #{incident.security_event_id}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Investigation Timeline ────────────────────────────────── */}
      <div className="dash-panel" style={{ marginBottom: 16 }}>
        <h2 className="dash-panel-title">
          Investigation Timeline
          <span style={{ marginLeft: 8, fontWeight: 400, fontSize: 11, color: 'var(--text-secondary)' }}>
            {investigations.length} note{investigations.length !== 1 ? 's' : ''}
          </span>
        </h2>

        {investigations.length === 0 ? (
          <div style={{ padding: '20px 0 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>📋</div>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              No investigation notes yet. Add the first note below.
            </p>
          </div>
        ) : (
          <div style={{ position: 'relative', paddingLeft: 20 }}>
            <div style={{ position: 'absolute', left: 6, top: 8, bottom: 8, width: 2, background: 'var(--border)' }} />
            {investigations.map((inv) => {
              const dotColor = ACTIVITY_COLOR[inv.activity_type] ?? 'var(--accent)'
              return (
                <div key={inv.id} style={{ position: 'relative', paddingLeft: 20, paddingBottom: 22 }}>
                  <div style={{
                    position: 'absolute', left: -1, top: 5,
                    width: 10, height: 10, borderRadius: '50%',
                    background: dotColor, border: '2px solid var(--bg)',
                    boxShadow: `0 0 6px ${dotColor}60`,
                  }} />
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', marginBottom: 5, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: dotColor, textTransform: 'uppercase', letterSpacing: '0.08em', background: `${dotColor}15`, border: `1px solid ${dotColor}30`, borderRadius: 4, padding: '2px 7px' }}>
                      {inv.activity_type?.replace(/_/g, ' ')}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {inv.investigator ?? 'Analyst'}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>·</span>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{fmt(inv.created_at)}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.65 }}>
                    {inv.notes}
                  </p>
                  {inv.findings && (
                    <div style={{ marginTop: 7, padding: '8px 12px', background: 'rgba(56,189,248,0.06)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: 6 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--accent)', display: 'block', marginBottom: 3 }}>Findings</span>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{inv.findings}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Add Note ─────────────────────────────────────────────── */}
      <div className="dash-panel">
        <h2 className="dash-panel-title">Add Investigation Note</h2>
        {noteError && <div className="dash-alert dash-alert--error" style={{ marginBottom: 14 }}>{noteError}</div>}
        <form onSubmit={handleAddNote} className="dash-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
                Activity Type
              </label>
              <select className="dash-input" value={noteForm.activity_type}
                onChange={e => setNoteForm(p => ({ ...p, activity_type: e.target.value }))}>
                {ACTIVITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div />
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Notes *
            </label>
            <textarea className="dash-input" placeholder="What did you find or do?" rows={4}
              value={noteForm.notes} onChange={e => setNoteForm(p => ({ ...p, notes: e.target.value }))}
              style={{ resize: 'vertical' }} required />
          </div>
          <div>
            <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>
              Findings <span style={{ opacity: 0.5 }}>(optional)</span>
            </label>
            <textarea className="dash-input" placeholder="Conclusions or key findings" rows={2}
              value={noteForm.findings} onChange={e => setNoteForm(p => ({ ...p, findings: e.target.value }))}
              style={{ resize: 'vertical' }} />
          </div>
          <button type="submit" className="dash-btn dash-btn--primary" disabled={submitting}>
            {submitting ? 'Adding...' : '+ Add Note'}
          </button>
        </form>
      </div>

    </Layout>
  )
}
