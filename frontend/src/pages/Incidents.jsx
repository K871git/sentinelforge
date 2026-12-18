import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low']
const EMPTY_FORM = { title: '', severity: 'medium', detected_at: '', description: '', security_event_id: '' }

export default function Incidents() {
  const [incidents, setIncidents]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError]   = useState('')
  const [form, setForm]             = useState(EMPTY_FORM)

  const load = () => {
    setLoading(true)
    api.get('/api/incidents')
      .then(res => setIncidents(res.data.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleCreate = async e => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      await api.post('/api/incidents', {
        ...form,
        security_event_id: form.security_event_id || null,
      })
      setShowForm(false)
      setForm(EMPTY_FORM)
      load()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create incident.')
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (id, status) => {
    await api.put(`/api/incidents/${id}`, { status })
    load()
  }

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">Incidents</h1>
        <button
          className="dash-btn dash-btn--primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ New Incident'}
        </button>
      </div>

      {showForm && (
        <div className="dash-panel">
          <p className="dash-panel-title">Create Incident</p>
          {formError && <div className="dash-alert dash-alert--error">{formError}</div>}
          <form onSubmit={handleCreate} className="dash-form">
            <input
              name="title"
              className="dash-input"
              placeholder="Incident title *"
              value={form.title}
              onChange={handleChange}
              required
            />
            <select
              name="severity"
              className="dash-input"
              value={form.severity}
              onChange={handleChange}
            >
              {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              name="detected_at"
              type="datetime-local"
              className="dash-input"
              value={form.detected_at}
              onChange={handleChange}
              required
            />
            <input
              name="security_event_id"
              className="dash-input"
              placeholder="Security Event ID (optional)"
              value={form.security_event_id}
              onChange={handleChange}
            />
            <textarea
              name="description"
              className="dash-input"
              placeholder="Description (optional)"
              value={form.description}
              onChange={handleChange}
              rows={3}
            />
            <button
              type="submit"
              className="dash-btn dash-btn--success dash-btn--full"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Incident'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <p className="dash-loading">Loading...</p>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                {['#', 'Title', 'Severity', 'Status', 'Detected', 'Action'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {incidents.map(inc => (
                <tr key={inc.id}>
                  <td className="dash-table-mono">{inc.incident_number}</td>
                  <td>{inc.title}</td>
                  <td><SeverityBadge level={inc.severity} /></td>
                  <td>
                    <span className={`inc-status inc-status--${inc.status}`}>
                      {inc.status}
                    </span>
                  </td>
                  <td className="dash-table-muted">
                    {new Date(inc.detected_at).toLocaleDateString()}
                  </td>
                  <td>
                    {inc.status === 'open' && (
                      <button
                        className="dash-btn dash-btn--warning dash-btn--sm"
                        onClick={() => updateStatus(inc.id, 'investigating')}
                      >
                        Investigate
                      </button>
                    )}
                    {inc.status === 'investigating' && (
                      <button
                        className="dash-btn dash-btn--success dash-btn--sm"
                        onClick={() => updateStatus(inc.id, 'resolved')}
                      >
                        Resolve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {incidents.length === 0 && (
                <tr>
                  <td colSpan={6} className="dash-table-empty">No incidents found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  )
}
