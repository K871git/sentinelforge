# SentinelForge — Day 3: MVP Final Sprint
**Date:** Monday  
**Goal:** MVP complete — Incident detail + Audit trail + Vulnerabilities + Checklist + Agent ingest endpoint + Full end-to-end test  
**Assumes:** Day 1 (APIs + React auth) + Day 2 (Observers + Dashboard + Events + Incidents + AI) all done

---

## Day 3 Snapshot — What You're Finishing Today

```
DAY 1 ✓  SecurityEvents API | Incidents API | Investigations API | Auth | React base
DAY 2 ✓  AuditLog + Observers | Dashboard | SecurityEvents page | Incidents page | AI Analysis
DAY 3 →  Finish this:
         BACKEND                              FRONTEND
         ─────────────────────────────        ──────────────────────────────────
         Vulnerability model + GET API        Fix bugs from Day 1 & 2
         SecurityChecklist model + GET API    Incident Detail page (full view)
         AuditLog API (read-only trail)       AuditLogs page (chain of custody)
         Agent register + bulk ingest         Vulnerabilities page
         Complete routes/api.php              Checklist page
                                              Update Sidebar + App.jsx
                                              End-to-end test
                                              Phase 2 plan
```

After today: a working, login-protected, data-driven security dashboard. Ready to demo to a customer.

---

## Concepts for Day 3

### 1. Sanctum Dual Auth — Session vs API Token

Day 1-2 dashboard uses **session auth** (cookie). The agent exe cannot use cookies — it has no browser.

```
DASHBOARD (React):                     AGENT EXE (runs on each PC):
  GET /sanctum/csrf-cookie               No browser, no session
  POST /api/login                        Uses Bearer token instead
  → Session cookie set                   
  → All requests send cookie             Authorization: Bearer eyJ0...
  → Sanctum reads session                → Sanctum reads token
  → auth()->user() ✓                     → auth()->user() ✓
  
Same middleware: auth:sanctum handles BOTH transparently.
Session cookie check → if none, Bearer token check → if neither → 401.
```

**How agent token is created:**
```php
// Admin registers each PC agent → gets a token
$user = User::where('email', 'admin@sentinel.dev')->first();
$token = $user->createToken('CLASSROOM-PC-07');
// token->plainTextToken = "1|abc123..." → stored on agent machine
```

This is Sanctum Personal Access Tokens — built in, no extra package.

---

### 2. Bulk Insert for Performance

Agent sends 100 events every 30 seconds. Never insert them one by one.

```php
// BAD — 100 queries for 100 events
foreach ($events as $event) {
    SecurityEvent::create($event);  // 1 query each = N queries total
}

// GOOD — 1 query for 100 events
SecurityEvent::insert($events);    // bulk insert = 1 query

// BUT: insert() bypasses model events (observers won't fire)
// For MVP this is fine — audit log the ingest action itself, not each event
// Phase 2: use upsert() or chunk insert with observer awareness
```

---

### 3. React Router `useParams` — Reading URL Parameters

For `/incidents/3` — how React gets the `3`:

```jsx
import { useParams } from 'react-router-dom'

export default function IncidentDetail() {
  const { id } = useParams()   // id = "3" (string — parseInt if needed)
  // Now fetch: GET /api/incidents/3
}
```

Route must be defined as: `<Route path="/incidents/:id" element={...} />`

---

### 4. MVP Gate — What Makes This "Shippable"

An MVP is not perfect. It is the minimum product that proves value.

```
SentinelForge MVP Gate:
  ✓ Admin can log in securely
  ✓ Dashboard shows live event and incident counts
  ✓ Security events visible (even if from seed data for now)
  ✓ Incidents can be created, investigated, resolved
  ✓ AI can analyze any security event or incident
  ✓ Audit trail proves nothing was tampered with
  ✓ Known vulnerabilities visible to admin
  ✓ Security hardening checklist visible
  ✓ Agent endpoint ready to receive real data from client exe
  
NOT required for MVP:
  × Real-time WebSocket push
  × Automated detection rules engine
  × Multi-tenancy
  × PDF report generation
  × Email alerts
  
These are Phase 2.
```

---

---

# BACKEND — DAY 3

---

## Backend 1 — Vulnerability Model

**File:** `backend/app/Models/Vulnerability.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vulnerability extends Model
{
    protected $fillable = [
        'cve_id',
        'title',
        'description',
        'severity',
        'cvss_score',
        'affected_product',
        'affected_version',
        'remediation',
        'references',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'references'   => 'array',
            'published_at' => 'datetime',
            'cvss_score'   => 'float',
        ];
    }
}
```

**File:** `backend/app/Http/Resources/VulnerabilityResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VulnerabilityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'cve_id'           => $this->cve_id,
            'title'            => $this->title,
            'description'      => $this->description,
            'severity'         => $this->severity,
            'cvss_score'       => $this->cvss_score,
            'affected_product' => $this->affected_product,
            'affected_version' => $this->affected_version,
            'remediation'      => $this->remediation,
            'references'       => $this->references,
            'published_at'     => $this->published_at?->toDateString(),
        ];
    }
}
```

**File:** `backend/app/Http/Controllers/Api/V1/VulnerabilityController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\VulnerabilityResource;
use App\Models\Vulnerability;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class VulnerabilityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $vulns = Vulnerability::query()
            ->when($request->severity, fn($q, $v) => $q->where('severity', $v))
            ->orderByDesc('cvss_score')
            ->paginate(15);

        return VulnerabilityResource::collection($vulns);
    }

    public function show(Vulnerability $vulnerability): JsonResponse
    {
        return response()->json([
            'status' => true,
            'data'   => new VulnerabilityResource($vulnerability),
        ]);
    }
}
```

---

## Backend 2 — SecurityChecklist Model

**File:** `backend/app/Models/SecurityChecklist.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SecurityChecklist extends Model
{
    protected $fillable = [
        'checklist_key',
        'category',
        'title',
        'description',
        'guidance',
        'severity',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active'  => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
```

**File:** `backend/app/Http/Resources/SecurityChecklistResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecurityChecklistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'checklist_key' => $this->checklist_key,
            'category'      => $this->category,
            'title'         => $this->title,
            'description'   => $this->description,
            'guidance'      => $this->guidance,
            'severity'      => $this->severity,
            'is_active'     => $this->is_active,
            'sort_order'    => $this->sort_order,
        ];
    }
}
```

**File:** `backend/app/Http/Controllers/Api/V1/SecurityChecklistController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SecurityChecklistResource;
use App\Models\SecurityChecklist;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SecurityChecklistController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $items = SecurityChecklist::where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return SecurityChecklistResource::collection($items);
    }
}
```

> **Why no pagination on checklist?** It has exactly 10 items — always a fixed small list. `get()` is fine.  
> Pagination overhead (meta, links) is unnecessary for 10 records.

---

## Backend 3 — AuditLog API (Read-Only Trail)

**File:** `backend/app/Http/Resources/AuditLogResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Strip namespace from model class — "App\Models\SecurityEvent" → "SecurityEvent"
        $modelName = $this->auditable_type
            ? class_basename($this->auditable_type)
            : null;

        return [
            'id'             => $this->id,
            'user'           => $this->user?->name ?? 'System',
            'action'         => $this->action,
            'model'          => $modelName,
            'model_id'       => $this->auditable_id,
            'old_values'     => $this->old_values,
            'new_values'     => $this->new_values,
            'ip_address'     => $this->ip_address,
            'created_at'     => $this->created_at?->toISOString(),
        ];
    }
}
```

**File:** `backend/app/Http/Controllers/Api/V1/AuditLogController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AuditLogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $logs = AuditLog::with('user')
            ->when($request->action, fn($q, $v) => $q->where('action', $v))
            ->when($request->model, fn($q, $v) => $q->where('auditable_type', 'like', "%{$v}%"))
            ->orderByDesc('created_at')
            ->paginate(20);

        return AuditLogResource::collection($logs);
    }
}
```

> **Why `class_basename()` in Resource?**  
> `auditable_type` stores the full class path: `App\Models\SecurityEvent`.  
> On the UI you show just `SecurityEvent` — `class_basename()` strips everything before the last `\`.

---

## Backend 4 — Agent Registration + Bulk Event Ingest

This is the most important backend addition for Day 3. The client exe will call these endpoints.

**File:** `backend/app/Http/Controllers/Api/V1/AgentController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SecurityEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AgentController extends Controller
{
    /**
     * Register a new agent machine and issue a Sanctum API token.
     * Called ONCE during agent installation by the admin.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'machine_name' => ['required', 'string', 'max:100'],
            'machine_ip'   => ['required', 'ip'],
        ]);

        // Token name encodes the machine — easy to identify and revoke
        $tokenName = "agent:{$validated['machine_name']}:{$validated['machine_ip']}";

        // Revoke any existing token for this machine (re-registration)
        $request->user()->tokens()->where('name', $tokenName)->delete();

        $token = $request->user()->createToken($tokenName);

        Log::info('[Agent] Registered', [
            'machine_name' => $validated['machine_name'],
            'machine_ip'   => $validated['machine_ip'],
            'user_id'      => $request->user()->id,
        ]);

        return response()->json([
            'status'       => true,
            'message'      => 'Agent registered. Store this token securely — it will not be shown again.',
            'token'        => $token->plainTextToken,
            'machine_name' => $validated['machine_name'],
        ], 201);
    }

    /**
     * Receive a batch of security events from an agent machine.
     * Called every 30 seconds by the agent exe.
     */
    public function ingest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'events'                  => ['required', 'array', 'min:1', 'max:500'],
            'events.*.event_type'     => ['required', 'string', 'max:100'],
            'events.*.severity'       => ['required', 'string', 'in:low,medium,high,critical'],
            'events.*.source'         => ['required', 'string', 'max:100'],
            'events.*.action'         => ['required', 'string', 'max:150'],
            'events.*.description'    => ['nullable', 'string'],
            'events.*.ip_address'     => ['nullable', 'ip'],
            'events.*.metadata'       => ['nullable', 'array'],
            'events.*.occured_at'     => ['required', 'date'],
        ]);

        $userId = $request->user()->id;
        $now    = now();

        // Prepare rows for bulk insert — attach user_id and timestamps
        $rows = array_map(function ($event) use ($userId, $now) {
            return array_merge($event, [
                'user_id'    => $userId,
                'metadata'   => isset($event['metadata']) ? json_encode($event['metadata']) : null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }, $validated['events']);

        // Bulk insert — one query for all events (fast, no N+1)
        DB::table('security_events')->insert($rows);

        $count = count($rows);

        Log::info('[Agent] Events ingested', [
            'count'   => $count,
            'user_id' => $userId,
        ]);

        return response()->json([
            'status'  => true,
            'created' => $count,
            'message' => "{$count} events ingested.",
        ]);
    }
}
```

> **Why `DB::table()->insert()` and not `SecurityEvent::insert()`?**  
> `DB::table()` bypasses Eloquent entirely — no observers fire, no model events.  
> This is intentional. We don't want 100 audit log entries for 100 agent events on every batch.  
> The agent ingest itself is the audit event — log it once, not per row.
>
> **Why max 500 events per batch?**  
> Prevents a single request from overwhelming the DB. 500 events × ~1KB = 500KB payload max.  
> At 30-second intervals, 500 events/batch = 1000 events/minute per machine — way more than a machine generates.

---

## Backend 5 — Complete routes/api.php

Replace the entire file. This is the definitive MVP routes:

**File:** `backend/routes/api.php`

```php
<?php

use App\Http\Controllers\Api\V1\AgentController;
use App\Http\Controllers\Api\V1\AiAnalysisController;
use App\Http\Controllers\Api\V1\AuditLogController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\IncidentController;
use App\Http\Controllers\Api\V1\InvestigationController;
use App\Http\Controllers\Api\V1\SecurityChecklistController;
use App\Http\Controllers\Api\V1\SecurityEventController;
use App\Http\Controllers\Api\V1\VulnerabilityController;
use Illuminate\Support\Facades\Route;

// ─── Public ─────────────────────────────────────────────────────────────────
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/login',    [AuthController::class, 'login'])->middleware('throttle:login');

// ─── Authenticated (session OR Bearer token) ─────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::get('/user',    [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Security Events
    Route::get('/security-events',      [SecurityEventController::class, 'index']);
    Route::post('/security-events',     [SecurityEventController::class, 'store']);
    Route::get('/security-events/{id}', [SecurityEventController::class, 'show']);

    // Incidents
    Route::get('/incidents',            [IncidentController::class, 'index']);
    Route::post('/incidents',           [IncidentController::class, 'store']);
    Route::get('/incidents/{incident}', [IncidentController::class, 'show']);
    Route::put('/incidents/{incident}', [IncidentController::class, 'update']);

    // Investigations (nested under incident)
    Route::get('/incidents/{incident}/investigations',  [InvestigationController::class, 'index']);
    Route::post('/incidents/{incident}/investigations', [InvestigationController::class, 'store']);
    Route::get('/investigations/{id}',                 [InvestigationController::class, 'show']);

    // AI Analyses
    Route::get('/ai-analyses',      [AiAnalysisController::class, 'index']);
    Route::post('/ai-analyses',     [AiAnalysisController::class, 'store']);
    Route::get('/ai-analyses/{id}', [AiAnalysisController::class, 'show']);

    // Audit Logs (read-only)
    Route::get('/audit-logs', [AuditLogController::class, 'index']);

    // Vulnerabilities (read-only for MVP)
    Route::get('/vulnerabilities',                       [VulnerabilityController::class, 'index']);
    Route::get('/vulnerabilities/{vulnerability}',       [VulnerabilityController::class, 'show']);

    // Security Checklist (read-only for MVP)
    Route::get('/checklists', [SecurityChecklistController::class, 'index']);

    // Agent (admin registers machines + machines ingest events)
    Route::post('/agent/register',      [AgentController::class, 'register']);
    Route::post('/agent/events/bulk',   [AgentController::class, 'ingest']);
});
```

---

## Backend 6 — Artisan Commands for Day 3

```bash
# Create models
php artisan make:model Vulnerability
php artisan make:model SecurityChecklist

# Create resources
php artisan make:resource VulnerabilityResource
php artisan make:resource SecurityChecklistResource
php artisan make:resource AuditLogResource

# Create controllers
php artisan make:controller Api/V1/VulnerabilityController
php artisan make:controller Api/V1/SecurityChecklistController
php artisan make:controller Api/V1/AuditLogController
php artisan make:controller Api/V1/AgentController

# Run all tests (should all pass)
php artisan test

# Seed fresh (all 13 seeders)
php artisan migrate:fresh --seed

# Verify agent endpoint works (after server started)
# Step 1: login to get session
# Step 2: POST /api/agent/register { machine_name: "PC-01", machine_ip: "192.168.1.1" }
# Step 3: Copy the token
# Step 4: POST /api/agent/events/bulk with Bearer token (no cookie needed)
```

---

## Backend 7 — Backend MVP Verification

```bash
# Start all services
php artisan serve --port=8000
php artisan queue:work         # for AI jobs
ollama serve                   # for AI analysis

# Then verify these 10 endpoints return 200:
GET  /api/dashboard/stats        → 6 stats cards data
GET  /api/security-events        → 17 seeded events, paginated
GET  /api/incidents              → 5 seeded incidents
GET  /api/incidents/2            → Full incident with investigations loaded
GET  /api/incidents/2/investigations → 2 investigation notes
GET  /api/ai-analyses            → 4 seeded analyses
GET  /api/audit-logs             → 8 audit log entries
GET  /api/vulnerabilities        → 6 CVEs ordered by cvss_score desc
GET  /api/checklists             → 10 checklist items ordered by sort_order

POST /api/agent/register         → token returned
POST /api/agent/events/bulk      → { created: N } with Bearer token
```

---

---

# FRONTEND — DAY 3

---

## New Files + Changes

```
frontend/src/
├── components/
│   ├── Layout.jsx          ← EXISTS Day 2
│   ├── Sidebar.jsx         ← UPDATE — add new nav links + fix async logout
│   ├── SeverityBadge.jsx   ← EXISTS Day 2
│   └── Toast.jsx           ← NEW — simple notification
├── hooks/
│   └── usePolling.js       ← EXISTS Day 2
├── pages/
│   ├── Dashboard.jsx        ← EXISTS Day 2
│   ├── SecurityEvents.jsx   ← EXISTS Day 2
│   ├── Incidents.jsx        ← EXISTS Day 2
│   ├── AiAnalysis.jsx       ← EXISTS Day 2
│   ├── IncidentDetail.jsx   ← NEW — full incident view + investigations
│   ├── AuditLogs.jsx        ← NEW — immutable trail viewer
│   ├── Vulnerabilities.jsx  ← NEW — CVE list
│   └── Checklist.jsx        ← NEW — security hardening list
└── App.jsx                  ← UPDATE — add all new routes
```

---

## Fix 1 — Sidebar: Async Logout + New Nav Links

**File:** `frontend/src/components/Sidebar.jsx`

```jsx
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard',       label: 'Dashboard',         icon: '□' },
  { to: '/security-events', label: 'Security Events',   icon: '⚡' },
  { to: '/incidents',       label: 'Incidents',          icon: '🚨' },
  { to: '/vulnerabilities', label: 'Vulnerabilities',   icon: '🛡' },
  { to: '/checklist',       label: 'Checklist',          icon: '✓' },
  { to: '/ai-analysis',     label: 'AI Analysis',       icon: '◈' },
  { to: '/audit-logs',      label: 'Audit Trail',       icon: '◎' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()

  // FIX: logout is async — must await it, then it sets user to null
  const handleLogout = async () => {
    await logout()
  }

  return (
    <div style={{
      width: 230,
      minHeight: '100vh',
      background: '#1e293b',
      color: '#e2e8f0',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      flexShrink: 0,
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #334155' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#ef4444', fontSize: 18 }}>◈</span>
          <h2 style={{ color: '#38bdf8', margin: 0, fontSize: 17 }}>SentinelForge</h2>
        </div>
        <p style={{ color: '#94a3b8', fontSize: 12, margin: '6px 0 0' }}>
          {user?.name}
        </p>
        <p style={{ color: '#475569', fontSize: 11, margin: '2px 0 0' }}>
          {user?.email}
        </p>
      </div>

      <nav style={{ flex: 1, padding: '12px 0' }}>
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 20px',
              color: isActive ? '#38bdf8' : '#94a3b8',
              background: isActive ? '#0f172a' : 'transparent',
              textDecoration: 'none',
              fontSize: 13,
              borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent',
              transition: 'all 0.15s',
            })}
          >
            <span style={{ fontSize: 14 }}>{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid #334155' }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '8px',
            background: '#7f1d1d',
            color: '#fca5a5',
            border: '1px solid #991b1b',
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

## Fix 2 — App.jsx: Remove `require`, Add All Routes

**File:** `frontend/src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

import Login           from './pages/Login'
import Register        from './pages/Register'
import Dashboard       from './pages/Dashboard'
import SecurityEvents  from './pages/SecurityEvents'
import Incidents       from './pages/Incidents'
import IncidentDetail  from './pages/IncidentDetail'
import AiAnalysis      from './pages/AiAnalysis'
import AuditLogs       from './pages/AuditLogs'
import Vulnerabilities from './pages/Vulnerabilities'
import Checklist       from './pages/Checklist'

function P({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected */}
          <Route path="/dashboard"          element={<P><Dashboard /></P>} />
          <Route path="/security-events"    element={<P><SecurityEvents /></P>} />
          <Route path="/incidents"          element={<P><Incidents /></P>} />
          <Route path="/incidents/:id"      element={<P><IncidentDetail /></P>} />
          <Route path="/vulnerabilities"    element={<P><Vulnerabilities /></P>} />
          <Route path="/checklist"          element={<P><Checklist /></P>} />
          <Route path="/ai-analysis"        element={<P><AiAnalysis /></P>} />
          <Route path="/audit-logs"         element={<P><AuditLogs /></P>} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

---

## Frontend 1 — Toast Component (Simple Notifications)

**File:** `frontend/src/components/Toast.jsx`

```jsx
import { useEffect } from 'react'

const typeStyles = {
  success: { background: '#14532d', color: '#86efac', border: '1px solid #166534' },
  error:   { background: '#7f1d1d', color: '#fca5a5', border: '1px solid #991b1b' },
  info:    { background: '#1e3a5f', color: '#93c5fd', border: '1px solid #1d4ed8' },
}

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500)
    return () => clearTimeout(timer)
  }, [onClose])

  if (!message) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      right: 24,
      padding: '12px 20px',
      borderRadius: 8,
      fontSize: 14,
      zIndex: 9999,
      cursor: 'pointer',
      maxWidth: 360,
      ...typeStyles[type],
    }} onClick={onClose}>
      {message}
    </div>
  )
}
```

**How to use in any page:**
```jsx
import Toast from '../components/Toast'

// In component:
const [toast, setToast] = useState(null)

// After action:
setToast({ message: 'Incident created.', type: 'success' })

// In JSX:
{toast && <Toast {...toast} onClose={() => setToast(null)} />}
```

---

## Frontend 2 — Incident Detail Page

**File:** `frontend/src/pages/IncidentDetail.jsx`

```jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'
import Toast from '../components/Toast'

const statusColors = {
  open:          '#ef4444',
  investigating: '#f97316',
  resolved:      '#34d399',
  closed:        '#94a3b8',
}

const nextStatus = {
  open:          'investigating',
  investigating: 'resolved',
  resolved:      'closed',
}

const nextLabel = {
  open:          'Start Investigation',
  investigating: 'Mark Resolved',
  resolved:      'Close',
}

export default function IncidentDetail() {
  const { id }       = useParams()
  const navigate     = useNavigate()
  const [incident, setIncident]     = useState(null)
  const [loading, setLoading]       = useState(true)
  const [toast, setToast]           = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm]             = useState({
    activity_type: 'log_review',
    notes:         '',
    findings:      '',
    status:        'in_progress',
  })

  const load = () => {
    api.get(`/api/incidents/${id}`)
      .then(res => setIncident(res.data.data))
      .catch(() => navigate('/incidents'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  const handleStatusChange = async () => {
    const next = nextStatus[incident.status]
    if (!next) return
    await api.put(`/api/incidents/${incident.id}`, { status: next })
    setToast({ message: `Status updated to ${next}.`, type: 'success' })
    load()
  }

  const handleAddNote = async e => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post(`/api/incidents/${id}/investigations`, form)
      setForm({ activity_type: 'log_review', notes: '', findings: '', status: 'in_progress' })
      setToast({ message: 'Investigation note added.', type: 'success' })
      load()
    } catch {
      setToast({ message: 'Failed to add note.', type: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Layout><p>Loading...</p></Layout>
  if (!incident) return null

  const investigations = incident.investigations || []

  return (
    <Layout>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Back link */}
      <button onClick={() => navigate('/incidents')}
        style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0, marginBottom: 20, fontSize: 13 }}>
        ← Back to Incidents
      </button>

      {/* Incident Header */}
      <div style={{ background: '#1e293b', borderRadius: 10, padding: 24, marginBottom: 24, borderLeft: `4px solid ${statusColors[incident.status]}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <p style={{ color: '#94a3b8', margin: '0 0 4px', fontSize: 13, fontFamily: 'monospace' }}>
              {incident.incident_number}
            </p>
            <h2 style={{ margin: '0 0 12px', fontSize: 20 }}>{incident.title}</h2>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <SeverityBadge level={incident.severity} />
              <span style={{ color: statusColors[incident.status], fontWeight: 600, fontSize: 13 }}>
                {incident.status}
              </span>
              {incident.detected_at && (
                <span style={{ color: '#94a3b8', fontSize: 12 }}>
                  Detected: {new Date(incident.detected_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Status Action Button */}
          {nextStatus[incident.status] && (
            <button onClick={handleStatusChange} style={{
              padding: '8px 20px',
              background: '#3b82f6',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 13,
              whiteSpace: 'nowrap',
            }}>
              {nextLabel[incident.status]}
            </button>
          )}
        </div>

        {incident.description && (
          <p style={{ color: '#94a3b8', marginTop: 16, marginBottom: 0, fontSize: 14, lineHeight: 1.6 }}>
            {incident.description}
          </p>
        )}

        {/* Meta info */}
        <div style={{ display: 'flex', gap: 24, marginTop: 16, flexWrap: 'wrap' }}>
          {incident.reported_by && (
            <span style={{ color: '#94a3b8', fontSize: 12 }}>Reported by: <b style={{ color: '#e2e8f0' }}>{incident.reported_by}</b></span>
          )}
          {incident.assigned_to && (
            <span style={{ color: '#94a3b8', fontSize: 12 }}>Assigned to: <b style={{ color: '#e2e8f0' }}>{incident.assigned_to}</b></span>
          )}
          {incident.resolved_at && (
            <span style={{ color: '#34d399', fontSize: 12 }}>Resolved: {new Date(incident.resolved_at).toLocaleString()}</span>
          )}
        </div>
      </div>

      {/* Linked Security Event */}
      {incident.security_event && (
        <div style={{ background: '#1e293b', borderRadius: 10, padding: 20, marginBottom: 24 }}>
          <h4 style={{ color: '#94a3b8', margin: '0 0 8px', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
            Linked Security Event
          </h4>
          <p style={{ margin: 0, fontSize: 14 }}>
            #{incident.security_event.id} — <span style={{ color: '#38bdf8' }}>{incident.security_event.event_type}</span>
          </p>
        </div>
      )}

      {/* Investigation Timeline */}
      <h3 style={{ color: '#94a3b8', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>
        Investigation Timeline ({investigations.length})
      </h3>

      {investigations.length === 0 ? (
        <div style={{ background: '#1e293b', borderRadius: 10, padding: 24, textAlign: 'center', color: '#475569', marginBottom: 24 }}>
          No investigation notes yet. Add the first note below.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 1, marginBottom: 24 }}>
          {investigations.map((inv, idx) => (
            <div key={inv.id} style={{
              background: '#1e293b',
              borderRadius: idx === 0 ? '10px 10px 0 0' : idx === investigations.length - 1 ? '0 0 10px 10px' : 0,
              padding: 20,
              borderLeft: `3px solid ${inv.status === 'completed' ? '#34d399' : inv.status === 'on_hold' ? '#fbbf24' : '#38bdf8'}`,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ color: '#38bdf8', fontSize: 13, fontWeight: 600 }}>
                  {inv.activity_type.replace('_', ' ')}
                </span>
                <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#94a3b8' }}>
                  {inv.investigator && <span>by {inv.investigator}</span>}
                  <span>{new Date(inv.created_at).toLocaleString()}</span>
                  <span style={{
                    color: inv.status === 'completed' ? '#34d399' : '#fbbf24',
                    fontWeight: 600,
                  }}>{inv.status}</span>
                </div>
              </div>

              {inv.notes && (
                <p style={{ color: '#e2e8f0', fontSize: 14, margin: '0 0 8px', lineHeight: 1.6 }}>
                  {inv.notes}
                </p>
              )}

              {inv.findings && (
                <div style={{ background: '#0f172a', borderRadius: 6, padding: '10px 14px', marginTop: 8 }}>
                  <p style={{ color: '#fbbf24', fontSize: 12, margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Findings
                  </p>
                  <p style={{ color: '#e2e8f0', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
                    {inv.findings}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Investigation Note Form */}
      <div style={{ background: '#1e293b', borderRadius: 10, padding: 24 }}>
        <h4 style={{ margin: '0 0 16px', fontSize: 15 }}>Add Investigation Note</h4>
        <form onSubmit={handleAddNote} style={{ display: 'grid', gap: 12 }}>
          <select
            value={form.activity_type}
            onChange={e => setForm({ ...form, activity_type: e.target.value })}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}
          >
            {['log_review', 'forensics', 'containment', 'remediation', 'interview', 'network_analysis', 'malware_analysis'].map(t => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>

          <textarea
            placeholder="Notes — what did you do? what did you find?"
            value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })}
            rows={3}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, resize: 'vertical' }}
          />

          <textarea
            placeholder="Findings — conclusions and evidence (optional)"
            value={form.findings}
            onChange={e => setForm({ ...form, findings: e.target.value })}
            rows={2}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, resize: 'vertical' }}
          />

          <select
            value={form.status}
            onChange={e => setForm({ ...form, status: e.target.value })}
            style={{ padding: 10, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}
          >
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="on_hold">On Hold</option>
          </select>

          <button type="submit" disabled={submitting || !form.notes.trim()}
            style={{ padding: 10, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
            {submitting ? 'Adding...' : 'Add Note'}
          </button>
        </form>
      </div>
    </Layout>
  )
}
```

**Update Incidents.jsx** — make incident number a clickable link:

In `Incidents.jsx`, the table row for incident number column, change:

```jsx
// BEFORE:
<td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace' }}>
  {inc.incident_number}
</td>

// AFTER:
<td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace' }}>
  <a href={`/incidents/${inc.id}`}
     style={{ color: '#38bdf8', textDecoration: 'none' }}
     onClick={e => { e.preventDefault(); navigate(`/incidents/${inc.id}`) }}>
    {inc.incident_number}
  </a>
</td>
```

Add `import { useNavigate } from 'react-router-dom'` at top and `const navigate = useNavigate()` inside component.

---

## Frontend 3 — AuditLogs Page

**File:** `frontend/src/pages/AuditLogs.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'

const actionColors = {
  created: '#34d399',
  updated: '#fbbf24',
  deleted: '#ef4444',
}

export default function AuditLogs() {
  const [logs, setLogs]       = useState([])
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage]       = useState(1)
  const [action, setAction]   = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (action) params.append('action', action)

    api.get(`/api/audit-logs?${params}`)
      .then(res => {
        setLogs(res.data.data || [])
        setMeta(res.data.meta)
      })
      .finally(() => setLoading(false))
  }, [page, action])

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ marginTop: 0, marginBottom: 4 }}>Audit Trail</h1>
          <p style={{ color: '#94a3b8', margin: 0, fontSize: 13 }}>
            Immutable record of every change. Cannot be edited.
          </p>
        </div>
        <select
          value={action}
          onChange={e => { setAction(e.target.value); setPage(1) }}
          style={{ padding: '6px 12px', background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6 }}
        >
          <option value="">All Actions</option>
          <option value="created">Created</option>
          <option value="updated">Updated</option>
          <option value="deleted">Deleted</option>
        </select>
      </div>

      {loading ? <p>Loading...</p> : (
        <>
          <div style={{ display: 'grid', gap: 1 }}>
            {logs.map((log, idx) => (
              <div key={log.id} style={{
                background: '#1e293b',
                padding: '14px 20px',
                borderRadius: idx === 0 ? '10px 10px 0 0' : idx === logs.length - 1 ? '0 0 10px 10px' : 0,
                display: 'grid',
                gridTemplateColumns: '90px 80px 130px 1fr 120px',
                gap: 16,
                alignItems: 'center',
                fontSize: 13,
              }}>
                {/* Action badge */}
                <span style={{
                  color: actionColors[log.action] || '#94a3b8',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  fontSize: 11,
                  letterSpacing: 0.5,
                }}>
                  {log.action}
                </span>

                {/* Model */}
                <span style={{ color: '#38bdf8', fontFamily: 'monospace', fontSize: 12 }}>
                  {log.model}#{log.model_id}
                </span>

                {/* User */}
                <span style={{ color: '#e2e8f0' }}>
                  {log.user || 'System'}
                </span>

                {/* Changes */}
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {log.action === 'updated' && log.old_values && log.new_values ? (
                    Object.keys(log.new_values).map(key => (
                      <span key={key} style={{ marginRight: 12 }}>
                        <span style={{ color: '#ef4444' }}>{String(log.old_values[key])?.slice(0, 20)}</span>
                        <span style={{ color: '#475569' }}> → </span>
                        <span style={{ color: '#34d399' }}>{String(log.new_values[key])?.slice(0, 20)}</span>
                      </span>
                    ))
                  ) : (
                    <span>{log.action === 'created' ? 'Record created' : log.action === 'deleted' ? 'Record deleted' : ''}</span>
                  )}
                </div>

                {/* Timestamp */}
                <span style={{ color: '#475569', fontSize: 12, fontFamily: 'monospace', textAlign: 'right' }}>
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}

            {logs.length === 0 && (
              <div style={{ background: '#1e293b', borderRadius: 10, padding: 40, textAlign: 'center', color: '#475569' }}>
                No audit log entries found.
              </div>
            )}
          </div>

          {meta && meta.last_page > 1 && (
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20 }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                style={{ padding: '6px 16px', background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, cursor: 'pointer' }}>
                Prev
              </button>
              <span style={{ color: '#94a3b8', padding: '6px 0' }}>
                Page {meta.current_page} of {meta.last_page} ({meta.total} entries)
              </span>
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

---

## Frontend 4 — Vulnerabilities Page

**File:** `frontend/src/pages/Vulnerabilities.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

export default function Vulnerabilities() {
  const [vulns, setVulns]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [severity, setSeverity] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [page, setPage]         = useState(1)
  const [meta, setMeta]         = useState(null)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page })
    if (severity) params.append('severity', severity)

    api.get(`/api/vulnerabilities?${params}`)
      .then(res => {
        setVulns(res.data.data || [])
        setMeta(res.data.meta)
      })
      .finally(() => setLoading(false))
  }, [severity, page])

  return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ marginTop: 0, marginBottom: 4 }}>Vulnerabilities</h1>
          <p style={{ color: '#94a3b8', margin: 0, fontSize: 13 }}>
            Known CVEs affecting your infrastructure.
          </p>
        </div>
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
        <div style={{ display: 'grid', gap: 1 }}>
          {vulns.map((vuln, idx) => (
            <div key={vuln.id}
              style={{
                background: '#1e293b',
                borderRadius: idx === 0 ? '10px 10px 0 0' : idx === vulns.length - 1 && expanded !== vuln.id ? '0 0 10px 10px' : 0,
              }}
            >
              {/* Row */}
              <div
                onClick={() => setExpanded(expanded === vuln.id ? null : vuln.id)}
                style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'center' }}
              >
                <span style={{ fontFamily: 'monospace', color: '#38bdf8', fontSize: 13, minWidth: 160 }}>
                  {vuln.cve_id || '—'}
                </span>
                <span style={{ flex: 1, fontSize: 14, color: '#e2e8f0' }}>{vuln.title}</span>
                <SeverityBadge level={vuln.severity} />
                {vuln.cvss_score && (
                  <span style={{
                    color: vuln.cvss_score >= 9 ? '#ef4444' : vuln.cvss_score >= 7 ? '#f97316' : '#94a3b8',
                    fontWeight: 700,
                    fontSize: 14,
                    minWidth: 36,
                    textAlign: 'right',
                  }}>
                    {vuln.cvss_score}
                  </span>
                )}
                <span style={{ color: '#475569', fontSize: 18 }}>
                  {expanded === vuln.id ? '▲' : '▼'}
                </span>
              </div>

              {/* Expanded details */}
              {expanded === vuln.id && (
                <div style={{
                  padding: '0 20px 20px',
                  borderTop: '1px solid #334155',
                  display: 'grid',
                  gap: 16,
                }}>
                  <div style={{ paddingTop: 16 }}>
                    <p style={{ color: '#94a3b8', fontSize: 12, margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Affected</p>
                    <p style={{ color: '#e2e8f0', fontSize: 13, margin: 0 }}>
                      {vuln.affected_product} {vuln.affected_version ? `— ${vuln.affected_version}` : ''}
                    </p>
                  </div>

                  {vuln.description && (
                    <div>
                      <p style={{ color: '#94a3b8', fontSize: 12, margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 0.5 }}>Description</p>
                      <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0, lineHeight: 1.6 }}>{vuln.description}</p>
                    </div>
                  )}

                  {vuln.remediation && (
                    <div style={{ background: '#0f172a', borderRadius: 8, padding: '12px 16px' }}>
                      <p style={{ color: '#34d399', fontSize: 12, margin: '0 0 6px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Remediation
                      </p>
                      <p style={{ color: '#e2e8f0', fontSize: 13, margin: 0, lineHeight: 1.6 }}>{vuln.remediation}</p>
                    </div>
                  )}

                  <p style={{ color: '#475569', fontSize: 12, margin: 0 }}>
                    Published: {vuln.published_at}
                  </p>
                </div>
              )}
            </div>
          ))}

          {vulns.length === 0 && (
            <div style={{ background: '#1e293b', borderRadius: 10, padding: 40, textAlign: 'center', color: '#475569' }}>
              No vulnerabilities found.
            </div>
          )}
        </div>
      )}

      {meta && meta.last_page > 1 && (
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
    </Layout>
  )
}
```

---

## Frontend 5 — Checklist Page

**File:** `frontend/src/pages/Checklist.jsx`

```jsx
import { useEffect, useState } from 'react'
import api from '../api/axios'
import Layout from '../components/Layout'
import SeverityBadge from '../components/SeverityBadge'

export default function Checklist() {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    api.get('/api/checklists')
      .then(res => setItems(res.data.data || []))
      .finally(() => setLoading(false))
  }, [])

  // Group items by category
  const grouped = items.reduce((acc, item) => {
    acc[item.category] = acc[item.category] || []
    acc[item.category].push(item)
    return acc
  }, {})

  if (loading) return <Layout><p>Loading...</p></Layout>

  return (
    <Layout>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ marginTop: 0, marginBottom: 4 }}>Security Checklist</h1>
        <p style={{ color: '#94a3b8', margin: 0, fontSize: 13 }}>
          {items.length} hardening controls — verify each is applied to your classroom network.
        </p>
      </div>

      {Object.entries(grouped).map(([category, categoryItems]) => (
        <div key={category} style={{ marginBottom: 24 }}>
          <h3 style={{
            color: '#64748b',
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: 1,
            margin: '0 0 8px',
          }}>
            {category}
          </h3>

          <div style={{ display: 'grid', gap: 1 }}>
            {categoryItems.map((item, idx) => (
              <div key={item.id} style={{
                background: '#1e293b',
                borderRadius: idx === 0 ? '8px 8px 0 0' : idx === categoryItems.length - 1 && expanded !== item.id ? '0 0 8px 8px' : 0,
              }}>
                <div
                  onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                  style={{ padding: '14px 20px', cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'center' }}
                >
                  <span style={{ color: '#34d399', fontSize: 16, flexShrink: 0 }}>☐</span>
                  <span style={{ flex: 1, fontSize: 14, color: '#e2e8f0' }}>{item.title}</span>
                  <SeverityBadge level={item.severity} />
                  <span style={{ color: '#475569' }}>{expanded === item.id ? '▲' : '▼'}</span>
                </div>

                {expanded === item.id && (
                  <div style={{ padding: '0 20px 20px', borderTop: '1px solid #334155' }}>
                    {item.description && (
                      <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.6, marginTop: 14 }}>
                        {item.description}
                      </p>
                    )}
                    {item.guidance && (
                      <div style={{ background: '#0f172a', borderRadius: 8, padding: '12px 16px', marginTop: 8 }}>
                        <p style={{ color: '#38bdf8', fontSize: 11, margin: '0 0 6px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          How to Apply
                        </p>
                        <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0, lineHeight: 1.7, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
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
      ))}
    </Layout>
  )
}
```

---

## Frontend Bug Reference — All Known Issues Fixed in Day 3

| Bug | File | Fix Applied |
|---|---|---|
| `require` in App.jsx | App.jsx line 1529 | Replaced with `import` statements — now all imports at top |
| Logout not awaited | Sidebar.jsx | Added `handleLogout = async () => await logout()` |
| IncidentDetail — no route | App.jsx | Added `<Route path="/incidents/:id" ...>` |
| Incidents row not clickable | Incidents.jsx | Added `onClick` on incident_number cell with `useNavigate` |
| Sidebar missing new pages | Sidebar.jsx | Added Vulnerabilities, Checklist, Audit Trail nav links |
| App imports missing | App.jsx | All 8 page imports added |

---

## End-to-End Test Walkthrough

Run all services first:
```bash
# Terminal 1
php artisan serve --port=8000

# Terminal 2
php artisan queue:work

# Terminal 3 (optional — for AI)
ollama serve

# Terminal 4
cd frontend && npm run dev
```

Then walk through this sequence — this is your complete MVP demo:

```
FLOW 1 — Auth
  → Open http://localhost:5173
  → Should redirect to /login
  → Enter: analyst@sentinel.dev / password
  → Should redirect to /dashboard
  → Sidebar shows all 7 nav links
  → Stats cards show: 17 events, 5 incidents, etc.

FLOW 2 — Security Events
  → Click "Security Events"
  → 17 seeded events appear in table
  → Filter: select "critical" → shows only critical events
  → Filter: select "All Severities" → all 17 back
  → Pagination: works if >15 events

FLOW 3 — Incidents (list + create)
  → Click "Incidents"
  → 5 seeded incidents appear
  → Click "+ New Incident"
  → Fill: title="Test Incident", severity=high, detected_at=now
  → Submit → incident appears at top of list
  → Click INC-2026-001 (incident number) → goes to /incidents/1

FLOW 4 — Incident Detail (the most important flow)
  → Should show full incident card
  → Should show "Brute Force Attack on Administrator Account" title
  → Should show 2 existing investigation notes in timeline
  → Click "Start Investigation" → status changes to "investigating"
  → Scroll down → fill in investigation note form
  → Activity type: "log_review", Notes: "Testing the note system"
  → Click Add Note → note appears instantly in timeline

FLOW 5 — Vulnerabilities
  → Click "Vulnerabilities"
  → 6 CVEs shown, ordered by CVSS score (10.0 at top)
  → Click any CVE row → expands to show description + remediation
  → Filter by "critical" → only critical CVEs

FLOW 6 — Checklist
  → Click "Checklist"
  → 10 items grouped by category (Endpoint Security, Network Security, etc.)
  → Expand any item → shows how to apply the control

FLOW 7 — AI Analysis
  → Click "AI Analysis"
  → 4 seeded analyses shown (2 completed, 1 failed, 1 pending)
  → Make sure Ollama running and queue:work running
  → Enter prompt: "What MITRE technique is Excel spawning cmd.exe?"
  → Click Analyze → "AI is analyzing..." appears
  → Wait 20-60 seconds → result appears

FLOW 8 — Audit Trail
  → Click "Audit Trail"
  → 8 seeded audit log entries appear
  → Filter by "updated" → only update actions show
  → Color coding: green=created, yellow=updated, red=deleted
  → Diffs show: old value → new value side by side

FLOW 9 — Logout
  → Click Logout button in sidebar
  → Session cleared → redirected to /login
  → Try to navigate to /dashboard manually → back to /login
```

If all 9 flows pass — **MVP is complete.**

---

## Architectural Decisions — Day 3

**1. Expandable rows instead of separate detail pages for Vulnerabilities/Checklist**  
These are reference data — admin reads them, doesn't interact deeply. Expand-in-place is faster UX than navigating to a new page and back. Incidents need a full page because they have complex state (investigations timeline, status changes).

**2. Agent uses Sanctum API tokens, not session**  
Agent exe has no browser, no cookies. Sanctum personal access tokens are stateless Bearer tokens — industry standard for machine-to-machine auth. Same `auth:sanctum` middleware handles both transparently.

**3. Bulk insert for agent events bypasses observers**  
100 events × 1 audit log each = 100 extra DB writes per batch = 100 extra writes every 30 seconds per machine × 40 machines = 4,000 extra writes/minute. Too expensive. Audit the ingest batch itself (1 audit log per batch), not each event.

**4. Toast over modal for confirmations**  
Modals block the UI. Toast appears, auto-dismisses after 3.5s, never blocks work. For a security dashboard where the analyst is managing active incidents, blocking the UI is the wrong pattern.

**5. `class_basename()` in AuditLogResource**  
Full PHP class path (`App\Models\SecurityEvent`) is implementation detail. The user doesn't care about PHP namespaces — they want to see `SecurityEvent`. Strip it in the Resource, not in the frontend.

---

## Final MVP Checklist

```
BACKEND:
[ ] Vulnerability model created (casts: references→array, cvss_score→float)
[ ] VulnerabilityResource created (class_basename not needed here)
[ ] VulnerabilityController created (index + show)
[ ] SecurityChecklist model created
[ ] SecurityChecklistResource created
[ ] SecurityChecklistController created (index only)
[ ] AuditLogResource created (class_basename for auditable_type)
[ ] AuditLogController created (read-only index with filters)
[ ] AgentController created (register + ingest)
[ ] routes/api.php — complete, all routes present
[ ] php artisan serve — no errors on startup
[ ] All 10 backend verification endpoints return 200
[ ] POST /api/agent/register → returns token
[ ] POST /api/agent/events/bulk with Bearer token → { created: N }

FRONTEND:
[ ] Sidebar.jsx — 7 nav links + async logout fixed
[ ] App.jsx — all 8 page imports, /incidents/:id route added
[ ] Toast.jsx — created
[ ] IncidentDetail.jsx — created (params, timeline, add note, status change)
[ ] AuditLogs.jsx — created (grouped by action, old→new diff)
[ ] Vulnerabilities.jsx — created (expandable rows, severity filter)
[ ] Checklist.jsx — created (grouped by category, expand guidance)
[ ] Incidents.jsx — incident_number cell is clickable link

SERVICES RUNNING:
[ ] php artisan serve --port=8000
[ ] php artisan queue:work
[ ] ollama serve (optional — only for live AI test)
[ ] npm run dev

END-TO-END:
[ ] All 9 flows in test walkthrough pass
[ ] No red console errors in browser
[ ] Dashboard stats match seeded data counts
[ ] Incident detail shows seeded investigation notes
[ ] Audit trail shows 8 seeded entries
[ ] Logout clears session properly
```

---

## What You Now Have — MVP Summary

```
SentinelForge MVP (Day 1-3 complete):
┌──────────────────────────────────────────────────────────────┐
│  Auth: Login / Register / Session / Logout                   │
│  Dashboard: 6 live stat cards                                 │
│  Security Events: List + severity filter + pagination         │
│  Incidents: List + create + status workflow                   │
│  Incident Detail: Timeline + investigation notes + status     │
│  AI Analysis: Submit + queue + poll + result display          │
│  Audit Trail: Immutable log of all changes                    │
│  Vulnerabilities: 6 real CVEs + expandable detail             │
│  Checklist: 10 hardening controls grouped by category         │
│  Agent Endpoint: Register machine + bulk event ingest         │
└──────────────────────────────────────────────────────────────┘
13 tables in DB, 17 security events, 5 incidents, 7 investigations,
6 CVEs, 10 checklist items, 4 AI analyses, 8 audit log entries.
All seeded. All queryable. All showing in dashboard.
```

---

## Phase 2 — What Comes Next

After MVP is working, Phase 2 turns it into a real product:

```
DETECTION ENGINE (most important):
  - detection_rules table: event_type, threshold, window, severity, action
  - RuleEngine service: runs after each event batch
  - Auto-creates Incidents when threshold exceeded
  - Rule examples:
    → 5 failed_login in 60s from same IP → create critical incident
    → 1 lsass_access event → create critical incident immediately
    → 100 file_renames in 30s → create critical incident (ransomware)

CLIENT AGENT EXE (the actual product):
  - Python script reading Windows Event Log (win32evtlog)
  - Runs as Windows Service (pywin32)
  - Sends to POST /api/agent/events/bulk every 30 seconds
  - Uses token stored encrypted via DPAPI
  - Installer: Inno Setup or NSIS
  - Target: .exe that IT admin runs once on each machine

REAL-TIME ALERTS:
  - Laravel Reverb (WebSockets) instead of polling
  - Browser notification when new critical incident created
  - Email notification via Laravel Mail

MULTI-TENANCY:
  - organizations table
  - All queries scoped to organization_id
  - Each customer sees only their data
  - This is what makes the product scalable

THREAT INTELLIGENCE:
  - Check event IP against AbuseIPDB API (free tier)
  - Auto-elevate severity if IP is in known bad list
  - CrowdSec integration for community threat feeds

UEBA (User Behavior):
  - UserBaseline table (login hours, known IPs)
  - Score each event against baseline
  - Alert on anomalous user behavior

PDF REPORTS:
  - Weekly summary auto-generated every Monday 6 AM
  - Incident report with timeline + MITRE mapping
  - Compliance checklist completion status
  - Used for cyber insurance requirements

HARDENING:
  - Rate limit agent ingest (per token: 500 events/minute)
  - HMAC signature verification on agent requests
  - mTLS for agent connections (Phase 3)
  - IP allowlist for agent tokens (registered IP must match)
```

---

*Day 3 complete = MVP complete = ready to show to first customer.*  
*Phase 2 = detection rules engine + client exe + real-time alerts = sellable product.*
