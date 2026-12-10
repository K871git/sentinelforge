# SentinelForge — Day 2 Development Guide
**Date:** Friday 27 Nov 2026
**Goal:** AuditLog + Fix logout test + Dashboard + Security Events page + Incidents page + AI Analysis page
**Assumes:** Day 1 complete — backend APIs + React auth working

---

## Day 2 Overview

```
BACKEND                           FRONTEND
───────────────────────────────   ────────────────────────────────
1. Fix logout test bug            1. Layout — sidebar + header
2. DashboardController (stats)    2. Dashboard — stats cards
3. AuditLog model                 3. Security Events list page
4. SecurityEventObserver          4. Incidents list + create form
5. IncidentObserver               5. AI Analysis — submit + poll
6. Register observers             6. Update App.jsx routes
```

---

## Cybersecurity Concepts — Day 2

### 1. Audit Logging — Why It Exists
Every serious security system maintains an **immutable audit trail**.

> "Who did what, to what, and when?"

If a security event is modified or deleted, you need to know:
- What it looked like before
- What it looks like after
- Who changed it
- From which IP

This is required by security frameworks: **SOC 2, PCI DSS, ISO 27001, HIPAA**.  
Without it, you cannot prove your data wasn't tampered with.

**Why immutable?**  
Audit logs have no `updated_at` column. Once written, they cannot be changed.  
If someone deletes or edits a log — that itself becomes a new log entry.  
This is called **chain of custody** — provable, unbroken history of every action.

---

### 2. Event Correlation → Incident Creation
One failed login = noise. 50 failed logins from same IP in 1 minute = incident.

```
SecurityEvent (failed_login, severity: low)
SecurityEvent (failed_login, severity: low)
SecurityEvent (failed_login, severity: low)  × 50
        ↓ analyst sees pattern
Incident (brute_force_attack, severity: critical)
        ↓ investigation starts
IncidentInvestigation (log_review, findings: "IP is blacklisted")
```

The dashboard shows this correlation visually — that's the core value of a SIEM.

---

### 3. Observer Pattern — Automatic Audit Trail
If you log manually in every service method, you will forget one eventually.

```php
// BAD — you must remember to call this everywhere
public function update(SecurityEvent $event, array $data): SecurityEvent
{
    $old = $event->toArray();
    $event->update($data);
    AuditLog::create([...]); // ← easy to forget or skip
    return $event;
}
```

Observer fires automatically on every model event. You cannot forget it.

```php
// GOOD — observer fires no matter who updates the model
class SecurityEventObserver {
    public function updated(SecurityEvent $event): void {
        AuditLog::create([...]); // always fires
    }
}
```

---

### 4. Dashboard = SOC Situational Awareness
A Security Operations Center (SOC) analyst's first question every morning:

- How many events came in overnight?
- Are there any open critical incidents?
- Did any AI analysis fail?

Stats cards answer these instantly — no need to query tables manually.

---

### 5. Polling vs Real-time for AI Results
Two approaches for showing AI analysis results:

| Approach | How | Pros | Cons |
|---|---|---|---|
| **Polling** | Frontend calls GET /api/ai-analyses/{id} every 3s | Simple, no extra infra | Slightly delayed, extra requests |
| **WebSockets** | Laravel Reverb pushes result when ready | Real-time, no extra calls | Complex, needs Redis + Reverb |

**Day 2 uses polling.** MVP first, real-time later.

---

---

# BACKEND — DAY 2

---

## Fix 1 — Logout Test Bug

**File:** `backend/tests/Feature/LoginTest.php`

**Problem:** `test_authenticated_user_can_log_out` uses `Sanctum::actingAs($user)` which sets up token-based auth. But `logout()` calls `Auth::guard('web')->logout()` which is session-based. They don't match.

**Fix:** Replace `Sanctum::actingAs` with `$this->actingAs($user, 'web')` for the logout test only.

```php
public function test_authenticated_user_can_log_out(): void
{
    $user = User::factory()->create();

    $this->actingAs($user, 'web'); // session-based — matches actual logout()

    $this->postJson('/api/logout')->assertOk();

    $this->getJson('/api/user')->assertUnauthorized();
}
```

> **Why `'web'` guard?** `Auth::guard('web')` in logout uses the web session guard.  
> `actingAs($user, 'web')` sets up the same guard in tests — they now match.  
> `Sanctum::actingAs` sets up token auth — a different guard entirely.

**Run test after fix:**
```bash
php artisan test --filter test_authenticated_user_can_log_out
```

---

## Backend 2 — Dashboard Stats Endpoint

**Why a dedicated stats endpoint?**  
Without it, the frontend makes 3+ separate paginated calls just to get counts.  
One endpoint = one request = faster dashboard load.

**File:** `backend/app/Http/Controllers/Api/V1/DashboardController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AiAnalysis;
use App\Models\Incident;
use App\Models\SecurityEvent;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        return response()->json([
            'status' => true,
            'data'   => [
                'total_events'      => SecurityEvent::count(),
                'critical_events'   => SecurityEvent::where('severity', 'critical')->count(),
                'open_incidents'    => Incident::where('status', 'open')->count(),
                'total_incidents'   => Incident::count(),
                'pending_analyses'  => AiAnalysis::where('status', 'pending')
                                        ->orWhere('status', 'processing')->count(),
                'total_analyses'    => AiAnalysis::count(),
            ],
        ]);
    }
}
```

**Add route in `routes/api.php`** inside auth:sanctum group:
```php
use App\Http\Controllers\Api\V1\DashboardController;

Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
```

> **Concept:** This is a **read-only aggregation endpoint**. No model, no service layer needed.  
> Simple enough to live directly in the controller. Don't over-engineer simple queries.

---

## Backend 3 — AuditLog Model

**File:** `backend/app/Models/AuditLog.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class AuditLog extends Model
{
    public $timestamps = false; // migration only has created_at, not updated_at

    protected $fillable = [
        'user_id',
        'action',
        'auditable_type',
        'auditable_id',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function auditable(): MorphTo
    {
        return $this->morphTo();
    }
}
```

> **Why `$timestamps = false`?**  
> The migration defines only `created_at` with `useCurrent()` — no `updated_at`.  
> If you leave `$timestamps = true` (default), Laravel tries to update `updated_at` and throws an error.
>
> **Why `MorphTo`?**  
> One AuditLog table stores logs for SecurityEvent, Incident, Investigation — any model.  
> `auditable_type` = "App\Models\SecurityEvent", `auditable_id` = 5  
> `$auditLog->auditable` auto-resolves to the right model instance.

---

## Backend 4 — SecurityEvent Observer

**File:** `backend/app/Observers/SecurityEventObserver.php`

```php
<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\SecurityEvent;
use Illuminate\Support\Facades\Request;

class SecurityEventObserver
{
    public function created(SecurityEvent $event): void
    {
        $this->log('created', $event, null, $event->toArray());
    }

    public function updated(SecurityEvent $event): void
    {
        $this->log('updated', $event, $event->getOriginal(), $event->getDirty());
    }

    public function deleted(SecurityEvent $event): void
    {
        $this->log('deleted', $event, $event->toArray(), null);
    }

    private function log(string $action, SecurityEvent $event, ?array $old, ?array $new): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => $action,
            'auditable_type' => SecurityEvent::class,
            'auditable_id'   => $event->id,
            'old_values'     => $old,
            'new_values'     => $new,
            'ip_address'     => Request::ip(),
            'user_agent'     => Request::userAgent(),
            'created_at'     => now(),
        ]);
    }
}
```

> **Why `getOriginal()` on updated?**  
> After `$model->update()`, the model has the new values.  
> `getOriginal()` returns what the values were BEFORE the update.  
> `getDirty()` returns only the fields that actually changed — not the entire row.  
> This keeps audit logs lean — only changed fields stored, not 20 unchanged columns.

---

## Backend 5 — Incident Observer

**File:** `backend/app/Observers/IncidentObserver.php`

```php
<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\Incident;
use Illuminate\Support\Facades\Request;

class IncidentObserver
{
    public function created(Incident $incident): void
    {
        $this->log('created', $incident, null, $incident->toArray());
    }

    public function updated(Incident $incident): void
    {
        $this->log('updated', $incident, $incident->getOriginal(), $incident->getDirty());
    }

    public function deleted(Incident $incident): void
    {
        $this->log('deleted', $incident, $incident->toArray(), null);
    }

    private function log(string $action, Incident $incident, ?array $old, ?array $new): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => $action,
            'auditable_type' => Incident::class,
            'auditable_id'   => $incident->id,
            'old_values'     => $old,
            'new_values'     => $new,
            'ip_address'     => Request::ip(),
            'user_agent'     => Request::userAgent(),
            'created_at'     => now(),
        ]);
    }
}
```

---

## Backend 6 — Register Observers

**File:** `backend/app/Providers/AppServiceProvider.php`

Add to `boot()`:

```php
use App\Models\Incident;
use App\Models\SecurityEvent;
use App\Observers\IncidentObserver;
use App\Observers\SecurityEventObserver;

public function boot(): void
{
    Schema::defaultStringLength(191);

    // Register observers
    SecurityEvent::observe(SecurityEventObserver::class);
    Incident::observe(IncidentObserver::class);

    // Rate limiters (existing)
    RateLimiter::for('login', function (Request $request) {
        return Limit::perMinute(5)->by($request->input('email') . '|' . $request->ip());
    });
    RateLimiter::for('register', function (Request $request) {
        return Limit::perMinute(10)->by($request->input('email') . '|' . $request->ip());
    });
    RateLimiter::for('auth-actions', function (Request $request) {
        return Limit::perMinute(5)->by($request->ip());
    });
    RateLimiter::for('ai-analysis', function (Request $request) {
        return Limit::perMinute(5)->by($request->user()?->id);
    });
}
```

---

## Artisan Commands — Backend Day 2

```bash
# Create observer files
php artisan make:observer SecurityEventObserver --model=SecurityEvent
php artisan make:observer IncidentObserver --model=Incident

# Create dashboard controller
php artisan make:controller Api/V1/DashboardController

# Run tests to verify logout fix
php artisan test --filter LoginTest

# Fresh seed to include audit logs
php artisan migrate:fresh --seed
```

---

## Backend Testing — Manual Verify Audit Logs

After seeding and running server:

```bash
# 1. Login
POST /api/login  { "email": "admin@sentinel.dev", "password": "password" }

# 2. Create a security event
POST /api/security-events { "event_type":"test", "severity":"low", "source":"manual",
                            "action":"test action", "occured_at":"2026-11-27 10:00:00" }

# 3. Check audit_logs table in DB
SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5;
# Should show: action=created, auditable_type=App\Models\SecurityEvent
```

---

## Backend Potential Bugs

| Bug | Cause | Fix |
|---|---|---|
| `updated_at` column error | Model has timestamps=true but no updated_at column | Set `$timestamps = false` in AuditLog model |
| Observer not firing | Not registered in boot() | Add `Model::observe(Observer::class)` in AppServiceProvider |
| `getOriginal()` returns new values | Called after save() | Observer fires before Eloquent swaps values — this is correct |
| `auth()->id()` returns null in seeder | No HTTP session during seeding | Fine — audit logs from seeders have null user_id |
| `Request::ip()` null in tests | No real HTTP request in test | Fine — tests don't need audit logs verified |
| Circular observer on AuditLog | Observer fires when AuditLog itself is created | Do NOT observe AuditLog model — infinite loop |

---

---

# FRONTEND — DAY 2

---

## New Files to Create

```
frontend/src/
├── api/
│   └── axios.js                  ← EXISTS from Day 1
├── context/
│   └── AuthContext.jsx            ← EXISTS from Day 1
├── components/
│   ├── ProtectedRoute.jsx         ← EXISTS from Day 1
│   ├── Layout.jsx                 ← NEW — sidebar + header wrapper
│   ├── Sidebar.jsx                ← NEW — navigation links
│   └── SeverityBadge.jsx         ← NEW — colored label for severity
├── hooks/
│   └── usePolling.js             ← NEW — reusable polling hook
├── pages/
│   ├── Login.jsx                  ← EXISTS from Day 1
│   ├── Register.jsx               ← EXISTS from Day 1
│   ├── Dashboard.jsx              ← NEW — stats cards
│   ├── SecurityEvents.jsx         ← NEW — list + filter
│   ├── Incidents.jsx              ← NEW — list + create form
│   └── AiAnalysis.jsx             ← NEW — submit + poll result
└── App.jsx                        ← UPDATE — add new routes
```

---

## Frontend 1 — SeverityBadge Component
**File:** `frontend/src/components/SeverityBadge.jsx`

```jsx
const colors = {
  critical: { background: '#fee2e2', color: '#991b1b' },
  high:     { background: '#ffedd5', color: '#9a3412' },
  medium:   { background: '#fef9c3', color: '#854d0e' },
  low:      { background: '#dcfce7', color: '#166534' },
}

export default function SeverityBadge({ level }) {
  const style = colors[level] || colors.low

  return (
    <span style={{
      ...style,
      padding: '2px 10px',
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 600,
      textTransform: 'uppercase',
    }}>
      {level}
    </span>
  )
}
```

> **Cybersecurity context:** Color-coded severity is standard in every SIEM tool.  
> Red = critical (act now), Orange = high, Yellow = medium, Green = low.

---

## Frontend 2 — Sidebar
**File:** `frontend/src/components/Sidebar.jsx`

```jsx
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard',       label: 'Dashboard' },
  { to: '/security-events', label: 'Security Events' },
  { to: '/incidents',       label: 'Incidents' },
  { to: '/ai-analysis',     label: 'AI Analysis' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <div style={{
      width: 220,
      minHeight: '100vh',
      background: '#1e293b',
      color: '#e2e8f0',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #334155' }}>
        <h2 style={{ color: '#38bdf8', margin: 0, fontSize: 18 }}>SentinelForge</h2>
        <p style={{ color: '#94a3b8', fontSize: 12, margin: '4px 0 0' }}>{user?.name}</p>
      </div>

      <nav style={{ flex: 1, padding: '16px 0' }}>
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              display: 'block',
              padding: '10px 20px',
              color: isActive ? '#38bdf8' : '#94a3b8',
              background: isActive ? '#0f172a' : 'transparent',
              textDecoration: 'none',
              fontSize: 14,
              borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent',
            })}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid #334155' }}>
        <button
          onClick={logout}
          style={{
            width: '100%',
            padding: '8px',
            background: '#dc2626',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          Logout
        </button>
      </div>
    </div>
  )
}
```

---

## Frontend 3 — Layout
**File:** `frontend/src/components/Layout.jsx`

```jsx
import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main style={{
        flex: 1,
        padding: 32,
        color: '#e2e8f0',
        overflowY: 'auto',
      }}>
        {children}
      </main>
    </div>
  )
}
```

> **Concept:** Layout wraps every protected page. Children render in the main area.  
> Sidebar is always visible. This is the shell of your dashboard.

---

## Frontend 4 — usePolling Hook
**File:** `frontend/src/hooks/usePolling.js`

```js
import { useEffect, useRef } from 'react'

export default function usePolling(callback, interval, active) {
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    if (!active) return

    const tick = () => savedCallback.current()
    tick() // run immediately on first mount

    const id = setInterval(tick, interval)
    return () => clearInterval(id)
  }, [interval, active])
}
```

> **Why a custom hook?**  
> AI analysis polling is needed in one place today, but tomorrow maybe more.  
> Extract it once, use it anywhere. `active` flag stops polling when done.  
> `useRef` for callback prevents stale closure — the callback always has fresh state.

---

## Frontend 5 — Dashboard Page
**File:** `frontend/src/pages/Dashboard.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'

function StatCard({ title, value, color }) {
  return (
    <div style={{
      background: '#1e293b',
      borderRadius: 10,
      padding: 24,
      borderLeft: `4px solid ${color}`,
      minWidth: 160,
    }}>
      <p style={{ color: '#94a3b8', margin: '0 0 8px', fontSize: 13 }}>{title}</p>
      <h2 style={{ color, margin: 0, fontSize: 32 }}>{value ?? '—'}</h2>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    api.get('/api/dashboard/stats')
      .then(res => setStats(res.data.data))
      .catch(() => setError('Failed to load stats.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Layout><p>Loading...</p></Layout>
  if (error)   return <Layout><p style={{ color: 'red' }}>{error}</p></Layout>

  return (
    <Layout>
      <h1 style={{ marginTop: 0 }}>Dashboard</h1>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        <StatCard title="Total Events"      value={stats?.total_events}     color="#38bdf8" />
        <StatCard title="Critical Events"   value={stats?.critical_events}  color="#ef4444" />
        <StatCard title="Open Incidents"    value={stats?.open_incidents}   color="#f97316" />
        <StatCard title="Total Incidents"   value={stats?.total_incidents}  color="#a78bfa" />
        <StatCard title="AI Analyses"       value={stats?.total_analyses}   color="#34d399" />
        <StatCard title="Pending Analyses"  value={stats?.pending_analyses} color="#fbbf24" />
      </div>
    </Layout>
  )
}
```

---

## Frontend 6 — Security Events Page
**File:** `frontend/src/pages/SecurityEvents.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

export default function SecurityEvents() {
  const [events, setEvents]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [severity, setSeverity]   = useState('')
  const [page, setPage]           = useState(1)
  const [meta, setMeta]           = useState(null)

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ marginTop: 0 }}>Security Events</h1>
        <select
          value={severity}
          onChange={e => { setSeverity(e.target.value); setPage(1) }}
          style={{ padding: '6px 12px', background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {loading ? <p>Loading...</p> : (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#1e293b', borderRadius: 10 }}>
            <thead>
              <tr style={{ color: '#94a3b8', fontSize: 13 }}>
                {['Event Type', 'Severity', 'Source', 'IP Address', 'Occurred At'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #334155' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.map(event => (
                <tr key={event.id} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '12px 16px', fontSize: 14 }}>{event.event_type}</td>
                  <td style={{ padding: '12px 16px' }}><SeverityBadge level={event.severity} /></td>
                  <td style={{ padding: '12px 16px', fontSize: 14, color: '#94a3b8' }}>{event.source}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace' }}>{event.ip_address || '—'}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8' }}>
                    {new Date(event.occured_at).toLocaleString()}
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>No events found.</td></tr>
              )}
            </tbody>
          </table>

          {meta && (
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20 }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                style={{ padding: '6px 16px', background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, cursor: 'pointer' }}>
                Prev
              </button>
              <span style={{ color: '#94a3b8', padding: '6px 0' }}>Page {meta.current_page} of {meta.last_page}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={page === meta.last_page}
                style={{ padding: '6px 16px', background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, cursor: 'pointer' }}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </Layout>
  )
}
```

> **Concept:** `meta.current_page` / `meta.last_page` come from Laravel's paginate().  
> Laravel returns a `meta` block automatically when you use `JsonResource::collection()` with pagination.

---

## Frontend 7 — Incidents Page
**File:** `frontend/src/pages/Incidents.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

const statusColors = {
  open:          '#ef4444',
  investigating: '#f97316',
  resolved:      '#34d399',
  closed:        '#94a3b8',
}

export default function Incidents() {
  const [incidents, setIncidents]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError]   = useState('')
  const [form, setForm]             = useState({
    title: '', severity: 'medium', detected_at: '', description: '', security_event_id: '',
  })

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
      setForm({ title: '', severity: 'medium', detected_at: '', description: '', security_event_id: '' })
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ marginTop: 0 }}>Incidents</h1>
        <button onClick={() => setShowForm(!showForm)}
          style={{ padding: '8px 20px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ New Incident'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} style={{
          background: '#1e293b', padding: 24, borderRadius: 10, marginBottom: 24, display: 'grid', gap: 12
        }}>
          <h3 style={{ margin: 0 }}>Create Incident</h3>
          {formError && <p style={{ color: '#ef4444', margin: 0 }}>{formError}</p>}

          <input name="title" placeholder="Incident title *" value={form.title} onChange={handleChange} required
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }} />

          <select name="severity" value={form.severity} onChange={handleChange}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}>
            {['critical', 'high', 'medium', 'low'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <input name="detected_at" type="datetime-local" value={form.detected_at} onChange={handleChange} required
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }} />

          <input name="security_event_id" placeholder="Security Event ID (optional)" value={form.security_event_id} onChange={handleChange}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }} />

          <textarea name="description" placeholder="Description (optional)" value={form.description} onChange={handleChange} rows={3}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, resize: 'vertical' }} />

          <button type="submit" disabled={submitting}
            style={{ padding: 10, background: '#22c55e', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
            {submitting ? 'Creating...' : 'Create Incident'}
          </button>
        </form>
      )}

      {loading ? <p>Loading...</p> : (
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#1e293b', borderRadius: 10 }}>
          <thead>
            <tr style={{ color: '#94a3b8', fontSize: 13 }}>
              {['#', 'Title', 'Severity', 'Status', 'Detected', 'Action'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #334155' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {incidents.map(inc => (
              <tr key={inc.id} style={{ borderBottom: '1px solid #0f172a' }}>
                <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace' }}>{inc.incident_number}</td>
                <td style={{ padding: '12px 16px', fontSize: 14 }}>{inc.title}</td>
                <td style={{ padding: '12px 16px' }}><SeverityBadge level={inc.severity} /></td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ color: statusColors[inc.status] || '#94a3b8', fontWeight: 600, fontSize: 13 }}>
                    {inc.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8' }}>
                  {new Date(inc.detected_at).toLocaleDateString()}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {inc.status === 'open' && (
                    <button onClick={() => updateStatus(inc.id, 'investigating')}
                      style={{ padding: '4px 12px', background: '#f97316', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
                      Investigate
                    </button>
                  )}
                  {inc.status === 'investigating' && (
                    <button onClick={() => updateStatus(inc.id, 'resolved')}
                      style={{ padding: '4px 12px', background: '#34d399', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
                      Resolve
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {incidents.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>No incidents found.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </Layout>
  )
}
```

---

## Frontend 8 — AI Analysis Page
**File:** `frontend/src/pages/AiAnalysis.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import usePolling from '../hooks/usePolling'

const analysisTypes = [
  'threat_analysis',
  'log_summary',
  'incident_triage',
  'vulnerability_scan',
  'report_summary',
]

export default function AiAnalysis() {
  const [analyses, setAnalyses]     = useState([])
  const [form, setForm]             = useState({ analysis_type: 'threat_analysis', input: { prompt: '' } })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')
  const [pollingId, setPollingId]   = useState(null)
  const [pollingResult, setPollingResult] = useState(null)

  const loadAnalyses = () => {
    api.get('/api/ai-analyses').then(res => setAnalyses(res.data.data || []))
  }

  useEffect(() => { loadAnalyses() }, [])

  // Poll for result when pollingId is set
  usePolling(
    () => {
      if (!pollingId) return
      api.get(`/api/ai-analyses/${pollingId}`).then(res => {
        const data = res.data.data
        if (data.status === 'completed' || data.status === 'failed') {
          setPollingResult(data)
          setPollingId(null) // stop polling
          loadAnalyses()     // refresh list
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
      setPollingId(res.data.data.id) // start polling this ID
      setForm({ analysis_type: 'threat_analysis', input: { prompt: '' } })
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <h1 style={{ marginTop: 0 }}>AI Analysis</h1>

      {/* Submit Form */}
      <div style={{ background: '#1e293b', borderRadius: 10, padding: 24, marginBottom: 32 }}>
        <h3 style={{ marginTop: 0 }}>New Analysis</h3>
        {error && <p style={{ color: '#ef4444' }}>{error}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <select
            value={form.analysis_type}
            onChange={e => setForm({ ...form, analysis_type: e.target.value })}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}
          >
            {analysisTypes.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>

          <textarea
            placeholder="Enter your prompt... (min 10 characters)"
            value={form.input.prompt}
            onChange={e => setForm({ ...form, input: { prompt: e.target.value } })}
            rows={5}
            required
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, resize: 'vertical' }}
          />

          <button type="submit" disabled={submitting || !!pollingId}
            style={{ padding: 12, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
            {submitting ? 'Submitting...' : pollingId ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>

        {/* Polling status */}
        {pollingId && !pollingResult && (
          <div style={{ marginTop: 16, padding: 16, background: '#0f172a', borderRadius: 8, color: '#fbbf24' }}>
            AI is analyzing... polling every 3 seconds
          </div>
        )}

        {/* Result */}
        {pollingResult && (
          <div style={{
            marginTop: 16, padding: 16, background: '#0f172a', borderRadius: 8,
            borderLeft: `4px solid ${pollingResult.status === 'completed' ? '#34d399' : '#ef4444'}`
          }}>
            <p style={{ color: pollingResult.status === 'completed' ? '#34d399' : '#ef4444', fontWeight: 600 }}>
              {pollingResult.status === 'completed' ? 'Analysis Complete' : 'Analysis Failed'}
            </p>
            {pollingResult.status === 'completed' ? (
              <p style={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', margin: 0 }}>
                {pollingResult.result?.response}
              </p>
            ) : (
              <p style={{ color: '#ef4444', margin: 0 }}>
                {pollingResult.error_message || 'Unknown error.'}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Previous Analyses */}
      <h3>Previous Analyses</h3>
      <div style={{ display: 'grid', gap: 12 }}>
        {analyses.map(a => (
          <div key={a.id} style={{ background: '#1e293b', borderRadius: 8, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ color: '#38bdf8', fontSize: 13 }}>{a.analysis_type}</span>
              <span style={{ color: a.status === 'completed' ? '#34d399' : a.status === 'failed' ? '#ef4444' : '#fbbf24', fontSize: 12 }}>
                {a.status}
              </span>
            </div>
            <p style={{ color: '#94a3b8', fontSize: 12, margin: 0 }}>
              {new Date(a.created_at).toLocaleString()}
            </p>
            {a.status === 'completed' && a.result?.response && (
              <p style={{ color: '#e2e8f0', fontSize: 13, marginTop: 8, whiteSpace: 'pre-wrap' }}>
                {a.result.response.slice(0, 200)}...
              </p>
            )}
          </div>
        ))}
        {analyses.length === 0 && <p style={{ color: '#94a3b8' }}>No analyses yet.</p>}
      </div>
    </Layout>
  )
}
```

---

## Frontend 9 — Update App.jsx
**File:** `frontend/src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import SecurityEvents from './pages/SecurityEvents'
import Incidents from './pages/Incidents'
import AiAnalysis from './pages/AiAnalysis'

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard"       element={<Protected><Dashboard /></Protected>} />
          <Route path="/security-events" element={<Protected><SecurityEvents /></Protected>} />
          <Route path="/incidents"       element={<Protected><Incidents /></Protected>} />
          <Route path="/ai-analysis"     element={<Protected><AiAnalysis /></Protected>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

---

## Frontend Testing — Manual

```
Test 1 — Dashboard stats load
  → Login as admin@sentinel.dev / password
  → Go to /dashboard
  → Stats cards show counts (from seeded data)

Test 2 — Security Events list
  → Go to /security-events
  → 8 seeded events appear
  → Filter by "critical" → only critical events show
  → Pagination shows page 1 of N

Test 3 — Create Incident
  → Go to /incidents
  → Click "+ New Incident"
  → Fill form: title + severity + detected_at
  → Submit → new incident appears in list

Test 4 — Update Incident Status
  → Find incident with status "open"
  → Click "Investigate" button
  → Status changes to "investigating" in real time

Test 5 — AI Analysis
  → Go to /ai-analysis
  → Make sure Ollama is running: ollama serve
  → Make sure queue worker is running: php artisan queue:work
  → Enter prompt: "Analyze a brute force attack from IP 192.168.1.1"
  → Click Analyze
  → Status shows "Analyzing..."
  → After 10–60 seconds → result appears
  → Check previous analyses list updates

Test 6 — Audit log verify
  → After creating/updating anything
  → Run in DB: SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10;
  → Should see entries for each action
```

---

## Frontend Potential Bugs

| Bug | Cause | Fix |
|---|---|---|
| Stats show undefined | Backend /api/dashboard/stats not registered | Add route + controller |
| Incidents list empty after create | `load()` not called after POST | Call `load()` in handleCreate success |
| AI analysis never completes | Queue worker not running | Run `php artisan queue:work` in terminal |
| Polling continues after completion | `setPollingId(null)` not called | Ensure it's called when status = completed/failed |
| `meta` pagination undefined | Backend not returning meta | Use `JsonResource::collection($paginated)` — adds meta automatically |
| `datetime-local` format mismatch | Frontend sends `2026-11-27T10:00` but Laravel expects `Y-m-d H:i:s` | Add `date` rule — Laravel accepts both formats |
| Sidebar logout not working | `logout()` from context not async-awaited | Sidebar calls `logout()` — it's async, add `await` |

---

## Architectural Decisions — Day 2

**1. Observer over manual audit logging**  
You cannot forget to call an observer. You can forget to call a service method.

**2. No `updated_at` in AuditLog**  
Audit logs are write-once. If you could update an audit log, an attacker could cover their tracks. Immutability = integrity.

**3. Polymorphic audit table vs separate tables**  
One `audit_logs` table covers SecurityEvent, Incident, everything — using `auditable_type` + `auditable_id`. Alternative is `security_event_logs`, `incident_logs` etc. — doesn't scale. One table wins.

**4. Stats endpoint vs client aggregation**  
Client making 4 API calls to get 4 counts = 4 round trips. One `/api/dashboard/stats` = 1 round trip, 4 DB queries inside. Much faster.

**5. Polling for AI instead of WebSockets**  
WebSockets need Laravel Reverb + Redis + extra config. Polling needs zero infra. For MVP with low user count, polling at 3 second intervals is perfectly fine.

**6. Dark theme for security dashboard**  
Every professional SIEM tool uses dark theme. High contrast improves readability of severity colors (red/orange/yellow/green) which carry critical meaning.

---

## End of Day 2 Checklist

```
BACKEND:
[ ] Logout test fixed — uses actingAs($user, 'web')
[ ] php artisan test --filter LoginTest — all 8 pass
[ ] DashboardController created
[ ] GET /api/dashboard/stats route added
[ ] AuditLog model created — $timestamps = false
[ ] SecurityEventObserver created
[ ] IncidentObserver created
[ ] Both observers registered in AppServiceProvider boot()
[ ] Create a security event → check audit_logs table — entry exists
[ ] Update incident status → check audit_logs — old + new values stored

FRONTEND:
[ ] SeverityBadge component created
[ ] Sidebar component created
[ ] Layout component created
[ ] usePolling hook created
[ ] Dashboard.jsx created — stats cards load from API
[ ] SecurityEvents.jsx — list loads, severity filter works, pagination works
[ ] Incidents.jsx — list loads, create form works, status update works
[ ] AiAnalysis.jsx — submit works, polling works, result displays
[ ] App.jsx updated with all 4 new routes
[ ] npm run dev — no console errors
[ ] All 6 manual tests pass

SERVICES RUNNING FOR FULL TEST:
[ ] php artisan serve --port=8000
[ ] php artisan queue:work
[ ] ollama serve
[ ] npm run dev (frontend)
```

**Day 2 complete = working dashboard with live data, audit trail, and AI analysis.**  
Day 3 = AuditLog viewer page + polish + end-to-end test + MVP complete.
