import { useEffect, useState, useRef } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import usePolling from '../hooks/usePolling'

const TYPE_META = {
  threat_analysis:    { icon: '🔍', label: 'Threat Analysis',    color: '#ef4444', desc: 'Identify active threats, attack patterns, and malicious behavior across your environment' },
  log_summary:        { icon: '📋', label: 'Log Summary',        color: '#22d3ee', desc: 'Extract signal from noise — summarize security logs and surface anomalies at scale' },
  incident_triage:    { icon: '🚨', label: 'Incident Triage',    color: '#f97316', desc: 'Assess severity, estimate blast radius, and get recommended response actions immediately' },
  vulnerability_scan: { icon: '🛡️', label: 'Vulnerability Scan', color: '#a78bfa', desc: 'Analyze exposure, map CVE impact, and prioritize remediation by business risk' },
  report_summary:     { icon: '📊', label: 'Report Summary',     color: '#22c55e', desc: 'Generate executive-ready security intelligence with key risk indicators and trend analysis' },
}

const QUICK_STARTS = {
  threat_analysis: [
    'Analyze brute force patterns from recent failed login events and identify the highest-risk source IPs',
    'Identify lateral movement indicators across endpoints — correlate with network anomalies',
    'Assess whether recent authentication failures indicate a credential stuffing campaign',
  ],
  log_summary: [
    'Summarize all critical and high severity security events from the last 24 hours and highlight anomalies',
    'Extract patterns from recent audit logs and identify abnormal user behavior or privilege escalation',
    'Find the top recurring security event types and determine whether frequency trends indicate a campaign',
  ],
  incident_triage: [
    'Triage the administrator account brute force incident — assess severity and containment urgency',
    'Evaluate the suspected data exfiltration event and prioritize immediate response actions',
    'Analyze the lateral movement incident, estimate blast radius, and recommend isolation strategy',
  ],
  vulnerability_scan: [
    'Review critical CVEs affecting Windows endpoints and identify unpatched systems at highest risk',
    'Assess ransomware risk posture based on current vulnerability exposure and open attack vectors',
    'Identify vulnerabilities with known public exploits that pose the most immediate exploitation risk',
  ],
  report_summary: [
    'Generate an executive security posture summary with key risk indicators and trend analysis',
    'Produce a weekly incident report covering open, investigating, and resolved cases with timelines',
    'Create a board-level risk summary highlighting critical gaps and top 3 recommended priorities',
  ],
}

function relTime(d) {
  if (!d) return '—'
  const diff = (Date.now() - new Date(d)) / 1000
  if (diff < 60)     return 'just now'
  if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function AiAnalysis() {
  const [analyses, setAnalyses]               = useState([])
  const [recentIncidents, setRecentIncidents] = useState([])
  const [analysisType, setAnalysisType]       = useState('threat_analysis')
  const [prompt, setPrompt]                   = useState('')
  const [submitting, setSubmitting]           = useState(false)
  const [error, setError]                     = useState('')
  const [pollingId, setPollingId]             = useState(null)
  const [pollingResult, setPollingResult]     = useState(null)
  const [expandedHist, setExpandedHist]       = useState(null)
  const textareaRef                           = useRef(null)

  const loadAnalyses = () => {
    api.get('/api/ai-analyses').then(res => setAnalyses(res.data.data || []))
  }

  useEffect(() => { loadAnalyses() }, [])

  useEffect(() => {
    api.get('/api/incidents', { params: { per_page: 6 } })
      .then(res => setRecentIncidents(res.data.data || []))
      .catch(() => {})
  }, [])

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

  const handleSuggestion = (text) => {
    setPrompt(text)
    textareaRef.current?.focus()
  }

  const handleInsertRef = (inc) => {
    const ref = `[${inc.incident_number}: ${inc.title}]`
    setPrompt(p => p.trim() ? `${p.trim()} ${ref}` : ref)
    textareaRef.current?.focus()
  }

  const handleSubmit = async e => {
    e.preventDefault()
    if (prompt.trim().length < 10) return
    setError('')
    setPollingResult(null)
    setSubmitting(true)
    try {
      const res = await api.post('/api/ai-analyses', {
        analysis_type: analysisType,
        input: { prompt },
      })
      setPollingId(res.data.data.id)
      setPrompt('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit analysis.')
    } finally {
      setSubmitting(false)
    }
  }

  const isAnalyzing = submitting || !!pollingId
  const meta        = TYPE_META[analysisType]

  return (
    <Layout>

      {/* ── Page Header ──────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 8 }}>
          <span className="ai-model-tag">◉ AI Engine Active</span>
        </div>
        <h1 className="sec-page-title">AI Security Intelligence</h1>
        <p className="sec-page-sub">
          Context-aware threat analysis — deeper insight than traditional signature-based detection
        </p>
      </div>

      {/* ── Analysis Type Cards ───────────────────────────────────── */}
      <div className="ai-type-grid">
        {Object.entries(TYPE_META).map(([key, m]) => (
          <button
            key={key}
            className={`ai-type-card${analysisType === key ? ' ai-type-card--active' : ''}`}
            style={analysisType === key ? { borderColor: `${m.color}55`, boxShadow: `0 0 24px ${m.color}18` } : {}}
            onClick={() => { setAnalysisType(key); setPrompt('') }}
          >
            <span className="ai-type-card-icon" style={{ background: `${m.color}15`, border: `1px solid ${m.color}30` }}>
              {m.icon}
            </span>
            <span className="ai-type-card-name" style={analysisType === key ? { color: m.color } : {}}>
              {m.label}
            </span>
            <span className="ai-type-card-desc">{m.desc}</span>
            {analysisType === key && (
              <span className="ai-type-card-sel" style={{ background: m.color }}>Selected</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Prompt Panel ─────────────────────────────────────────── */}
      <div className="ai-form-panel">

        {/* Quick-starts */}
        <div className="ai-sug-bar">
          <span className="ai-sug-label">{meta.icon} Quick starts — {meta.label}</span>
          <div className="ai-sug-chips">
            {QUICK_STARTS[analysisType].map((s, i) => (
              <button key={i} className="ai-sug-chip" onClick={() => handleSuggestion(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Incident reference quick-insert chips */}
        {recentIncidents.length > 0 && (
          <div className="ai-ref-wrap" style={{ marginTop: 10 }}>
            <span className="ai-ref-label">🔗 Link Incident</span>
            <div className="ai-ref-chips">
              {recentIncidents.map(inc => (
                <button
                  key={inc.id}
                  className={`ai-ref-chip${inc.severity === 'critical' ? ' ai-ref-chip--sev-critical' : inc.severity === 'high' ? ' ai-ref-chip--sev-high' : ''}`}
                  onClick={() => handleInsertRef(inc)}
                  title={inc.title}
                  disabled={isAnalyzing}
                >
                  {inc.incident_number}
                  {(inc.severity === 'critical' || inc.severity === 'high') && (
                    <span style={{ opacity: 0.7, fontSize: 9 }}>● {inc.severity}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

        {/* Form */}
        {error && <div className="dash-alert dash-alert--error" style={{ marginBottom: 14 }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            className="ai-prompt-textarea"
            placeholder={`Describe what you want the AI to ${meta.label.toLowerCase()}...\n\nTip: mention specific event types, time ranges, affected systems, or incident numbers for more targeted results.`}
            value={prompt}
            onChange={e => setPrompt(e.target.value.slice(0, 1000))}
            rows={6}
            disabled={isAnalyzing}
          />
          <div className="ai-form-footer">
            <span className="ai-char-count" style={{ color: prompt.length > 900 ? '#ef4444' : 'var(--text-secondary)' }}>
              {prompt.length} / 1000
            </span>
            <button
              type="submit"
              className="ai-submit-btn"
              disabled={isAnalyzing || prompt.trim().length < 10}
              style={!isAnalyzing ? { background: `linear-gradient(135deg, ${meta.color}bb, ${meta.color})` } : {}}
            >
              {submitting ? 'Submitting...' : pollingId ? '◎  Analyzing...' : `⚡  Run ${meta.label}`}
            </button>
          </div>
        </form>

        {/* Thinking state */}
        {pollingId && !pollingResult && (
          <div className="ai-thinking">
            <div className="ai-thinking-dots">
              <span /><span /><span />
            </div>
            <div>
              <div className="ai-thinking-title">AI is analyzing your request</div>
              <div className="ai-thinking-sub">This typically takes 10–30 seconds depending on complexity</div>
            </div>
          </div>
        )}

        {/* Result */}
        {pollingResult && (
          <div className={`ai-result-panel${pollingResult.status === 'failed' ? ' ai-result-panel--error' : ''}`}>
            <div className="ai-result-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {(() => {
                  const rm = TYPE_META[pollingResult.analysis_type]
                  return rm ? (
                    <span className="ai-result-type-tag" style={{ color: rm.color, background: `${rm.color}15`, borderColor: `${rm.color}40` }}>
                      {rm.icon} {rm.label}
                    </span>
                  ) : null
                })()}
                <span style={{ fontSize: 11, fontWeight: 700, color: pollingResult.status === 'completed' ? '#22c55e' : '#ef4444' }}>
                  {pollingResult.status === 'completed' ? '✓ Analysis Complete' : '✗ Analysis Failed'}
                </span>
              </div>
              {pollingResult.status === 'completed' && (
                <button className="ai-copy-btn" onClick={() => navigator.clipboard.writeText(pollingResult.result?.response ?? '')}>
                  Copy
                </button>
              )}
            </div>
            <div className="ai-result-body">
              {pollingResult.status === 'completed'
                ? pollingResult.result?.response
                : pollingResult.error_message || 'Analysis failed — please try again.'}
            </div>
          </div>
        )}

      </div>

      {/* ── History ──────────────────────────────────────────────── */}
      <div className="ai-hist-section">
        <div className="ai-hist-heading">
          <span>Previous Analyses</span>
          {analyses.length > 0 && <span className="ai-hist-count">{analyses.length}</span>}
        </div>

        {analyses.length === 0 ? (
          <div className="chk-empty">No analyses yet — run your first analysis above.</div>
        ) : (
          <div className="ai-hist-wrap">
            {analyses.map(a => {
              const m      = TYPE_META[a.analysis_type] ?? { icon: '🔍', label: a.analysis_type, color: '#22d3ee' }
              const isOpen = expandedHist === a.id
              return (
                <div key={a.id} className={`ai-hist-row${isOpen ? ' ai-hist-row--open' : ''}`}>

                  <div className="ai-hist-row-main" onClick={() => setExpandedHist(p => p === a.id ? null : a.id)}>
                    <span className="ai-hist-type-chip" style={{ color: m.color, background: `${m.color}12`, borderColor: `${m.color}30` }}>
                      {m.icon} {m.label}
                    </span>
                    <span className="ai-hist-prompt">
                      {(a.input?.prompt ?? '').slice(0, 90)}{(a.input?.prompt?.length ?? 0) > 90 ? '…' : ''}
                    </span>
                    <span className={`ai-hist-status ai-hist-status--${a.status}`}>
                      {a.status === 'completed' && '✓ '}
                      {a.status === 'pending'   && '◎ '}
                      {a.status === 'failed'    && '✗ '}
                      {a.status}
                    </span>
                    <span className="ai-hist-time">{relTime(a.created_at)}</span>
                    <span className="ai-hist-chevron" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
                  </div>

                  {isOpen && (
                    <div className="ai-hist-detail">
                      {a.status === 'completed' && a.result?.response && (
                        <>
                          <div className="ai-hist-detail-toolbar">
                            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                              AI Response
                            </span>
                            <button className="ai-copy-btn" onClick={() => navigator.clipboard.writeText(a.result.response)}>
                              Copy
                            </button>
                          </div>
                          <div className="ai-hist-result-body">{a.result.response}</div>
                        </>
                      )}
                      {a.status === 'failed' && (
                        <div style={{ color: '#ef4444', fontSize: 13, lineHeight: 1.6 }}>
                          {a.error_message || 'Analysis failed — no error details available.'}
                        </div>
                      )}
                      {a.status === 'pending' && (
                        <div style={{ color: '#f97316', fontSize: 13 }}>This analysis is still processing...</div>
                      )}
                    </div>
                  )}

                </div>
              )
            })}
          </div>
        )}
      </div>

    </Layout>
  )
}
