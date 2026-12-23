# SentinelForge — Frontend Testing & Deep Understanding
**Stack:** React 18 + Vite · React Router v6 · Axios · CSS Custom Properties  
**Pattern:** Page → Component → API (axios instance) → Context (Auth)  
**All 9 Pages:** Auth, Dashboard, Security Events, Incidents, Incident Detail, AI Analysis, Audit Logs, Vulnerabilities, Checklist

---

## Start Frontend

```bash
cd frontend
npm install
npm run dev        # → http://localhost:5173

# Check for type errors (TypeScript/JSX)
npm run build      # Vite build — 0 errors required

# Lint
npm run lint
```

---

## Component & File Architecture

```
frontend/src/
├── api/
│   └── axios.js              Global Axios instance: baseURL, withCredentials, XSRF header
├── context/
│   └── AuthContext.jsx       Auth state: user, loading, login(), logout(), isAuthenticated
├── components/
│   ├── Layout.jsx            Sidebar + main content wrapper
│   ├── Sidebar.jsx           Nav links, logo, theme toggle
│   ├── SeverityBadge.jsx     Colored pill: critical/high/medium/low
│   ├── ThreatDrawer.jsx      Slide-in panel (3 types: event, incident, analysis)
│   ├── PageLoader.jsx        TableRowsSkel, CardsSkel — reusable skeleton loaders
│   └── RiskGauge.jsx         SVG arc speedometer — renders risk score 0–100
├── hooks/
│   └── usePolling.js         Calls fn every N ms if enabled — used for AI analysis polling
├── pages/
│   ├── Login.jsx             Auth form
│   ├── Dashboard.jsx         Stats overview + live events table
│   ├── SecurityEvents.jsx    Event table + filters + ThreatDrawer
│   ├── Incidents.jsx         Incident list + inline status change
│   ├── IncidentDetail.jsx    Single incident: status steps + 2-col layout + timeline
│   ├── AiAnalysis.jsx        Type cards + prompt form + polling + history
│   ├── AuditLogs.jsx         Audit trail table + date range pills
│   ├── Vulnerabilities.jsx   CVE table + expandable rows + CVSS filter
│   └── Checklist.jsx         Security checklist with toggle completion
├── styles/
│   ├── dashboard.css         Main stylesheet — all custom CSS classes
│   └── index.css             Base reset + CSS variables (--bg, --surface, --accent, etc.)
└── App.jsx                   Router + ProtectedRoute + AuthProvider
```

---

## Auth Flow — How It Works End-to-End

```
1. App.jsx wraps everything in <AuthProvider>
   AuthProvider:
     - On mount: GET /api/user (with cookies)
     - 200 → user set → isAuthenticated=true
     - 401 → user=null → isAuthenticated=false
     - loading=true during this check

2. App.jsx routes:
   / → <ProtectedRoute> → <Dashboard>
   /login → <Login>
   All other routes → <ProtectedRoute> wrapping the page component

3. ProtectedRoute:
   - Reads { isAuthenticated, loading } from AuthContext
   - loading=true → show spinner (don't redirect yet)
   - isAuthenticated=false → <Navigate to="/login" />
   - isAuthenticated=true → render children

4. Login form:
   - GET /sanctum/csrf-cookie first (sets XSRF-TOKEN cookie)
   - POST /api/login with credentials
   - 200 → setUser(res.data.user) → navigate('/')
   - 422 → show field errors

5. All page API calls:
   - Axios instance sends cookies + XSRF-TOKEN automatically
   - 401 on any call → interceptor clears user → redirect to /login
```

---

## Page 1 — Login.jsx

### What to Test

| Test | Steps | Expected |
|------|-------|----------|
| Valid login | Enter `analyst@sentinel.dev` / `password` | Redirect to `/` → Dashboard |
| Wrong password | Enter wrong password | Error message below form |
| Empty fields | Submit empty form | Field validation errors or API 422 |
| Throttle | 6 failed attempts same IP | 6th = "Too many attempts" error |
| Already logged in | Navigate to `/login` | Redirect to `/` |
| Session persists | Login, close tab, reopen | Still logged in (cookie survives tab close) |
| Logout | Click logout in sidebar | Redirect to `/login`, session cleared |

### React Concepts

**Why `GET /sanctum/csrf-cookie` before login POST?**  
Laravel requires `X-XSRF-TOKEN` header on all POST/PUT/DELETE. This GET sets the `XSRF-TOKEN` cookie. Axios reads it via `withXSRFToken: true` and auto-sends the header. Without this call → every POST returns `419 Page Expired`.

**Controlled input pattern:**
```jsx
const [email, setEmail] = useState('')
<input value={email} onChange={e => setEmail(e.target.value)} />
// value is single-source-of-truth. The DOM input reflects state, not vice versa.
```

**Security:** No form values stored in localStorage. No password logging in console. `type="password"` prevents browser-level plain text display.

---

## Page 2 — Dashboard.jsx

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/dashboard/stats` on load | Stat cards show real counts |
| Stat cards while loading | Skeleton animation (`.sec-stat-skeleton`) |
| `GET /api/security-events?per_page=10` | Live events table populated |
| Auto-refresh (30s interval) | Table data updates without manual refresh |
| Theme toggle (moon/sun icon) | Full page theme switches dark ↔ light |
| `<RiskGauge>` renders | SVG arc speedometer visible in gauge card |
| Click event row in table | ThreatDrawer slides in from right |
| Close drawer (X or overlay click) | Drawer closes, page interactive again |
| Responsive at 1200px | Layout adjusts, no horizontal overflow |

### Key Component — ThreatDrawer

```jsx
// ThreatDrawer renders using createPortal:
createPortal(<div className="sf-drawer-overlay">{content}</div>, document.body)
```

**Why `createPortal`?**  
Drawer is defined deep inside a component tree where parents have `overflow: hidden` or low z-index. `createPortal` renders it at `document.body` — bypasses all CSS constraints. Without it: drawer gets clipped by parent overflow, z-index doesn't stack above sidebar, appears broken.

Three drawer types: `type='event'` (security event details), `type='incident'` (incident details + link to detail page), `type='analysis'` (AI analysis result + status).

### React Concepts

**`useCallback` for stable references:**
```jsx
const fetchStats = useCallback(() => {
  api.get('/api/dashboard/stats').then(...)
}, []) // empty deps = stable reference

useEffect(() => {
  fetchStats()
  const id = setInterval(fetchStats, 30_000)
  return () => clearInterval(id) // cleanup on unmount
}, [fetchStats])
```
Without `useCallback`: `fetchStats` gets a new reference on every render → `useEffect` sees a new dependency → `setInterval` creates a new interval every render → memory leak.

**`useRef` for interval IDs:**
```jsx
const intervalRef = useRef(null)
intervalRef.current = setInterval(fn, 30000)
// useRef value survives re-renders without triggering them
// clearInterval(intervalRef.current) in cleanup
```

**CSS Custom Properties for theming:**
```css
:root[data-theme="dark"]  { --bg: #0a0f1e; --surface: #0f172a; --text-primary: #f1f5f9 }
:root[data-theme="light"] { --bg: #f8fafc; --surface: #ffffff; --text-primary: #0f172a }
```
Toggle: `document.documentElement.setAttribute('data-theme', newTheme)`. All components use `var(--bg)` etc. — zero component-level changes needed to switch theme.

---

## Page 3 — SecurityEvents.jsx

### What to Test

| Test | Expected |
|------|----------|
| Cold load | Severity pills present, table loading skeleton |
| Stats null during load | Event-type dropdown shows "Loading types..." (not empty) |
| Stats arrive | Dropdown shows event types with counts |
| `?severity=critical` pill | Table re-fetches filtered data |
| `?event_type=failed_login` dropdown | Filtered by event type |
| Both filters active | Both passed to API, table updated |
| Clear filters | "Clear" button appears, resets all filters |
| Click row | ThreatDrawer opens with event details |
| Pagination | Next/prev works, page number updates |
| 30s auto-refresh | Table data refreshes while filters held |

### Cold Load Fix

```jsx
// BAD — dropdown empty on first render if stats not loaded yet
{eventTypes.map(t => <option key={t} value={t}>{t}</option>)}

// GOOD — show loading state while stats is null
{!stats
  ? <option disabled value="">Loading types...</option>
  : eventTypes.map(t => (
      <option key={t} value={t}>
        {t} ({(stats.event_types[t] ?? 0).toLocaleString()})
      </option>
    ))
}
```

Event types and counts arrive embedded in the index response (`response.stats.event_types`). They're available in one request — the dropdown is only empty during the initial load ms.

### React Concepts

**`useEffect` dependencies — why they matter:**
```jsx
useEffect(() => { fetchEvents() }, [fetchEvents])
// If fetchEvents is defined WITHOUT useCallback, it's recreated every render
// → this effect fires on every render → infinite loop
// Solution: wrap fetchEvents in useCallback with its actual dependencies
```

**Derived state over redundant state:**
```jsx
// Don't store eventTypes separately if it's computable from stats
const eventTypes = stats ? Object.keys(stats.event_types) : []
// This is computed on every render from stats — no separate state, no sync bug
```

---

## Page 4 — Incidents.jsx

### What to Test

| Test | Expected |
|------|----------|
| Table loads | Incidents shown, stats embedded |
| `?status=open` filter | Only open incidents |
| `?severity=critical` filter | Only critical incidents |
| Inline status chip click (open→investigating) | Status updates immediately (optimistic UI) |
| API call succeeds | Chip stays updated |
| API call fails | Chip reverts to previous state |
| "New Incident" button | Create modal opens |
| Submit valid incident | Table refreshes with new incident |
| Submit empty title | Validation error shown inline |
| Click incident row | Navigate to `/incidents/{id}` |

### Optimistic UI Pattern

```jsx
const handleStatusChange = async (inc, newStatus) => {
  // 1. Update local state immediately (feels instant)
  setIncidents(prev => prev.map(i =>
    i.id === inc.id ? { ...i, status: newStatus } : i
  ))

  try {
    // 2. Actually save to backend
    await api.put(`/api/incidents/${inc.id}`, { status: newStatus })
  } catch {
    // 3. Revert on failure (network error, 422, 500)
    setIncidents(prev => prev.map(i =>
      i.id === inc.id ? { ...i, status: inc.status } : i
    ))
  }
}
```
Why: Eliminating the perceived latency between click and UI feedback is the most impactful UX improvement. The revert-on-failure pattern ensures correctness — the UI only stays in the new state if the API confirms it.

### React Concepts

**Why not use `key={index}` for list items?**  
React uses `key` to track which item is which across re-renders. `key={index}` = key doesn't change when items reorder. Item order changes (new incident inserted at top) → React reuses wrong DOM nodes → stale state in those nodes. Use `key={inc.id}` — stable identifier that moves with the item.

---

## Page 5 — IncidentDetail.jsx

### What to Test

| Test | Expected |
|------|----------|
| `/incidents/{id}` on load | DetailSkeleton shows (skeleton wave animation) |
| Data arrives | 3-step status progress bar renders |
| Status = `open` | Step 1 circle lit, steps 2+3 grey |
| Status = `investigating` | Steps 1+2 lit, connector 1-2 lit, step 3 grey |
| Status = `resolved` | All steps lit, all connectors lit |
| Meta sidebar | Shows reporter, assignee, severity, detected_at, resolved_at |
| Investigations timeline | Each entry: colored dot + activity type + notes |
| "Add Investigation Note" form | Submits, appends to timeline without full reload |
| `/incidents/999` | 404 message, not crash |

### Skeleton Loader

```jsx
function DetailSkeleton() {
  return (
    <Layout>
      <div className="inc-detail-skel">
        <span className="sf-skel" style={{ height: 72, borderRadius: 10 }} />
        <span className="sf-skel" style={{ height: 110, borderRadius: 10 }} />
        <span className="sf-skel" style={{ height: 220, borderRadius: 10 }} />
      </div>
    </Layout>
  )
}
// sf-skel class = shimmer wave animation via CSS @keyframes
// Shows proportional shapes of the content to load — avoids jarring layout shift
```

### Status Progress Bar

```jsx
const STATUS_STEPS = [
  { key: 'open',          label: 'Open',          icon: '!' },
  { key: 'investigating', label: 'Investigating',  icon: '◎' },
  { key: 'resolved',      label: 'Resolved',       icon: '✓' },
]

const stepIdx = STATUS_STEPS.findIndex(s => s.key === incident?.status)

// In JSX:
{STATUS_STEPS.map((step, i) => (
  <div key={step.key} className="inc-step-wrap">
    <div className={`inc-step-circle ${i <= stepIdx ? 'inc-step--done' : i === stepIdx + 1 ? 'inc-step--active' : ''}`}>
      {step.icon}
    </div>
    <div className="inc-step-label">{step.label}</div>
    {i < STATUS_STEPS.length - 1 && (
      <div className={`inc-step-connector${i < stepIdx ? ' inc-step-connector--done' : ''}`} />
    )}
  </div>
))}
```

### 2-Column Layout

```css
.inc-detail-grid { display: grid; grid-template-columns: 1fr 280px; gap: 24px; }
/* Left: investigation timeline. Right: meta sidebar with incident metadata */
/* @media (max-width: 900px) { grid-template-columns: 1fr; } — stacks on mobile */
```

---

## Page 6 — AiAnalysis.jsx

### What to Test

| Test | Expected |
|------|----------|
| Analysis type cards (5) | Click switches active card + prompt clears |
| Quick-start chips | Click inserts prompt text, textarea focused |
| Incident reference chips | 6 recent incidents show as chips |
| Chip click | Appends `[INC-00001: Title]` to prompt |
| Submit with empty prompt | Button disabled, no request sent |
| Submit with < 10 chars | Button disabled |
| Valid submit | Status=pending response, polling starts |
| Poll animation | 3-dot thinking animation while polling |
| Analysis completes | Result panel renders with AI response text |
| Analysis fails (Ollama down) | Error message shown in result panel |
| Character counter | Shows N/1000, turns red at >900 |
| History section | Previous analyses listed, expandable |
| Copy button | Copies result to clipboard |

### Polling Pattern

```jsx
usePolling(
  () => {
    if (!pollingId) return
    api.get(`/api/ai-analyses/${pollingId}`).then(res => {
      const data = res.data.data
      if (data.status === 'completed' || data.status === 'failed') {
        setPollingResult(data)
        setPollingId(null)   // stop polling
        loadAnalyses()       // refresh history
      }
    })
  },
  3000,         // every 3 seconds
  !!pollingId   // only active when pollingId is set
)
```

`usePolling` hook wraps `setInterval`. When `pollingId = null` → interval callback exits immediately (no-op). When `pollingId` is set → interval polls until status changes.

### Incident Reference Chips

```jsx
// Fetch on mount (once)
useEffect(() => {
  api.get('/api/incidents', { params: { per_page: 6 } })
    .then(res => setRecentIncidents(res.data.data || []))
    .catch(() => {})  // silent — chips are enhancement, not critical
}, [])

// Insert on click
const handleInsertRef = (inc) => {
  const ref = `[${inc.incident_number}: ${inc.title}]`
  setPrompt(p => p.trim() ? `${p.trim()} ${ref}` : ref)
  textareaRef.current?.focus()
}
```

### React Concepts

**`useRef` for DOM access:**
```jsx
const textareaRef = useRef(null)
<textarea ref={textareaRef} ... />
textareaRef.current?.focus()  // programmatic focus after chip click
// useRef holds a mutable value that doesn't trigger re-renders
// .current is null until component mounts, then points to the DOM node
```

**Why `setPrompt(p => ...)` not `setPrompt(prompt + ref)`?**  
Functional updater `setPrompt(prev => ...)` always reads the latest state value. `setPrompt(prompt + ref)` closes over the `prompt` value at the time the closure was created — if the click handler was bound when `prompt` was `""`, it'll append to `""` even if the user typed text before clicking. The functional form is always correct.

**Correct request shape:**
```js
api.post('/api/ai-analyses', {
  analysis_type: 'threat_analysis',
  input: { prompt: promptText },  // ← 'input' is a JSON object, NOT top-level 'prompt'
})
```

---

## Page 7 — AuditLogs.jsx

### What to Test

| Test | Expected |
|------|----------|
| Table loads | Audit log entries, newest first |
| `?action=created` filter | Only create events |
| `?model=Incident` filter | Model chip shows `Incident` (not `App\Models\Incident`) |
| Date range pill "Last 24h" | Sends `from=<ISO timestamp 24h ago>` to backend |
| "Last 7d" pill | Sends `from=<ISO timestamp 7 days ago>` |
| "All Time" pill (default) | No `from` param sent |
| Active pill | Has active styling, others reset |
| Clear filters | Shows when any filter active, resets all |
| `model` column display | `SecurityEvent` → `Security Event` (translated) |
| `model` column display | `IncidentInvestigation` → `Investigation` |

### Model Name Translation

```jsx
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
// MAP handles known cases exactly
// Fallback regex splits PascalCase → adds space before each capital letter
// "CustomModel" → " Custom Model" → .trim() → "Custom Model"
```

### Date Range Pill Logic

```jsx
const DATE_RANGE_PILLS = [
  { label: 'All Time', value: '' },
  { label: 'Last 24h', value: '24h' },
  { label: 'Last 7d',  value: '7d' },
  { label: 'Last 30d', value: '30d' },
]

function fromDateParam(range) {
  if (!range) return null
  const d = new Date()
  if (range === '24h') { d.setHours(d.getHours() - 24); return d.toISOString() }
  if (range === '7d')  { d.setDate(d.getDate() - 7);    return d.toISOString() }
  if (range === '30d') { d.setDate(d.getDate() - 30);   return d.toISOString() }
  return null
}
// Converts pill values to ISO 8601 timestamps the backend understands
// Runs at call time — always uses current moment, not a stale timestamp
```

---

## Page 8 — Vulnerabilities.jsx

### What to Test

| Test | Expected |
|------|----------|
| Table loads | CVEs sorted by CVSS score descending |
| Stat cards | total, critical, high, medium counts |
| Severity pill "Critical" | Only CVSS ≥ 9.0 CVEs |
| "≥ 7.0 High Risk" pill | Sends `min_cvss=7`, filters to CVSS ≥ 7 |
| Both filters active | Severity AND min_cvss params sent |
| Click table row | Expandable row opens |
| Expanded row | Description, remediation, references shown |
| `references` field | Array of strings rendered as list |
| `cvss_score` | Rendered as `9.8` (1 decimal) not raw `9.80000` |
| Pagination | Works, expanded row closes on page change |

### CVSS Filter

```jsx
const [cvssFilter, setCvssFilter] = useState('')

const toggleCvssFilter = () => {
  setCvssFilter(f => f === '7' ? '' : '7')
  setPage(1)
  setExpanded(null)
}

// In fetchVulns:
if (cvssFilter) params.min_cvss = cvssFilter
```

**Why string `'7'` not number `7`?**  
URL query params are always strings. Sending `{min_cvss: 7}` and `{min_cvss: '7'}` both produce `?min_cvss=7` in the URL. The string avoids any type coercion edge case — explicit and clear.

---

## Page 9 — Checklist.jsx

### What to Test

| Test | Expected |
|------|----------|
| List loads | Items ordered by `sort_order` |
| Only `is_active = true` items | Inactive items not shown |
| `completed_at = null` item | Checkbox/toggle shows as incomplete |
| Click toggle on incomplete | Immediately shows as complete (optimistic) |
| Backend confirms | State stays complete |
| Click toggle on complete | Immediately shows as incomplete |
| `completed_by` shown | Shows name of user who completed it |
| `completed_at` shown | Shows formatted timestamp |

### Toggle Endpoint

```
PATCH /api/checklists/{id}/toggle
No body required — backend reads current state and flips it
Response: { data: { completed: bool, completed_at: "...", completed_by: "..." } }
```

---

## Cross-Cutting Tests

### Theme Toggle

| Test | Expected |
|------|----------|
| Click moon icon | Theme switches to light |
| Click sun icon | Theme switches to dark |
| Preference persists on reload | `localStorage.getItem('theme')` survives |
| All pages | No hardcoded colors — all use `var(--*)` |

### Responsive Breakpoints

| Width | Expected Behavior |
|-------|------------------|
| 1200px | Full layout, all columns visible |
| 900px | 2-col incident detail grid → 1-col |
| 768px | Sidebar collapses or becomes hamburger |
| 480px | Tables scroll horizontally, chips wrap |

Test: Browser DevTools → "Responsive" mode. Resize and verify no horizontal overflow in page-level content.

### Error States

| Scenario | Expected |
|----------|----------|
| Backend unreachable | Error message, NOT blank screen |
| 404 on resource | "Not found" message, not unhandled error |
| 401 mid-session | Auto-redirect to `/login` via Axios interceptor |
| Form validation error | Field-level messages, NOT console error only |
| AI analysis failure | Error text in result panel, `status=failed` |

### Zero Console Errors Standard

Open DevTools → Console. All pages should show:
- **Zero red errors** at any point
- **Zero 404s** in Network tab (all assets found)
- No React key warnings (`Warning: Each child in a list should have a unique "key" prop`)
- No `Cannot read properties of undefined` errors
- No unresolved Promises

---

## React Architecture — Interview Level

### Component Tree

```
<App>
  <AuthProvider>              ← Context: user, login, logout
    <Router>
      <Route / → <ProtectedRoute>
        <Layout>              ← Sidebar + main wrapper
          <Dashboard />       ← or any other page component
        </Layout>
      </ProtectedRoute>
      <Route /login → <Login />
    </Router>
  </AuthProvider>
</App>
```

### Context vs Redux — When to Use Which

| Dimension | Context | Redux |
|-----------|---------|-------|
| Use case | Auth state, theme, global prefs | Complex state, many updates, time-travel debug |
| Re-renders | Every consumer re-renders on any change | Selectors prevent unnecessary re-renders |
| Boilerplate | Zero — just `createContext`, `useContext` | Actions, reducers, store, provider |
| This project | Auth in Context — user object rarely changes | Not needed — no complex shared state |

**Q: When would you add Redux to SentinelForge?**  
If real-time events (via WebSocket) updated incident state used by 10 different components simultaneously. Context would cause too many re-renders. Redux with selectors: each component subscribes to exactly what it needs.

### `useCallback` vs `useMemo` vs `useEffect`

| Hook | Returns | Purpose |
|------|---------|---------|
| `useCallback(fn, deps)` | Memoized function | Stable function ref for `useEffect` deps, event handlers passed to children |
| `useMemo(fn, deps)` | Memoized value | Expensive computation — `filteredEvents = useMemo(() => events.filter(...),[events,filter])` |
| `useEffect(fn, deps)` | Void | Side effects: data fetching, subscriptions, DOM mutations, timers |

**Rule of thumb:**
- Fetching data → `useEffect`
- Computing derived data → `useMemo` (only if actually slow)
- Stable function reference → `useCallback`
- Storing mutable non-rendered value → `useRef`

**Don't over-memoize.** `useCallback` and `useMemo` have overhead — a new closure created every render is cheaper than the cache lookup + comparison if the deps change anyway.

### Why No localStorage for Auth Tokens

| Storage | Accessible By | XSS Risk |
|---------|---------------|----------|
| HttpOnly Cookie | Server only | Immune — JavaScript can't read it |
| localStorage | JavaScript | Full exposure — malicious script reads `localStorage.getItem('token')` and exfiltrates |
| sessionStorage | JavaScript | Same risk as localStorage, also lost on tab close |

Sanctum stores session data server-side. Browser only has the session ID in an HttpOnly cookie. XSS can't steal it. This is why there's nothing in localStorage for auth.

### React Router v6 Protected Routes

```jsx
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div>...</div>           // Check in progress — don't redirect yet
  if (!isAuthenticated) return <Navigate to="/login" replace />  // Not auth'd — redirect
  return children                              // Auth'd — render page
}
```
`replace` in `<Navigate>` replaces the current history entry — pressing "back" after login-redirect won't loop back to the redirect.

### Axios Interceptor — Global 401 Handling

```js
// In api/axios.js
axiosInstance.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      // Clear auth state → triggers ProtectedRoute redirect
      window.__clearAuth?.()   // or dispatch to AuthContext
    }
    return Promise.reject(err)
  }
)
```
Without this: session expires mid-use → every API call returns 401 → no visible feedback. With it: any 401 → user sees login page.

---

## Security Decision Summary (Frontend)

| Decision | Implementation | Why |
|----------|----------------|-----|
| Auth token storage | HttpOnly session cookie | XSS-immune; can't be read by JavaScript |
| CSRF | XSRF-TOKEN cookie + Axios `withXSRFToken` auto-header | Prevents cross-site form submissions |
| withCredentials | `axios.defaults.withCredentials = true` | Required to send cookies cross-origin |
| Protected routes | `<ProtectedRoute>` checks `isAuthenticated` | Prevents unauthorized page access |
| No localStorage auth | Nothing in localStorage/sessionStorage | XSS protection |
| Drawer escape | `createPortal` to `document.body` | Escapes `overflow:hidden` parents, correct z-index |
| No hardcoded URLs | `baseURL` from env variable | Dev/prod/staging work without code change |
| Optimistic UI + revert | Status updates immediately, reverts on API error | Fast UX + correctness |
| Incident refs in AI | `[INC-00001: Title]` text injection | Simple, robust, works even if incident changes |
| AI request shape | `input: { prompt }` not top-level `prompt` | Matches what `AiAnalysisRequest` FormRequest validates |

---

## End-to-End Test Flows (All 9)

### Prerequisite
Fresh DB: `php artisan migrate:fresh --seed`  
Both servers running: `php artisan serve` + `npm run dev`

### Flow 1 — Authentication
1. Navigate to `http://localhost:5173`
2. → Redirected to `/login` (not authenticated)
3. Enter `analyst@sentinel.dev` / `password`
4. → Dashboard loads, sidebar shows user name
5. Navigate to `/login` directly → redirected to `/`
6. Click Logout → `/login`, sidebar gone

### Flow 2 — Dashboard Overview
1. Login → Dashboard
2. All 4 stat cards populated (not loading forever)
3. `<RiskGauge>` SVG speedometer visible
4. Live events table shows rows
5. Click any row → ThreatDrawer slides in with event details
6. Close drawer (X button or overlay click) → drawer gone
7. Wait 30s → table refreshes (verify timestamp changes)
8. Toggle theme icon → full page switches dark ↔ light

### Flow 3 — Security Events
1. Navigate to `/security-events`
2. Table loads with events, severity pills at top
3. Event type dropdown shows types with counts (not empty)
4. Click "Critical" severity pill → table shows only critical events
5. Select event type from dropdown → table filters further
6. Click "Clear" button → both filters reset
7. Click event row → ThreatDrawer opens

### Flow 4 — Incidents
1. Navigate to `/incidents`
2. Incidents list loads
3. Click "New Incident" → modal opens
4. Submit empty form → validation error
5. Fill: Title="Test Brute Force", Severity=High, Detected At = today
6. Submit → new incident appears in list with `INC-XXXXX` number
7. Click status chip (open → investigating) → chip updates immediately
8. Click incident row → navigates to `/incidents/{id}`

### Flow 5 — Incident Detail
1. On incident detail page
2. Status progress bar shows current step lit
3. Meta sidebar shows: severity, reporter, detected_at
4. Scroll to Investigations section
5. Click "Add Investigation Note"
6. Select activity type, enter notes
7. Submit → note appears in timeline with colored dot

### Flow 6 — AI Analysis
1. Navigate to `/ai-analysis`
2. Click "Incident Triage" type card → it activates
3. Quick-start chips change to relevant prompts
4. Click a quick-start chip → prompt textarea fills
5. Click an incident reference chip → `[INC-00001: ...]` appended to textarea
6. Click "Run Incident Triage"
7. 3-dot thinking animation shows
8. Wait → result panel appears with AI response text
9. Click "Copy" → result copied to clipboard
10. History section shows new entry, expandable

### Flow 7 — Audit Logs
1. Navigate to `/audit-logs`
2. Table shows log entries
3. Click "Last 24h" date range pill → table refreshes with filtered results
4. Filter by action=`created` → only creation events
5. `model` column shows `Security Event` not `SecurityEvent`
6. Clear filters → "All Time" active, full log shown

### Flow 8 — Vulnerabilities
1. Navigate to `/vulnerabilities`
2. Stat cards load: total, critical, high, medium
3. CVEs sorted by CVSS descending (highest score first)
4. Click "High" severity pill → only high CVEs
5. Click "≥ 7.0 High Risk" CVSS pill → list further filtered
6. Click table row → expandable row opens with description + remediation + references
7. Paginate to page 2 → expanded row closes on page change

### Flow 9 — Security Checklist
1. Navigate to `/checklist`
2. Checklist items load in order
3. Some items `completed_at` = null (shows as incomplete)
4. Click toggle on incomplete → immediately shows complete
5. `completed_by` shows current user's name
6. Click toggle on complete → immediately shows incomplete
7. Browser refresh → state reflects DB state (not stale)

---

## System Design — SentinelForge Frontend

**Q: How does the frontend handle slow API calls?**  
Skeleton loaders (`.sf-skel`) show shapes of content while loading. Stats and data arrive in one request (`->additional(['stats' => ...])`) to avoid sequential waiting. AI analysis uses async polling — UI stays interactive while backend processes.

**Q: Why not use a state management library?**  
MVP: auth state in Context (rarely changes), page state local to each component. Redux overhead isn't justified. If Phase 2 adds WebSockets pushing real-time events to 10+ components simultaneously, Redux Toolkit would be the upgrade path.

**Q: How would you add real-time notifications?**  
Laravel Reverb (WebSocket server) + Laravel Echo (JS client) + `useEffect` subscription. `channel('incidents').listen('IncidentCreated', inc => setIncidents(p => [inc, ...p]))`. Client stays subscribed to channel, server pushes on model event.

**Q: What's the performance cost of polling?**  
AI polling: 1 GET request every 3 seconds for the duration of analysis (10–60s). Max ~20 requests per analysis. Negligible. The polling stops immediately when status changes. Alternative (WebSocket push) is better UX but higher infrastructure cost — appropriate for Phase 2.

**Q: How does `createPortal` work at the DOM level?**  
`createPortal(element, container)` renders `element` as a child of `container` in the DOM, while keeping it as a logical child of the React component tree (events bubble up through React tree, not DOM tree). Drawer looks like a child of `document.body` in the DOM (top of z-index stack), but button click events still reach the sidebar component.

**Q: Why structure CSS with custom properties instead of a CSS-in-JS library?**  
Custom properties (variables) work natively in the browser — no runtime overhead, no extra bundle. Theme switches via `setAttribute('data-theme', ...)` → browser recalculates all variables in one operation. CSS-in-JS (styled-components, Emotion) adds ~30KB bundle + runtime style injection cost.

**Q: What is React's Virtual DOM?**  
React keeps a lightweight JavaScript copy of the DOM tree. On state change: React re-renders the component tree in memory (virtual DOM), diffs the new virtual DOM against the previous one (reconciliation), and applies only the actual differences to the real DOM. This batches updates and avoids unnecessary DOM mutations — which are slow compared to JavaScript object comparisons.

**Q: What is the React component lifecycle (hooks)?**  
```
Mount:   useState initial value → render → useEffect (mount)
Update:  state/props change → render → useEffect (if deps changed)
Unmount: useEffect cleanup function runs (clear timers, unsubscribe)
```
The cleanup return in `useEffect` is critical — forgetting to clear intervals or subscriptions = memory leak after navigation.

**Q: What is prop drilling and how do you solve it?**  
Passing props through 3+ component levels just to get data to a deeply nested consumer. Solutions: React Context (for global/app-wide data like auth), composition (render props, children), or a state library. In SentinelForge: auth in Context, everything else stays local to each page — no drilling needed because pages are mostly self-contained.
