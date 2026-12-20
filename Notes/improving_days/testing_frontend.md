# SentinelForge — Frontend Testing Guide
**Stack:** React 18 + Vite, React Router v6, Recharts v3, Axios, CSS variables  
**Scope:** Per-page test instructions + security decisions + React/SE concepts

---

## How to Run / Check Frontend

```bash
cd frontend

# Type-check (finds JSX/import errors)
npx tsc --noEmit

# Production build (catches dead imports, Vite errors)
npx vite build --mode development

# Dev server (live reload)
npm run dev
# → http://localhost:5173

# Check browser console for runtime errors
# DevTools → Console → filter "Error" (should be 0 red entries)
```

---

## Page 1 — Auth Flow (Login / Register)

### What to Test

| Test | Expected |
|------|----------|
| Open `http://localhost:5173` | Redirects to `/login` (ProtectedRoute) |
| Submit valid credentials | Redirects to `/dashboard` |
| Submit wrong password | Error message shown below form |
| Submit empty form | HTML5 validation or error shown |
| Refresh while logged in | Stays on `/dashboard` (session persists) |
| Navigate to `/dashboard` while logged out | Redirects to `/login` |
| Click logout | Redirects to `/login`, session cleared |
| Try back-button after logout | Still at `/login` (ProtectedRoute blocks) |

### Manual Steps

```
1. Open http://localhost:5173
2. Should redirect to /login
3. Enter: analyst@sentinel.dev / password
4. Submit → should land at /dashboard
5. Open DevTools → Application → Cookies
   → Look for laravel_session cookie
   → Should exist and be HttpOnly
6. Click Logout
7. DevTools → Application → Cookies → laravel_session should be gone
8. Navigate manually to http://localhost:5173/dashboard
   → Should redirect back to /login
```

### Security Decisions Made

**Why `withCredentials: true` in Axios config?**  
Session cookies are marked `HttpOnly` and `SameSite=Lax` by Laravel. For the browser to send these cookies cross-origin (port 5173 → port 8000), Axios must set `withCredentials: true`. Without it, the browser drops the cookie on every request → every API call gets 401.

**Why CSRF cookie first?**  
Laravel CSRF protection requires the `X-XSRF-TOKEN` header on all mutating requests (POST/PUT/DELETE). `GET /sanctum/csrf-cookie` sets the XSRF-TOKEN cookie. Axios reads this cookie and automatically sets the header on all subsequent requests. Without this step, every POST returns `419 Page Expired`.

**Why `ProtectedRoute` component instead of route-level auth?**  
`ProtectedRoute` wraps protected pages and checks `AuthContext.user`. If `user` is null, it renders `<Navigate to="/login" replace />`. The `replace` prevents going back to the protected page via the browser back button after logout.

**Why HttpOnly cookie over localStorage for session?**  
`HttpOnly` = JavaScript cannot read it. If your app has an XSS vulnerability, `localStorage.getItem('token')` is instantly stolen. HttpOnly cookies are invisible to JavaScript — an XSS attack cannot exfiltrate the session token.

### React Concepts

**`useContext` + Context API:**  
`AuthContext` holds `user`, `login()`, `logout()`. Any component calls `useAuth()` to get these without prop-drilling through every component in the tree.

**`useEffect` for initial auth check:**  
On app load, `AuthProvider` calls `GET /api/user`. If 200 → sets `user` state (already logged in). If 401 → `user` stays null. This is the "is the user already logged in?" check that runs before anything renders.

**React Router `<Navigate replace>`:**  
`replace` replaces the current history entry instead of pushing a new one. Without it: logout → redirect to /login → user hits back → goes back to protected page (bad UX + security concern). With `replace`: no history entry for the protected page after redirect.

---

## Page 2 — Dashboard

### What to Test

| Test | Expected |
|------|----------|
| Stats cards load | 6 cards show numbers (not 0 or —) |
| Risk gauge renders | Half-circle shows, needle points to score |
| Racing pie chart renders | Pie shows severity breakdown |
| Area chart (Events 14d) renders | Line/area shows last 14 days |
| Severity bar chart renders | Horizontal bars for severity distribution |
| Top Hosts bar chart renders | Shows top 6 hosts from events |
| AI Analysis by Type bar chart | Shows analysis type breakdown |
| Critical incidents table | Lists critical open incidents |
| All charts resize with window | No overflow, responsive |
| Stats refresh every 30s | Check Network tab — `/dashboard/stats` called periodically |

### Visual Check Steps

```
1. Log in and open /dashboard
2. Check DevTools → Network → XHR:
   - /api/dashboard/stats → 200
   - /api/security-events?per_page=200 → 200
   - /api/incidents?status=open... → 200
   - /api/ai-analyses?per_page=50 → 200
3. Check all 6 stat cards show numbers
4. Resize browser window to 768px width:
   - Cards should stack vertically
   - Gauge card should hide (mobile: display:none)
5. Toggle dark mode (button in top-right or html[data-theme])
   - All cards should use dark glass backgrounds
   - No white/light text clipping
```

### Security Decisions Made

**Why `per_page=200` on events?**  
Dashboard charts need enough data to be meaningful. If we used the default 15, the 14-day trend chart would only show 15 events total — not useful. 200 gives enough for realistic charts without loading thousands of rows.

**Why all 4 data fetches in `useEffect` together?**  
One `useEffect` with 4 parallel requests (via `Promise.all`). If we used 4 separate `useEffect` hooks, they'd fire independently — the page would render/re-render 4 times. `Promise.all` runs all 4 in parallel and updates state once.

**Why `useMemo` for chart data?**  
Chart data computation (grouping events by date, counting by severity) runs on every render if not memoized. `useMemo(() => { ... }, [events])` caches the result until `events` changes. For 200 events being processed into chart data on every keystroke or state update — without memo, this would be visibly slow.

### React Concepts

**`useMemo` vs `useEffect`:**  
`useEffect` runs side effects after render (fetch data, subscribe, timers).  
`useMemo` computes derived values during render and caches them.  
Rule: data transformation (sort, group, filter) → `useMemo`. Network calls → `useEffect`.

**Recharts `ResponsiveContainer`:**  
Wraps any chart to make it fill its parent's width. NEVER use inside a flex container with no explicit width — the container measures 0px. Always give the parent a defined width (`width: '100%'` with a known parent size, or give the PieChart explicit `width={N} height={N}`).

**Why fixed `PieChart width={N}` for the gauge?**  
The risk gauge is in a flex card. `ResponsiveContainer` measures 0px in flex containers with no explicit width. Fixed `width={130} height={66}` bypasses this — the chart renders at exactly that size regardless of parent.

---

## Page 3 — Security Events

### What to Test

| Test | Expected |
|------|----------|
| Table loads 15 events | Pagination `meta.total` matches |
| Filter: severity dropdown | Table re-fetches with `?severity=X` |
| Filter: event type dropdown | Table re-fetches with `?event_type=X` |
| Click event row | Opens ThreatDrawer on right |
| ThreatDrawer shows severity badge | Correct color for severity level |
| ThreatDrawer shows MITRE techniques | Inferred from event_type |
| ThreatDrawer close (✕ button) | Drawer slides out |
| ThreatDrawer close (backdrop click) | Drawer closes |
| Pagination: Next/Prev buttons | Correct page loaded |
| Responsive: 768px | Table scrolls horizontally |

### Manual Steps

```
1. Open /security-events
2. Table should show 15 rows, pagination at bottom
3. Set severity filter to "Critical"
   → DevTools Network: request should include ?severity=critical
   → Table should show only critical events
4. Click any row → ThreatDrawer should slide in from right
5. ThreatDrawer: check MITRE section appears
6. Click backdrop (dark overlay) → drawer closes with animation
7. Test pagination: click Next → page 2 loads
```

### Security Decisions Made

**Why ThreatDrawer uses `createPortal`?**  
Drawers/modals rendered inside a component with `overflow: hidden` or `z-index` context get clipped. `createPortal(jsx, document.body)` renders the drawer at the root body level, escaping any CSS containment from parent components.

**Why client-side MITRE inference instead of storing it in DB?**  
For MVP: MITRE mapping is deterministic from `event_type`. Computing it client-side saves a DB column and a migration. Phase 2: AI-enriched events will have confirmed MITRE IDs stored server-side.

---

## Page 4 — Incidents (List + Create)

### What to Test

| Test | Expected |
|------|----------|
| Incident list loads | Shows 5 seeded incidents |
| Severity badges render | Correct colors (critical=red, high=orange, etc.) |
| Click incident_number link | Navigates to `/incidents/{id}` |
| Click row (not number) | Opens ThreatDrawer |
| Click "+ New Incident" | Form expands or modal opens |
| Submit valid form | Incident created, appears in list |
| Submit empty form | Validation errors shown |
| `INC-` prefix on incident numbers | Auto-generated, not user-entered |
| Filter by status | Correct incidents shown |

### Manual Steps

```
1. Open /incidents
2. Click "INC-2026-001" in the incident_number column
   → Should navigate to /incidents/1
3. Navigate back (/incidents)
4. Click "+ New Incident"
   → Fill: title, severity=critical, detected_at=now
   → Submit
   → New incident appears in list with INC number
5. Click new incident's row (not number)
   → ThreatDrawer should open with incident details
```

---

## Page 5 — Incident Detail

### What to Test

| Test | Expected |
|------|----------|
| URL `/incidents/1` loads | Incident header shows title, severity, status |
| `useParams` reads `id` from URL | `id = "1"` (string) |
| Investigation timeline shows | Existing notes in chronological order |
| "Start Investigation" button | Changes status to `investigating` |
| Add note form visible | activity_type dropdown + notes textarea |
| Submit note | Note appears in timeline immediately |
| Timeline ordering | Oldest note first (ascending `created_at`) |
| `/incidents/999` | Shows 404 or error message |

### Manual Steps

```
1. Navigate to /incidents/1
2. Should show incident title: "Brute Force Attack on Administrator Account"
3. Should show 2 investigation notes in timeline
4. Click "Start Investigation" → status badge changes to "investigating"
5. Fill note form: activity_type=log_review, notes="Testing timeline"
6. Click Add Note → note appears at bottom of timeline
7. Navigate to /incidents/999 → should show error (not crash)
```

### React Concepts

**`useParams`:**  
```jsx
const { id } = useParams()  // id = "1" (always a string)
// fetch: GET /api/incidents/1
```
Route must be declared as `<Route path="/incidents/:id" ...>`.

**Optimistic UI vs Pessimistic:**  
Pessimistic (what we do): wait for API response before showing new note.  
Optimistic: show note immediately in UI, rollback if API fails.  
For security dashboards: pessimistic is correct — don't show investigation notes that weren't actually saved.

---

## Page 6 — AI Analysis

### What to Test

| Test | Expected |
|------|----------|
| Analysis list loads | 4 seeded analyses shown |
| Status chips render correctly | `completed`=green, `failed`=red, `pending`=yellow |
| Submit new analysis | Dispatches job, status=pending |
| Poll: status changes to completed | After queue:work processes job |
| Click completed analysis row | Shows result_text in ThreatDrawer |
| Click pending analysis | Shows "Analysis is queued" message |
| Ollama offline | status=failed, error message in result |

### Manual Steps

```
1. Ensure queue is running: php artisan queue:work
2. Ensure Ollama running: ollama serve
3. Open /ai-analysis
4. Enter prompt: "What MITRE technique does lsass_access event map to?"
5. Click Analyze → row appears with status=pending
6. Wait 20-60 seconds → status changes to completed
7. Click the completed row → ThreatDrawer shows result_text
8. Test failure: stop Ollama, submit another prompt
   → After ~30s: status=failed
```

---

## Page 7 — Audit Logs

### What to Test

| Test | Expected |
|------|----------|
| Logs load in descending order | Newest first |
| `user` column shows name | `with('user')` eager loaded (not "System" for seeded logs) |
| `model` column shows basename | `SecurityEvent` not `App\Models\SecurityEvent` |
| Filter by action | Only creation/update/deletion entries |
| Filter by model | Only logs for that model type |
| `old_values` / `new_values` columns | Show diff for updated records |
| Read-only | No create/delete buttons on this page |

### Manual Steps

```
1. Open /audit-logs
2. Should show 8 seeded entries, newest first
3. Create a new incident at /incidents
4. Navigate back to /audit-logs
5. Latest entry should be: action=created, model=Incident
6. Update the incident (change status)
7. Audit-logs should now show action=updated with old→new values
8. Filter by action=updated → only update entries show
```

---

## Page 8 — Vulnerabilities

### What to Test

| Test | Expected |
|------|----------|
| List loads ordered by CVSS score | 10.0 at top, descending |
| Severity filter works | Only selected severity shown |
| Click CVE row | Expands to show description + remediation |
| Expand second row while first is open | First closes (accordion behavior) |
| `references` field | Shows as list of links or strings |
| CVSS score | Shows as decimal (e.g. 9.8, not "9.80000") |
| CVE ID format | `CVE-YYYY-NNNNN` format visible |

### Manual Steps

```
1. Open /vulnerabilities
2. CVE-2023-44487 (HTTP/2 Rapid Reset) should be at or near top (CVSS 7.5)
3. CVE-2021-44228 (Log4Shell) should be near top (CVSS 10.0)
4. Click any CVE row → description expands below
5. Click again → collapses
6. Set filter to "critical" → only CVSS 9.0+ shown
```

---

## Page 9 — Security Checklist

### What to Test

| Test | Expected |
|------|----------|
| 10 items load | Ordered by `sort_order` |
| Items grouped by category | "Endpoint Security", "Network Security", etc. |
| Click item | Expands to show `guidance` text |
| All `is_active=true` items shown | Inactive items not in list |
| Severity indicator on each item | Critical=red, High=orange, etc. |

---

## Cross-Cutting Frontend Tests

### Theme Toggle (Dark/Light)

```
1. Find the theme toggle button (top-right of Layout)
2. Click it → html[data-theme="dark"] added
3. All glass cards should use dark backgrounds (#041222 based)
4. All text should remain readable (no white-on-white)
5. Charts should adapt (dark background, light gridlines)
6. Toggle back → light theme restores
7. Verify CSS variables switch correctly:
   --glass-bg, --glass-border, --text-primary, --text-secondary
```

### Responsive Breakpoints

```
Test at these widths (DevTools device toolbar):
1200px+ → Full desktop layout (3-column grids)
900px   → 2-column layout
768px   → Mobile: single column, gauge card hidden, table scrolls
480px   → Small mobile: everything stacked
```

### Error States

```
1. Stop backend (Ctrl+C on php artisan serve)
2. Refresh any page → should show error state (not crash)
3. Network errors should not throw unhandled exceptions in console
4. Each page's loading state should work (spinner or skeleton)
```

### Console Check (Zero-Error Standard)

```
1. Open any page
2. DevTools → Console → filter "Error"
3. ZERO red entries allowed
4. Yellow warnings allowed (Recharts prop warnings are acceptable)
5. Check specifically:
   - No "Cannot read property of undefined" errors
   - No "Warning: Each child should have unique key" errors
   - No CORS errors (should be resolved by withCredentials + config/cors.php)
```

---

## React Architecture Concepts

**Component Tree for SentinelForge:**

```
App
├── AuthProvider (Context)
│   └── BrowserRouter
│       └── Routes
│           ├── /login → Login
│           ├── /register → Register
│           └── /* → ProtectedRoute
│               └── Layout
│                   ├── Sidebar
│                   └── <page content>
│                       └── ThreatDrawer (portal → body)
```

**Why Context for Auth instead of Redux?**  
Auth state is simple: `{ user, login, logout }`. Redux is for complex global state with many actions and reducers. Context + `useReducer` handles auth perfectly without the boilerplate. Rule: reach for Redux only when you have multiple slices of global state that many components need independently.

**Why React Router `replace` on redirect?**  
```jsx
<Navigate to="/login" replace />
```
Without `replace`: hitting back after logout would go back to the protected page (even though it re-redirects immediately — creates jarring flash).  
With `replace`: the protected page URL is overwritten in history — back button goes to the page before the protected page.

**`useCallback` vs `useMemo`:**  
`useMemo` caches a computed value.  
`useCallback` caches a function reference.  
Both prevent unnecessary re-renders. Use `useCallback` on functions passed as props to child components (prevents child re-render on every parent render).

**Why `createPortal` for ThreatDrawer?**  
If ThreatDrawer renders inside a `<div>` with `overflow: hidden`, the drawer gets clipped. If the parent has `z-index: 1`, the drawer might render behind other elements. `createPortal` escapes the DOM tree and renders at `document.body` level — no clipping, correct z-index stacking.

---

## Security Decisions — Frontend Summary

| Decision | Why |
|----------|-----|
| `withCredentials: true` | Sends session cookies cross-origin (SPA auth) |
| CSRF cookie fetch before login | Laravel requires XSRF-TOKEN header on POST |
| `HttpOnly` session cookie | JavaScript cannot read it → XSS-safe |
| `ProtectedRoute` component | Blocks all protected routes for unauthenticated users |
| No tokens in localStorage | Vulnerable to XSS → always use HttpOnly cookies |
| `createPortal` for drawers | Escapes z-index/overflow constraints |
| No hardcoded API URLs | `import.meta.env.VITE_API_URL` from `.env` → different for dev/prod |

---

## End-to-End Frontend Test Checklist

```
AUTH:
[ ] Login with correct credentials → /dashboard
[ ] Login with wrong credentials → error shown
[ ] ProtectedRoute blocks unauthenticated access
[ ] Logout clears session and redirects

DASHBOARD:
[ ] All 6 stat cards show data
[ ] Risk gauge renders
[ ] Racing pie chart renders
[ ] Area chart renders (14d events)
[ ] Severity bar chart renders
[ ] Top Hosts chart renders
[ ] AI Analysis by Type chart renders
[ ] Critical incidents table shows rows

SECURITY EVENTS:
[ ] Events table loads
[ ] Severity filter works
[ ] Click row → ThreatDrawer opens
[ ] ThreatDrawer shows MITRE
[ ] Drawer closes on backdrop click

INCIDENTS:
[ ] List loads
[ ] Click incident_number → /incidents/:id
[ ] Create new incident → appears in list

INCIDENT DETAIL:
[ ] Title, severity, status visible
[ ] Investigation timeline shows
[ ] Add note → appears in timeline

AI ANALYSIS:
[ ] List loads
[ ] Submit new analysis → pending
[ ] After queue processes → completed with result

AUDIT LOGS:
[ ] 8 entries load
[ ] Filter by action works
[ ] model shows basename (not full class path)

VULNERABILITIES:
[ ] 6 CVEs in CVSS order
[ ] Expand row → description + remediation shows

CHECKLIST:
[ ] 10 items load in order
[ ] Expand → guidance shows

THEME + RESPONSIVE:
[ ] Dark mode toggle works
[ ] Mobile layout (768px) works
[ ] No red console errors
```
