# SentinelForge — Day 3: Accurate Current State + What's Left
**Last Updated:** December 2026  
**Status:** MVP backend complete. Frontend 60% done — 4 pages missing.  
**Branch:** `task/backend` (active)

---

## True Project Snapshot — What Actually Exists

```
BACKEND — FULLY BUILT
─────────────────────────────────────────────────────────────
  Auth (Sanctum SPA + Bearer tokens)        ✓ complete
  Service layer pattern (8 services)        ✓ complete — Day 3 original missed this
  Form Request validation (7 classes)       ✓ complete — not inline controller validation
  Security Events API + Observer            ✓ complete
  Incidents API + Observer                  ✓ complete
  Investigations API (nested routes)        ✓ complete
  AI Analysis API + Queue Job               ✓ complete (bug: hardcoded user_id=1)
  Audit Logs API (read-only)                ✓ complete
  Vulnerabilities API (read-only)           ✓ complete
  Security Checklist API (read-only)        ✓ complete
  Agent register + bulk ingest              ✓ complete
  Roles/Permissions schema (4 tables)       ✓ migrations done — NOT enforced in controllers yet
  Labs table (training scenarios)           ✓ migration done — no controller/seeder logic yet
  AutomationRuns table                      ✓ migration done — no controller yet
  Reports table                             ✓ migration done — no controller yet
  19 migrations, 14 seeders                 ✓ all wired in DatabaseSeeder

FRONTEND — PARTIALLY BUILT
─────────────────────────────────────────────────────────────
  Auth (Login + Register)                   ✓ complete (glassmorphic design)
  AuthContext + Axios config                ✓ complete
  Layout (Sidebar + Topbar)                 ✓ complete (collapsible, theme toggle)
  ThreatDrawer component                    ✓ complete (MITRE inference, portal, animation)
  Dashboard (14 metrics, 6 charts)          ✓ complete (681 lines)
  SecurityEvents page                       ✓ complete (table + severity filter)
  Incidents page (list + create + actions)  ✓ complete
  AI Analysis page                          ✓ complete (submit + poll + history)
  ProtectedRoute, SeverityBadge             ✓ complete
  useTheme hook + usePolling hook           ✓ complete
  ─────────────────────────────────
  IncidentDetail page (/incidents/:id)      ✗ MISSING
  AuditLogs page (/audit-logs)              ✗ MISSING
  Vulnerabilities page (/vulnerabilities)   ✗ MISSING
  Checklist page (/checklist)               ✗ MISSING
  Sidebar: 3 nav links missing              ✗ Only has 4 (needs Vulns + Checklist + Audit)
  App.jsx: 4 routes missing                 ✗ No /incidents/:id, /vulnerabilities, etc.
```

---

## Real Architecture — Not What Day 3 Originally Said

The original Day 3 doc showed controllers calling models directly. That is WRONG for this codebase.

### Actual Pattern: Controller → Service → Model

```
HTTP Request
     ↓
FormRequest (validates input — 422 on fail)
     ↓
Controller (thin — just calls service, returns Resource)
     ↓
Service (business logic — generates incident numbers, scopes queries, etc.)
     ↓
Model / Eloquent (DB queries)
     ↓
Resource (transforms output — strips internals, formats dates)
     ↓
JSON Response
```

**Example — Creating an Incident:**

```php
// IncidentController.php — thin, no logic
public function store(IncidentRequest $request): JsonResponse
{
    $incident = $this->incidentService->create($request->validated());
    return response()->json(['status' => true, 'data' => new IncidentResource($incident)], 201);
}

// IncidentService.php — business logic lives here
public function create(array $data): Incident
{
    $data['reported_by']      = auth()->id();
    $data['incident_number']  = $this->generateIncidentNumber(); // INC-00001 format
    return Incident::create($data);
}

private function generateIncidentNumber(): string
{
    $latest = Incident::max('id') ?? 0;
    return 'INC-' . str_pad($latest + 1, 5, '0', STR_PAD_LEFT);
}
```

**Why services?**  
- Controllers stay thin — 1 responsibility: receive HTTP input, return HTTP output  
- Services are testable without HTTP context  
- Same service can be called from a console command, a job, or an API endpoint  
- When logic grows complex (AI analysis = create record + dispatch job + scope to user), it lives in one place

---

## Database Schema — Full 15-Table Reality

```sql
-- Auth
users                    id, name, email, password, is_active, last_login_at
roles                    id, name, slug, description
permissions              id, name, slug, description
role_user                user_id, role_id                    (pivot)
permission_role          role_id, permission_id              (pivot)

-- Core Security
security_events          id, user_id, event_type, severity, source, action,
                         description, ip_address, user_agent, metadata(json),
                         occured_at                          ← typo: single 'r'
incidents                id, incident_number(unique), title, description,
                         severity, status, security_event_id, reported_by,
                         assigned_to, detected_at, resolved_at
incident_investigations  id, incident_id, investigator_id, activity_type,
                         notes, findings, status

-- Intelligence & Analysis
ai_analyses              id, user_id, security_event_id, incident_id,
                         analysis_type, model_name, status, input(json),
                         result(json), error_message, started_at, completed_at
vulnerabilities          id, cve_id(unique), title, description, severity,
                         cvss_score, affected_product, affected_version,
                         remediation, references(json), published_at
security_checklists      id, checklist_key(unique), category, title,
                         description, guidance, severity, is_active, sort_order
audit_logs               id, user_id, action, auditable_type, auditable_id,
                         old_values(json), new_values(json), ip_address,
                         user_agent, created_at              ← no updated_at

-- Phase 2 (schema exists, no frontend yet)
labs                     id, lab_key, title, description, category, difficulty,
                         instructions, configuration(json), is_active, created_by
automation_runs          id, user_id, lab_id, operation, status,
                         input(json), result(json), error_message, started_at, completed_at
reports                  id (migration exists, schema not read)

-- Laravel internals
cache / jobs / personal_access_tokens
```

---

## Known Bug: AiAnalysisController Hardcoded user_id

```php
// CURRENT BUG in AiAnalysisController.php
public function index(Request $request)
{
    return $this->aiAnalysisService->index($request, 1); // ← hardcoded user_id=1 !
}

public function show($id)
{
    return $this->aiAnalysisService->show($id, 1); // ← same bug
}

// FIX — replace 1 with auth()->id()
public function index(Request $request)
{
    return $this->aiAnalysisService->index($request, auth()->id());
}

public function show($id)
{
    return $this->aiAnalysisService->show($id, auth()->id());
}
```

This means analyst@sentinel.dev and viewer@sentinel.dev both see admin's analyses. Fix before demo.

---

## AiAnalysis — Actual Request Shape

The original Day 3 doc showed wrong payload structure. The actual `AiAnalysisRequest` requires:

```php
// WRONG (what Day 3 originally said):
{ "prompt": "What is this event?" }

// CORRECT (what AiAnalysisRequest actually validates):
{
    "analysis_type": "threat_analysis",   // required, max 100
    "input": {
        "prompt": "What MITRE technique does this event map to?"  // required, min 10 chars
    },
    "security_event_id": 3,   // nullable, must exist in security_events
    "incident_id": null        // nullable, must exist in incidents
}
```

The `input` field is a JSON object with `prompt` inside it — not a top-level `prompt` field.

---

## AiAnalysis Result — Where the Output Lives

```php
// AiAnalysis DB columns:
input  = { "prompt": "What is..." }   // what was asked
result = { "text": "This is T1110..." } // what Ollama returned — stored as JSON object

// In AiAnalysisResource — how it's returned to frontend:
'result_text' => $this->result['text'] ?? null
// OR if result is null: 'result_text' => null
```

When reading `analysis.result_text` in JSX — that's a computed field from Resource, not a raw DB column.

---

## What ThreatDrawer Already Does (Don't Rebuild It)

`frontend/src/components/ThreatDrawer.jsx` is fully built. It handles all 3 types:

```
type="event"    → shows: severity, source host, IP, inferred MITRE techniques, timeline
type="incident" → shows: severity, description, IOCs, inferred MITRE, status timeline
type="analysis" → shows: AI result text (or pending/failed message), status timeline
```

MITRE inference is client-side from `event_type` + keyword matching in title/description.  
No backend call needed — it runs on data already loaded.

**How it's used:**
```jsx
// In any page:
const [drawer, setDrawer] = useState({ item: null, type: null })

// On row click:
setDrawer({ item: event, type: 'event' })

// In JSX:
<ThreatDrawer
  item={drawer.item}
  type={drawer.type}
  onClose={() => setDrawer({ item: null, type: null })}
  onNavigateAI={() => navigate('/ai-analysis')}
/>
```

ThreatDrawer uses `createPortal` → renders at `document.body` to escape overflow/z-index constraints.

---

---

# WHAT TO BUILD TODAY — 4 MISSING PAGES

---

## Missing Page 1 — IncidentDetail (`/incidents/:id`)

**Route to add in App.jsx:**
```jsx
<Route path="/incidents/:id" element={<P><IncidentDetail /></P>} />
```

**File:** `frontend/src/pages/IncidentDetail.jsx`

```jsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

export default function IncidentDetail() {
  const { id }             = useParams()
  const navigate           = useNavigate()
  const [incident, setIncident]   = useState(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [noteForm, setNoteForm] = useState({
    activity_type: 'log_review',
    notes: '',
    findings: '',
  })

  useEffect(() => {
    setLoading(true)
    api.get(`/api/incidents/${id}`)
      .then(r => setIncident(r.data.data))
      .catch(() => setError('Incident not found.'))
      .finally(() => setLoading(false))
  }, [id])

  const handleStatusChange = async (newStatus) => {
    try {
      const r = await api.put(`/api/incidents/${id}`, { status: newStatus })
      setIncident(r.data.data)
    } catch {
      alert('Failed to update status.')
    }
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!noteForm.notes.trim()) return
    setSubmitting(true)
    try {
      const r = await api.post(`/api/incidents/${id}/investigations`, noteForm)
      // Reload incident to get updated investigations list
      const updated = await api.get(`/api/incidents/${id}`)
      setIncident(updated.data.data)
      setNoteForm({ activity_type: 'log_review', notes: '', findings: '' })
    } catch {
      alert('Failed to add note.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Layout><div style={{ padding: 40, color: 'var(--text-secondary)' }}>Loading...</div></Layout>
  if (error)   return <Layout><div style={{ padding: 40, color: 'var(--sev-critical)' }}>{error}</div></Layout>
  if (!incident) return null

  const investigations = incident.investigations ?? []

  return (
    <Layout>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '28px 24px' }}>

        {/* Back */}
        <button onClick={() => navigate('/incidents')} style={backBtnStyle}>
          ← Back to Incidents
        </button>

        {/* Header Card */}
        <div className="dash-panel" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {incident.incident_number}
              </span>
              <h1 style={{ margin: '6px 0 10px', fontSize: 22, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                {incident.title}
              </h1>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <SeverityBadge level={incident.severity} />
                <span className={`inc-status inc-status--${incident.status}`}>● {incident.status}</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Detected: {incident.detected_at ? new Date(incident.detected_at).toLocaleString() : '—'}
                </span>
              </div>
            </div>

            {/* Status Action Buttons */}
            <div style={{ display: 'flex', gap: 8 }}>
              {incident.status === 'open' && (
                <button className="dash-btn dash-btn--warning" onClick={() => handleStatusChange('investigating')}>
                  🔍 Start Investigation
                </button>
              )}
              {incident.status === 'investigating' && (
                <button className="dash-btn dash-btn--success" onClick={() => handleStatusChange('resolved')}>
                  ✓ Mark Resolved
                </button>
              )}
              {incident.status === 'resolved' && (
                <span style={{ fontSize: 12, color: 'var(--success)', padding: '6px 12px', border: '1px solid var(--success)', borderRadius: 6 }}>
                  ✓ Resolved
                </span>
              )}
            </div>
          </div>

          {incident.description && (
            <p style={{ marginTop: 14, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {incident.description}
            </p>
          )}
        </div>

        {/* Investigation Timeline */}
        <div className="dash-panel" style={{ marginBottom: 20 }}>
          <h2 className="dash-panel-title">Investigation Timeline</h2>
          {investigations.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '16px 0' }}>
              No investigation notes yet. Add the first note below.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {investigations.map((inv, i) => (
                <div key={inv.id} style={timelineItemStyle(i === investigations.length - 1)}>
                  <div style={timelineDotStyle} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                        {inv.activity_type?.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {inv.investigator?.name ?? 'Analyst'} · {new Date(inv.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>{inv.notes}</p>
                    {inv.findings && (
                      <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        Findings: {inv.findings}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Note Form */}
        <div className="dash-panel">
          <h2 className="dash-panel-title">Add Investigation Note</h2>
          <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle}>Activity Type</label>
              <select
                value={noteForm.activity_type}
                onChange={e => setNoteForm(p => ({ ...p, activity_type: e.target.value }))}
                style={inputStyle}
              >
                <option value="log_review">Log Review</option>
                <option value="network_analysis">Network Analysis</option>
                <option value="malware_analysis">Malware Analysis</option>
                <option value="user_interview">User Interview</option>
                <option value="system_forensics">System Forensics</option>
                <option value="remediation">Remediation</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Investigation Notes *</label>
              <textarea
                value={noteForm.notes}
                onChange={e => setNoteForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="What did you find / do?"
                rows={4}
                style={{ ...inputStyle, resize: 'vertical' }}
                required
              />
            </div>
            <div>
              <label style={labelStyle}>Findings (optional)</label>
              <textarea
                value={noteForm.findings}
                onChange={e => setNoteForm(p => ({ ...p, findings: e.target.value }))}
                placeholder="Conclusions or evidence found..."
                rows={2}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <button type="submit" className="dash-btn dash-btn--primary" disabled={submitting}>
              {submitting ? 'Adding...' : '+ Add Note'}
            </button>
          </form>
        </div>

      </div>
    </Layout>
  )
}

// ── Styles ───────────────────────────────────────────────────────────
const backBtnStyle = {
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  padding: '6px 14px',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: 13,
  marginBottom: 20,
}

const labelStyle = {
  display: 'block',
  fontSize: 11,
  color: 'var(--text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  marginBottom: 6,
  fontWeight: 600,
}

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  background: 'var(--input-bg, rgba(255,255,255,0.05))',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-primary)',
  fontSize: 13,
  boxSizing: 'border-box',
}

function timelineItemStyle(isLast) {
  return {
    display: 'flex',
    gap: 14,
    paddingBottom: isLast ? 0 : 20,
    position: 'relative',
    paddingLeft: 4,
  }
}

const timelineDotStyle = {
  width: 10,
  height: 10,
  borderRadius: '50%',
  background: 'var(--accent)',
  flexShrink: 0,
  marginTop: 4,
}
```

---

## Missing Page 2 — AuditLogs (`/audit-logs`)

**Route to add in App.jsx:**
```jsx
<Route path="/audit-logs" element={<P><AuditLogs /></P>} />
```

**File:** `frontend/src/pages/AuditLogs.jsx`

```jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'

const ACTION_COLORS = {
  created: { bg: '#14532d', color: '#86efac', border: '#166534' },
  updated: { bg: '#713f12', color: '#fde68a', border: '#854d0e' },
  deleted: { bg: '#7f1d1d', color: '#fca5a5', border: '#991b1b' },
}

function ActionChip({ action }) {
  const s = ACTION_COLORS[action] ?? { bg: '#1e293b', color: '#94a3b8', border: '#334155' }
  return (
    <span style={{
      padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      textTransform: 'uppercase', letterSpacing: '0.07em',
    }}>
      {action}
    </span>
  )
}

function DiffCell({ old: oldVal, next: newVal }) {
  if (!oldVal && !newVal) return <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>—</span>
  const oldStr = oldVal ? JSON.stringify(oldVal) : '(none)'
  const newStr = newVal ? JSON.stringify(newVal) : '(none)'
  if (!oldVal) return <span style={{ color: '#86efac', fontSize: 11 }}>{newStr.slice(0, 80)}</span>
  if (!newVal) return <span style={{ color: '#fca5a5', fontSize: 11 }}>{oldStr.slice(0, 80)}</span>
  return (
    <span style={{ fontSize: 11 }}>
      <span style={{ color: '#fca5a5' }}>{oldStr.slice(0, 40)}</span>
      <span style={{ color: 'var(--text-secondary)', margin: '0 4px' }}>→</span>
      <span style={{ color: '#86efac' }}>{newStr.slice(0, 40)}</span>
    </span>
  )
}

export default function AuditLogs() {
  const [logs, setLogs]       = useState([])
  const [meta, setMeta]       = useState(null)
  const [page, setPage]       = useState(1)
  const [loading, setLoading] = useState(true)
  const [filterAction, setFilterAction] = useState('')
  const [filterModel,  setFilterModel]  = useState('')

  const fetchLogs = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (filterAction) params.set('action', filterAction)
    if (filterModel)  params.set('model', filterModel)
    api.get(`/api/audit-logs?${params}`)
      .then(r => {
        setLogs(r.data.data)
        setMeta(r.data.meta)
      })
      .finally(() => setLoading(false))
  }, [page, filterAction, filterModel])

  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { setPage(1) }, [filterAction, filterModel])

  return (
    <Layout>
      <div style={{ padding: '28px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 20, color: 'var(--text-primary)' }}>Audit Trail</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            <select value={filterAction} onChange={e => setFilterAction(e.target.value)} style={selectStyle}>
              <option value="">All Actions</option>
              <option value="created">Created</option>
              <option value="updated">Updated</option>
              <option value="deleted">Deleted</option>
            </select>
            <select value={filterModel} onChange={e => setFilterModel(e.target.value)} style={selectStyle}>
              <option value="">All Models</option>
              <option value="Incident">Incident</option>
              <option value="SecurityEvent">Security Event</option>
              <option value="Investigation">Investigation</option>
            </select>
          </div>
        </div>

        <div className="dash-panel">
          {loading ? (
            <p style={{ color: 'var(--text-secondary)', padding: '20px 0', fontSize: 13 }}>Loading audit trail...</p>
          ) : logs.length === 0 ? (
            <p className="dash-table-empty">No audit log entries found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr>
                    {['When', 'User', 'Action', 'Model', 'ID', 'Changes', 'IP'].map(h => (
                      <th key={h} style={thStyle}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={tdStyle}>{new Date(log.created_at).toLocaleString()}</td>
                      <td style={tdStyle}>{log.user ?? 'System'}</td>
                      <td style={tdStyle}><ActionChip action={log.action} /></td>
                      <td style={tdStyle}>{log.model ?? '—'}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-secondary)' }}>#{log.model_id}</td>
                      <td style={tdStyle}>
                        <DiffCell old={log.old_values} next={log.new_values} />
                      </td>
                      <td style={{ ...tdStyle, color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: 11 }}>
                        {log.ip_address ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 16 }}>
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={pageBtnStyle(page <= 1)}>← Prev</button>
              <span style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button disabled={page >= meta.last_page} onClick={() => setPage(p => p + 1)} style={pageBtnStyle(page >= meta.last_page)}>Next →</button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

const selectStyle = {
  padding: '7px 10px', background: 'var(--glass-bg)',
  border: '1px solid var(--border)', borderRadius: 6,
  color: 'var(--text-primary)', fontSize: 12,
}
const thStyle = {
  textAlign: 'left', padding: '10px 12px', fontSize: 10, fontWeight: 700,
  color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em',
  borderBottom: '1px solid var(--border)',
}
const tdStyle = { padding: '10px 12px', color: 'var(--text-primary)', verticalAlign: 'top' }
const pageBtnStyle = (disabled) => ({
  padding: '6px 14px', fontSize: 12, cursor: disabled ? 'default' : 'pointer',
  opacity: disabled ? 0.4 : 1, background: 'transparent',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)',
})
```

---

## Missing Page 3 — Vulnerabilities (`/vulnerabilities`)

**Route to add in App.jsx:**
```jsx
<Route path="/vulnerabilities" element={<P><Vulnerabilities /></P>} />
```

**File:** `frontend/src/pages/Vulnerabilities.jsx`

```jsx
import { useState, useEffect } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const CVSS_COLOR = (score) => {
  if (score >= 9.0) return '#ef4444'   // critical
  if (score >= 7.0) return '#f97316'   // high
  if (score >= 4.0) return '#f59e0b'   // medium
  return '#34d399'                      // low
}

export default function Vulnerabilities() {
  const [vulns, setVulns]     = useState([])
  const [meta, setMeta]       = useState(null)
  const [page, setPage]       = useState(1)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [filterSeverity, setFilterSeverity] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (filterSeverity) params.set('severity', filterSeverity)
    api.get(`/api/vulnerabilities?${params}`)
      .then(r => {
        setVulns(r.data.data)
        setMeta(r.data.meta)
      })
      .finally(() => setLoading(false))
  }, [page, filterSeverity])

  const toggle = (id) => setExpanded(prev => prev === id ? null : id)

  return (
    <Layout>
      <div style={{ padding: '28px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 20, color: 'var(--text-primary)' }}>Vulnerabilities</h1>
          <select value={filterSeverity} onChange={e => { setFilterSeverity(e.target.value); setPage(1) }} style={selectStyle}>
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="dash-panel">
          {loading ? (
            <p style={{ color: 'var(--text-secondary)', padding: '20px 0', fontSize: 13 }}>Loading CVE data...</p>
          ) : vulns.length === 0 ? (
            <p className="dash-table-empty">No vulnerabilities found.</p>
          ) : (
            vulns.map(vuln => (
              <div key={vuln.id} style={{ borderBottom: '1px solid var(--border)' }}>
                {/* Row header — click to expand */}
                <div
                  onClick={() => toggle(vuln.id)}
                  style={{ display: 'flex', gap: 14, padding: '14px 0', cursor: 'pointer', alignItems: 'center' }}
                >
                  <span style={{
                    fontSize: 13, fontWeight: 700, fontFamily: 'monospace',
                    color: CVSS_COLOR(vuln.cvss_score), minWidth: 80, flexShrink: 0,
                  }}>
                    {vuln.cvss_score?.toFixed(1)}
                  </span>
                  <SeverityBadge level={vuln.severity} />
                  <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--accent)', minWidth: 160, flexShrink: 0 }}>
                    {vuln.cve_id}
                  </span>
                  <span style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)' }}>
                    {vuln.title}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>
                    {vuln.affected_product} {vuln.affected_version}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 14, flexShrink: 0 }}>
                    {expanded === vuln.id ? '▲' : '▼'}
                  </span>
                </div>

                {/* Expanded detail */}
                {expanded === vuln.id && (
                  <div style={{ padding: '0 0 18px 94px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {vuln.description}
                    </p>
                    {vuln.remediation && (
                      <div style={{ background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 6, padding: '10px 14px' }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                          Remediation
                        </span>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                          {vuln.remediation}
                        </p>
                      </div>
                    )}
                    {vuln.published_at && (
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        Published: {vuln.published_at}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {meta && meta.last_page > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 16 }}>
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={pageBtnStyle(page <= 1)}>← Prev</button>
              <span style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
                {meta.current_page} / {meta.last_page}
              </span>
              <button disabled={page >= meta.last_page} onClick={() => setPage(p => p + 1)} style={pageBtnStyle(page >= meta.last_page)}>Next →</button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

const selectStyle = {
  padding: '7px 10px', background: 'var(--glass-bg)',
  border: '1px solid var(--border)', borderRadius: 6,
  color: 'var(--text-primary)', fontSize: 12,
}
const pageBtnStyle = (disabled) => ({
  padding: '6px 14px', fontSize: 12, cursor: disabled ? 'default' : 'pointer',
  opacity: disabled ? 0.4 : 1, background: 'transparent',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)',
})
```

---

## Missing Page 4 — Checklist (`/checklist`)

**Route to add in App.jsx:**
```jsx
<Route path="/checklist" element={<P><Checklist /></P>} />
```

**File:** `frontend/src/pages/Checklist.jsx`

```jsx
import { useState, useEffect } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

export default function Checklist() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    api.get('/api/checklists')
      .then(r => setItems(r.data.data))
      .finally(() => setLoading(false))
  }, [])

  // Group by category
  const grouped = items.reduce((acc, item) => {
    const cat = item.category ?? 'General'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  return (
    <Layout>
      <div style={{ padding: '28px 24px' }}>
        <h1 style={{ margin: '0 0 20px', fontSize: 20, color: 'var(--text-primary)' }}>Security Checklist</h1>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Loading checklist...</p>
        ) : (
          Object.entries(grouped).map(([category, categoryItems]) => (
            <div key={category} style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 10px' }}>
                {category}
              </h2>
              <div className="dash-panel" style={{ padding: 0, overflow: 'hidden' }}>
                {categoryItems.map((item, i) => (
                  <div key={item.id} style={{ borderBottom: i < categoryItems.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <div
                      onClick={() => setExpanded(prev => prev === item.id ? null : item.id)}
                      style={{ display: 'flex', gap: 12, padding: '13px 20px', cursor: 'pointer', alignItems: 'center' }}
                    >
                      <SeverityBadge level={item.severity} />
                      <span style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>
                        {item.title}
                      </span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        {expanded === item.id ? '▲' : '▼'}
                      </span>
                    </div>

                    {expanded === item.id && (
                      <div style={{ padding: '0 20px 16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {item.description && (
                          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                            {item.description}
                          </p>
                        )}
                        {item.guidance && (
                          <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 6, padding: '10px 14px' }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                              How to Apply
                            </span>
                            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                              {item.guidance}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  )
}
```

---

## Sidebar + App.jsx Updates

### Sidebar.jsx — Add 3 missing nav links

The current Sidebar has only 4 links: Dashboard, Security Events, Incidents, AI Analysis.  
Need to add: Vulnerabilities, Checklist, Audit Trail.

Find the `links` array in `frontend/src/components/Sidebar.jsx` and add the 3 missing entries:

```jsx
// Current (4 links):
// Dashboard, Security Events, Incidents, AI Analysis

// Add these 3:
{ to: '/vulnerabilities', label: 'Vulnerabilities',  icon: '🛡' },
{ to: '/checklist',       label: 'Checklist',         icon: '✓' },
{ to: '/audit-logs',      label: 'Audit Trail',       icon: '◎' },
```

> The exact position depends on current Sidebar implementation. Add after Incidents, before AI Analysis — that keeps security items grouped.

### App.jsx — Add 4 missing routes

Find the `<Routes>` block in `frontend/src/App.jsx`. Currently missing:

```jsx
// ADD these 4 routes inside the protected section:
<Route path="/incidents/:id"   element={<P><IncidentDetail /></P>} />
<Route path="/vulnerabilities" element={<P><Vulnerabilities /></P>} />
<Route path="/checklist"       element={<P><Checklist /></P>} />
<Route path="/audit-logs"      element={<P><AuditLogs /></P>} />
```

Also add the imports at the top:
```jsx
import IncidentDetail  from './pages/IncidentDetail'
import Vulnerabilities from './pages/Vulnerabilities'
import Checklist       from './pages/Checklist'
import AuditLogs       from './pages/AuditLogs'
```

### Incidents.jsx — Make incident_number clickable

The Incidents table currently has action buttons (Investigate/Resolve) but clicking the incident_number does not navigate to the detail page. Add `useNavigate`:

```jsx
import { useNavigate } from 'react-router-dom'

// Inside component:
const navigate = useNavigate()

// In the table row for incident_number cell:
<td
  style={{ cursor: 'pointer', color: 'var(--accent)', fontFamily: 'monospace' }}
  onClick={() => navigate(`/incidents/${incident.id}`)}
>
  {incident.incident_number}
</td>
```

---

## Roles + Permissions System (Schema Exists — Not Wired Yet)

4 tables exist in the DB: `roles`, `permissions`, `role_user`, `permission_role`.  
Seeded with 3 roles: `admin`, `analyst`, `viewer`.  
Not enforced anywhere in controllers yet.

**MVP decision:** Skip enforcement for MVP. All authenticated users have full access.  
**Phase 2:** Add `Gate::define()` or Spatie Laravel-Permission for route-level RBAC.

```php
// Phase 2 — Example Gate-based authorization
Route::middleware(['auth:sanctum', 'can:manage-incidents'])->group(function () {
    Route::put('/incidents/{incident}', ...);
    Route::post('/incidents', ...);
});

// Or policy-based:
$this->authorize('update', $incident);
```

---

## Labs + AutomationRuns (Schema Exists — Phase 2 Feature)

Migrations exist for `labs` and `automation_runs`. No controllers, no frontend.

**What they're for:**  
- `labs` = training scenarios (e.g., "Simulate a brute force attack")  
- `automation_runs` = records of running a lab scenario or automated remediation script

**Phase 2 plan:**  
1. `LabController` with `index` / `show` / `run`  
2. `AutomationService` that queues a job to run the lab scenario  
3. Frontend: Labs page with scenario cards + run button + live progress  

This is the "hands-on training" feature that makes SentinelForge more than just a dashboard.

---

## Full Security Decision Log

| Decision | Chosen Approach | Why |
|----------|-----------------|-----|
| Auth mechanism | Sanctum SPA (session) + Personal Access Token | Session for browser, Bearer token for agent exe — same middleware handles both |
| Token storage | HttpOnly session cookie (browser), encrypted file (agent) | HttpOnly = XSS-proof; DPAPI encryption for agent token at rest |
| CSRF protection | XSRF-TOKEN cookie + Axios auto-header | Laravel default; works automatically with Axios `withCredentials: true` |
| Bulk agent insert | `DB::table()->insert()` bypassing Eloquent | Skips observers → no 100 audit logs per batch. 1 log for the batch itself |
| Audit log | Polymorphic observer pattern | One table covers all models. Observer fires automatically — zero controller code change |
| Audit log — no DELETE | Read-only API endpoint | Evidence tampering prevention. Incidents/events/audits are never deleted |
| Incident numbering | `INC-00001` auto-increment in service | Human-readable in reports/emails; doesn't leak count like a raw integer ID |
| AI processing | Queue job, 3 retries, 180s timeout | Ollama takes 10-60s. Sync HTTP would timeout. Queue = async + retry on failure |
| Event bulk insert | Max 500/request, `max:500` validation | Prevents single request DoS-ing the DB. 500 × 1KB = 500KB max payload |
| Controller pattern | Thin controller → Service → Model | Services are testable, reusable across CLI/jobs/API. Controllers stay at 1 responsibility |
| Form validation | FormRequest classes (not inline in controller) | Separation of concerns. Validation classes are independently testable |
| occured_at typo | Kept as-is | Column exists in production DB. Fixing requires risky data migration. Consistency > correctness here |
| Expandable rows | Vuln + Checklist = expand-in-place; Incidents = full detail page | Reference data = no interaction depth needed. Incidents = complex state (timeline, notes, status) |
| `class_basename()` | In AuditLogResource | Strips PHP namespace from `auditable_type`. UI shows `Incident` not `App\Models\Incident` |
| createPortal | ThreatDrawer + future modals | Escapes CSS overflow/z-index from parent components. Renders at document.body |

---

## End-to-End Test — All 9 Flows

```
Prerequisites:
  php artisan migrate:fresh --seed
  php artisan serve --port=8000
  php artisan queue:work
  ollama serve (optional — for live AI)
  cd frontend && npm run dev
  Open: http://localhost:5173

FLOW 1 — Auth
  Open http://localhost:5173 → redirects to /login
  Login: analyst@sentinel.dev / password
  → /dashboard loads, all 6 stat cards show numbers
  → Sidebar: 7 nav links visible

FLOW 2 — Security Events
  Click "Security Events" → 15 events (page 1)
  Filter severity → critical events only
  Click any row → ThreatDrawer slides from right
  ThreatDrawer: MITRE techniques inferred from event_type
  Close drawer: backdrop click or ✕

FLOW 3 — Incidents (list + create)
  Click "Incidents" → 5 seeded incidents
  Click "+ New" → fill form → submit → new incident in list
  Click INC-00001 (incident_number) → navigates to /incidents/1

FLOW 4 — Incident Detail
  Title shows "Brute Force Attack on Administrator Account"
  2 investigation notes in timeline
  Click "Start Investigation" → status badge changes to investigating
  Add note: activity_type=log_review, notes="Testing timeline"
  → Note appears at bottom of timeline

FLOW 5 — Vulnerabilities
  6 CVEs sorted by CVSS score descending
  CVE-2021-44228 (Log4Shell, CVSS 10.0) at top
  Click any row → expands: description + remediation
  Filter: critical → only CVSS 9.0+

FLOW 6 — Checklist
  10 items grouped by category
  Click any item → guidance text expands

FLOW 7 — AI Analysis
  4 seeded analyses (2 completed, 1 failed, 1 pending)
  Enter prompt → Analyze → status=pending
  Wait 20-60s (with queue:work + ollama) → completed
  ThreatDrawer on completed item → shows result_text

FLOW 8 — Audit Trail
  8 seeded entries, newest first
  Filter: action=updated → only updates
  DiffCell shows old → new values in red/green

FLOW 9 — Logout
  Click Logout → /login
  Navigate to /dashboard manually → back to /login ✓
```

---

## FSD Roadmap — Phase 2 and Beyond

```
PHASE 2 — Detection + Real Product
─────────────────────────────────────────────────────────────
  Detection Rules Engine:
    - detection_rules table: event_type, threshold, window_seconds, severity, action
    - RuleEngine service: runs after each agent batch
    - Auto-create Incidents when threshold exceeded
    - Examples:
        5 failed_login from same IP in 60s → critical incident
        1 lsass_access event → critical incident immediately
        100 file_rename in 30s → critical (ransomware pattern)

  Client Agent EXE:
    - Python reading Windows Event Log (win32evtlog)
    - Runs as Windows Service (pywin32)
    - Sends to POST /api/agent/events/bulk every 30s
    - Bearer token stored encrypted via DPAPI
    - Installer: Inno Setup (.exe)

  Real-time Push:
    - Laravel Reverb (WebSocket)
    - Browser notification on critical incident
    - Email via Laravel Mail

  RBAC Enforcement:
    - admin = full access
    - analyst = read + create incidents/notes + run AI
    - viewer = read-only
    - Use existing roles/permissions schema

  Labs + Training:
    - LabController (index, show, run)
    - AutomationService queues lab execution job
    - Frontend: Labs page with scenario cards

  Threat Intelligence:
    - IP check vs AbuseIPDB (free tier API)
    - Auto-elevate severity if IP is flagged
    - CrowdSec community feed integration

PHASE 3 — Scale + Compliance
─────────────────────────────────────────────────────────────
  Multi-tenancy:
    - organizations table
    - All queries scoped to organization_id
    - Per-org Ollama model config

  PDF Reports:
    - Weekly auto-generated (scheduler)
    - Incident report with MITRE mapping
    - Checklist completion status
    - Used for cyber insurance

  UEBA (User Behavior Analytics):
    - UserBaseline table (normal login hours, known IPs)
    - Score each event against baseline
    - Alert on anomalous behavior

  mTLS for Agent:
    - Client certificate on each agent machine
    - Mutual TLS authentication (not just Bearer token)
    - Revoke by revoking cert, not just deleting token

  Hardening:
    - Rate limit agent ingest per token
    - HMAC-SHA256 request signing on agent
    - IP allowlist per token (registered IP must match)
    - Webhook alerts to Slack/PagerDuty
```

---

## Quick Reference — All API Endpoints

```
PUBLIC:
  POST /api/register
  POST /api/login

AUTH REQUIRED (session OR Bearer token):
  GET  /api/user
  POST /api/logout

  GET  /api/dashboard/stats

  GET  /api/security-events            ?severity= &event_type= &per_page=
  POST /api/security-events
  GET  /api/security-events/{id}

  GET  /api/incidents                  ?status= &severity=
  POST /api/incidents
  GET  /api/incidents/{id}             → includes investigations[]
  PUT  /api/incidents/{id}

  GET  /api/incidents/{id}/investigations
  POST /api/incidents/{id}/investigations
  GET  /api/investigations/{id}

  GET  /api/ai-analyses                ?per_page=
  POST /api/ai-analyses                body: {analysis_type, input:{prompt}, security_event_id?, incident_id?}
  GET  /api/ai-analyses/{id}

  GET  /api/audit-logs                 ?action= &model=
  GET  /api/vulnerabilities            ?severity=
  GET  /api/vulnerabilities/{id}
  GET  /api/checklists

  POST /api/agent/register             body: {machine_name, machine_ip}
  POST /api/agent/events/bulk          body: {events:[...]} — Bearer token auth
```

---

*Day 3 = 4 missing pages built + Sidebar/App.jsx wired + AiAnalysisController bug fixed = MVP complete.*  
*Run all 9 E2E flows. If all pass: MVP is shippable.*
