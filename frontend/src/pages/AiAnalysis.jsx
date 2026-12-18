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
            <p className="ai-result-text">
              {pollingResult.status === 'completed'
                ? pollingResult.result?.response
                : pollingResult.error_message || 'Unknown error.'}
            </p>
          </div>
        )}
      </div>

      <h3 style={{ color: 'var(--text-primary)', marginBottom: 16 }}>Previous Analyses</h3>
      <div className="ai-history-list">
        {analyses.map(a => (
          <div key={a.id} className="ai-history-card">
            <div className="ai-history-header">
              <span className="ai-history-type">{a.analysis_type.replace(/_/g, ' ')}</span>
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
