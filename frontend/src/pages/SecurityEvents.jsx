import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const TABLE_HEADERS = ['Event Type', 'Severity', 'Source', 'IP Address', 'Occurred At']

export default function SecurityEvents() {
  const [events, setEvents]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [severity, setSeverity] = useState('')
  const [page, setPage]         = useState(1)
  const [meta, setMeta]         = useState(null)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (severity) params.append('severity', severity)

    api.get(`/api/security-events?${params}`)
      .then(res => {
        setEvents(res.data.data)
        setMeta(res.data.meta)
      })
      .finally(() => setLoading(false))
  }, [severity, page])

  return (
    <Layout>
      <div className="dash-page-header">
        <h1 className="dash-page-title">Security Events</h1>
        <select
          className="dash-input"
          style={{ width: 'auto' }}
          value={severity}
          onChange={e => { setSeverity(e.target.value); setPage(1) }}
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {loading ? (
        <p className="dash-loading">Loading...</p>
      ) : (
        <>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>{TABLE_HEADERS.map(h => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {events.map(event => (
                  <tr key={event.id}>
                    <td>{event.event_type}</td>
                    <td><SeverityBadge level={event.severity} /></td>
                    <td className="dash-table-muted">{event.source}</td>
                    <td className="dash-table-mono">{event.ip_address || '—'}</td>
                    <td className="dash-table-muted">
                      {new Date(event.occured_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {events.length === 0 && (
                  <tr>
                    <td colSpan={5} className="dash-table-empty">No events found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {meta && (
            <div className="dash-pagination">
              <button
                className="dash-btn dash-btn--ghost dash-btn--sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Prev
              </button>
              <span className="dash-pagination-info">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                className="dash-btn dash-btn--ghost dash-btn--sm"
                onClick={() => setPage(p => p + 1)}
                disabled={page === meta.last_page}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </Layout>
  )
}
