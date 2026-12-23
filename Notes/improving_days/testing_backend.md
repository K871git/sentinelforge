# SentinelForge — Backend Testing & Deep Understanding
**Stack:** Laravel 13 · Sanctum · MySQL · Ollama (AI) · Redis (queues)  
**Pattern:** Controller → FormRequest → Service → Model → Observer → Resource  
**Branch:** `task/backend` | All 10 API modules complete

---

## Start Backend

```bash
cd backend
php artisan serve --port=8000       # HTTP server
php artisan queue:work               # Background jobs (AI, bulk ingest)
ollama serve                         # AI model server (optional)

# Fresh DB from scratch
php artisan migrate:fresh --seed

# Run tests
php artisan test
php artisan test --filter=AuthTest
php artisan test --coverage
```

---

## Real Architecture — Controller → Service → Model

This is the ACTUAL pattern. Controllers never touch models directly.

```
HTTP Request
     ↓
FormRequest          validates input → 422 on fail before controller runs
     ↓
Controller           thin: receives input, returns HTTP response
     ↓
Service              business logic: generates INC numbers, scopes queries,
                     dispatches jobs, auth scoping
     ↓
Model / Eloquent     DB queries, casts, relationships
     ↓
Observer             fires on model events (created/updated/deleted)
                     → auto-writes audit log, no controller code needed
     ↓
Resource             transforms output: strips internals, formats dates,
                     class_basename() on model names
     ↓
JSON Response
```

### Why This Matters (Interview Answer)

**Q: Why not put logic in controllers?**  
Controllers are HTTP adapters — their job is to receive a request and return a response. If you put business logic (incident number generation, AI job dispatch) in the controller, you can't reuse it from a CLI command, a queue job, or a test without spinning up an HTTP context. Services are plain PHP classes — testable with `new IncidentService()`, callable from anywhere.

**Concrete example — Creating an Incident:**
```php
// IncidentController.php — thin, no logic
public function store(IncidentRequest $request): JsonResponse
{
    $incident = $this->incidentService->create($request->validated());
    return response()->json(['status' => true, 'data' => new IncidentResource($incident)], 201);
}

// IncidentService.php — logic lives here
public function create(array $data): Incident
{
    $data['reported_by']     = auth()->id();
    $data['incident_number'] = $this->generateIncidentNumber();
    return Incident::create($data);
}

private function generateIncidentNumber(): string
{
    $latest = Incident::max('id') ?? 0;
    return 'INC-' . str_pad($latest + 1, 5, '0', STR_PAD_LEFT);
}
```

---

## Database Schema — All 15 Tables

```sql
-- AUTH + RBAC (5 tables)
users              id, name, email, password, is_active, last_login_at
roles              id, name, slug, description
permissions        id, name, slug, description
role_user          user_id, role_id                       (pivot)
permission_role    role_id, permission_id                 (pivot)

-- CORE SECURITY (3 tables)
security_events    id, user_id, event_type, severity, source, action,
                   description, ip_address, user_agent, metadata(json),
                   occured_at                             ← intentional typo, single 'r'
incidents          id, incident_number(unique), title, description,
                   severity, status, security_event_id, reported_by,
                   assigned_to, detected_at, resolved_at
incident_investigations  id, incident_id, investigator_id, activity_type,
                         notes, findings, status

-- INTELLIGENCE & ANALYSIS (4 tables)
ai_analyses        id, user_id, security_event_id, incident_id,
                   analysis_type, model_name, status,
                   input(json), result(json), error_message,
                   started_at, completed_at
vulnerabilities    id, cve_id(unique), title, description, severity,
                   cvss_score, affected_product, affected_version,
                   remediation, references(json), published_at
security_checklists id, checklist_key(unique), category, title,
                    description, guidance, severity,
                    is_active, sort_order, completed_at, completed_by
audit_logs         id, user_id, action, auditable_type, auditable_id,
                   old_values(json), new_values(json), ip_address,
                   user_agent, created_at              ← no updated_at (append-only)

-- PHASE 2 (schema exists, no frontend yet)
labs               id, lab_key, title, description, category, difficulty,
                   instructions, configuration(json), is_active, created_by
automation_runs    id, user_id, lab_id, operation, status,
                   input(json), result(json), error_message,
                   started_at, completed_at
reports            id (migration exists)

-- LARAVEL INTERNALS
cache / jobs / personal_access_tokens
```

**Schema Design Decisions:**
- `occured_at` typo kept — column exists in production, changing it requires risky data migration. Consistency > perfectionism.
- `audit_logs` has no `updated_at` — it's an event log, never modified. `updated_at` would be meaningless noise.
- `references` in vulnerabilities cast to `array` in model — MySQL stores JSON as string, cast returns PHP array.
- `security_checklists.completed_at` added via migration (nullable timestamp) — toggle pattern: null = incomplete, timestamp = completed.
- `incident_number` stores `INC-00001` not integer — human-readable in reports/emails. Integer IDs leak count.

---

## Module 1 — Auth (Sanctum SPA + Bearer Tokens)

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/login` valid credentials | `200`, user object, session cookie set |
| `POST /api/login` wrong password | `422`, credentials error |
| `POST /api/login` missing fields | `422`, field-level errors |
| `GET /api/user` with cookie | `200`, authenticated user |
| `GET /api/user` no cookie | `401 Unauthenticated` |
| `POST /api/logout` | `200`, session invalidated |
| `GET /api/user` after logout | `401` |
| 6 login attempts same IP | 6th = `429 Too Many Requests` |

### Manual Test

```bash
# 1. CSRF cookie first (required for SPA session auth)
curl -c cookies.txt http://localhost:8000/sanctum/csrf-cookie

# 2. Login
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"email":"analyst@sentinel.dev","password":"password"}'

# 3. Access protected route
curl -b cookies.txt http://localhost:8000/api/user -H "Accept: application/json"

# 4. Logout
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/logout \
  -H "Accept: application/json"
```

### Security Decisions

**Why Sanctum over JWT?**  
Sanctum = server-side sessions. Token stored server-side → revocable instantly. JWT = stateless, stored in payload client decodes. JWT remains valid after logout until expiry — no revocation without a blocklist.

**Why CSRF cookie first?**  
Laravel CSRF protection requires `X-XSRF-TOKEN` header on POST/PUT/DELETE. `GET /sanctum/csrf-cookie` sets the XSRF-TOKEN cookie. Axios reads it via `withXSRFToken: true`. Without it: every POST returns `419 Page Expired`.

**Why throttle login?**  
Brute-force mitigation. `throttle:login` = 5 attempts per minute per IP. After limit: `429` with `Retry-After` header telling client when to try again.

**Session fixation attack:** Attacker gets unauthenticated session ID, tricks victim into logging in with it → attacker now has an authenticated session ID. Laravel calls `Session::migrate(true)` on login → regenerates session ID, destroying fixation.

### Interview Concepts

**Q: 401 vs 403?**  
401 = "You are not authenticated — tell me who you are." Send back when no credentials provided.  
403 = "I know who you are, you don't have permission." Returning 401 to logged-in users leaks that the resource exists.

**Q: Authentication vs Authorization?**  
Auth = "Who are you?" (login, session). Authorization = "What can you do?" (permissions, policies). Sanctum handles auth. Gates/Policies handle authorization.

**Q: What is a session fixation attack?**  
Attacker obtains a pre-auth session token, sends it to victim, victim logs in — now attacker has an authenticated session. Prevention: regenerate session ID on login (`Session::migrate(true)` in Laravel).

---

## Module 2 — Security Events

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/security-events` authenticated | `200`, paginated + `stats` embedded |
| `?severity=critical` | Only critical events |
| `?event_type=failed_login` | Filtered by event type |
| `?from=2024-01-15T00:00:00Z` | Events after timestamp |
| `?per_page=5` | Max 5 results, `meta.per_page=5` |
| `GET /api/security-events/{id}` valid | `200` |
| `GET /api/security-events/999` | `404` |
| `POST /api/security-events` valid | `201`, event created |
| `POST /api/security-events` missing fields | `422` |
| Unauthenticated | `401` |
| Stats embedded in index response | `response.stats.total` present |

### Manual Test

```bash
# Get with embedded stats (1 request = data + stats)
curl -b cookies.txt "http://localhost:8000/api/security-events" \
  -H "Accept: application/json"
# → response.data = events[], response.stats = {total,critical,high,...,event_types{}}

# Filter
curl -b cookies.txt "http://localhost:8000/api/security-events?severity=critical&event_type=failed_login" \
  -H "Accept: application/json"

# Create event manually
curl -b cookies.txt -X POST http://localhost:8000/api/security-events \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{
    "event_type": "failed_login",
    "severity": "high",
    "source": "manual_test",
    "action": "Test manual event creation",
    "occured_at": "2024-01-15 10:30:00",
    "ip_address": "192.168.1.100"
  }'
```

### Security Decisions

**Why `source` field?**  
Tracks where the event came from: `agent_exe`, `manual_test`, `antivirus_hook`. Critical for forensics — if a critical event came from `manual_test`, it's a false positive. Tracing false positives back to source is essential for analyst trust.

**Why `nullable|ip` on ip_address?**  
Events from internal processes (scheduled jobs, system processes) may not have an IP. `ip` rule validates both IPv4 and IPv6. Without `nullable`, any event without an IP fails validation — which breaks the agent ingest flow.

**Stats embedded in index response — 1 request optimization:**  
PHP's dev server is single-threaded. Two concurrent requests queue sequentially. Embedding stats via `->additional(['stats' => ...])` on the Resource collection means one HTTP round trip instead of two. This is the `->additional()` pattern on Laravel's `AnonymousResourceCollection`.

### Interview Concepts

**Q: What is the N+1 query problem?**  
Loading 20 events then `$event->user->name` for each = 21 queries. Fix: `SecurityEvent::with('user')->get()` = 2 queries (1 events, 1 all related users).

**Q: What does `when()` do in Eloquent?**  
`->when($request->severity, fn($q, $v) => $q->where('severity', $v))` applies the constraint only if `$severity` is truthy. Clean conditional queries without external `if` blocks that mutate `$query`.

**Q: What is pagination and why?**  
Returning all rows from a 1M-row table = slow (memory + network). `paginate(15)` limits results and returns `meta` with `total`, `per_page`, `current_page`, `last_page`. Client requests pages on demand.

---

## Module 3 — Incidents

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/incidents` | `200`, paginated + stats |
| `?status=open` | Only open incidents |
| `?severity=critical` | Only critical |
| `POST /api/incidents` valid | `201`, INC-00001 auto-generated |
| `POST /api/incidents` missing title | `422` |
| `PUT /api/incidents/{id}` status=investigating | `200` |
| `PUT /api/incidents/{id}` status=resolved | `200`, `resolved_at` set |
| `GET /api/incidents/999` | `404` |
| Observer: incident created | Audit log entry: action=created |
| Observer: incident updated | Audit log: old→new values |

### Manual Status Flow Test

```bash
# Create
curl -b cookies.txt -X POST http://localhost:8000/api/incidents \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"title":"Test Brute Force Attack","severity":"high","detected_at":"2024-01-15 10:00:00"}'

# Move to investigating (use returned id)
curl -b cookies.txt -X PUT http://localhost:8000/api/incidents/1 \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"status":"investigating"}'

# Resolve
curl -b cookies.txt -X PUT http://localhost:8000/api/incidents/1 \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"status":"resolved"}'

# Confirm audit log was created
curl -b cookies.txt "http://localhost:8000/api/audit-logs?model=Incident" \
  -H "Accept: application/json"
```

### Security Decisions

**Why no DELETE on incidents?**  
Security incidents are chain-of-custody evidence. Deleting one could constitute evidence tampering. Resolution is the terminal state. Incidents are immutable once created.

**Why `incident_number` over raw `id`?**  
`INC-00001` is human-readable and meaningful in reports/emails. Integer IDs leak count — the 1000th incident exposes you have exactly 1000 incidents (useful to attackers for profiling).

**Why Observer pattern for audit log?**  
Separates concerns — IncidentController has zero audit knowledge. Observer fires automatically on Eloquent model events. Adding/removing audit logging doesn't require touching business logic.

### Interview Concepts

**Q: What is the Observer pattern?**  
Subject (Incident model) notifies observers (IncidentObserver) of state changes. `Incident::observe(IncidentObserver::class)`. When `$incident->save()` runs, Eloquent fires `created`/`updated`/`deleted` events → Observer methods fire automatically.

**Q: What does `$model->getDirty()` do?**  
Returns only attributes that changed since the model was loaded from DB. Used in observers to capture `old_values` for the audit log before the save overwrites them. `$model->getOriginal()` = before. `$model->getDirty()` = what changed. `$model->toArray()` = after.

**Q: What is a state machine? Does this project have one?**  
A state machine defines valid states and allowed transitions. MVP: status transitions (open → investigating → resolved) are not formally enforced — any transition is allowed. Phase 2: enforce with a state machine library to prevent invalid transitions (e.g., can't go from resolved → open without an explicit reopen event).

---

## Module 4 — Investigations (Nested Routes)

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/incidents/{id}/investigations` | `200`, notes for that incident only |
| `POST /api/incidents/{id}/investigations` | `201`, note added |
| Notes returned in chronological order | `created_at` ascending |
| `GET /api/investigations/999` | `404` |
| Adding note to resolved incident | Should succeed (MVP: no restriction) |

### Security Decisions

**Why nested routes?**  
`/api/incidents/3/investigations` communicates ownership in the URL. The controller receives `$incident` via route model binding AND validates that `investigation->incident_id == $incident->id`. A flat `/api/investigations` with an `incident_id` body parameter is less discoverable and doesn't enforce the ownership contract at the routing layer.

---

## Module 5 — Dashboard Stats

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/dashboard/stats` | `200`, all keys present |
| Keys: | `total_events`, `open_incidents`, `investigating`, `resolved`, `ai_analyses`, `critical_events` |
| Stats reflect actual counts | Insert 3 open incidents → `open_incidents = 3` |
| Response time | Under 500ms (pure COUNT queries) |

### Security Decisions

**Why `COUNT()` queries not `get()->count()`?**  
`SecurityEvent::count()` = 1 query, returns integer.  
`SecurityEvent::get()->count()` = loads ALL rows into memory, PHP counts them.  
On 1M events: `get()` loads ~500MB into memory. `count()` loads nothing — just the number. This is a classic database optimization mistake beginners make.

---

## Module 6 — AI Analysis (Queue + Polling)

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/ai-analyses` valid prompt | `201`, status=pending |
| `POST /api/ai-analyses` empty/short prompt | `422` |
| `GET /api/ai-analyses` | `200`, paginated list |
| `GET /api/ai-analyses/{id}` after job runs | status=completed, result filled |
| Queue job fails (Ollama down) | status=failed, error captured |
| Wrong payload structure | `422` — input must be `{prompt: ...}` not flat |

### Correct Request Shape

```json
{
  "analysis_type": "threat_analysis",
  "input": {
    "prompt": "What MITRE technique does lsass_access event map to?"
  },
  "security_event_id": 3,
  "incident_id": null
}
```
`input` is a JSON object with `prompt` inside it — NOT a top-level `prompt` field. This is what `AiAnalysisRequest` actually validates.

### Manual Queue Test

```bash
# Start queue worker in separate terminal
php artisan queue:work

# Submit
curl -b cookies.txt -X POST http://localhost:8000/api/ai-analyses \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"analysis_type":"threat_analysis","input":{"prompt":"What MITRE technique does lsass_access map to?"}}'

# Poll (replace 1 with returned id)
curl -b cookies.txt http://localhost:8000/api/ai-analyses/1 -H "Accept: application/json"
# → poll until status = "completed" or "failed"

# Monitor queue
php artisan queue:monitor redis:default
```

### Known Bug — Hardcoded user_id=1

```php
// CURRENT BUG in AiAnalysisController.php
public function index(Request $request) {
    return $this->aiAnalysisService->index($request, 1); // ← hardcoded!
}

// FIX:
public function index(Request $request) {
    return $this->aiAnalysisService->index($request, auth()->id());
}
```
Every user currently sees `admin@sentinel.dev`'s analyses. Fix before demo.

### Where AI Output Lives

```php
// DB columns:
input  = {"prompt": "What is..."}       // what was asked
result = {"text": "This is T1110..."}   // what Ollama returned (JSON object)

// AiAnalysisResource computes:
'result_text' => $this->result['text'] ?? null
// result_text is a Resource-computed field, NOT a raw DB column
```

### Security Decisions

**Why async queue instead of synchronous?**  
Ollama inference = 10–60 seconds. Sync HTTP request would hit the 30s timeout. Queue: HTTP responds immediately (201), background worker processes job, client polls for result. HTTP stays fast; slow work runs async.

**Why not expose Ollama directly to frontend?**  
Ollama has no authentication. Exposing it directly = anyone on the network queries the AI without auth. Laravel API enforces `auth:sanctum` before proxying to Ollama. The security boundary is the Laravel API layer.

### Interview Concepts

**Q: What is a job queue?**  
Decouples slow work from HTTP requests. HTTP request returns fast (202 Accepted). Background worker (`queue:work`) processes jobs from Redis queue. Client polls for results. Pattern: request → queue → work → respond.

**Q: Job fails mid-execution?**  
Job returns to `failed_jobs` table. `php artisan queue:retry all` re-runs. `php artisan queue:failed` lists them. `tries: 3` on the job class = auto-retry 3 times before marking failed. Configure `backoff: [10, 30, 60]` for exponential backoff.

---

## Module 7 — Audit Logs

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/audit-logs` | `200`, paginated, newest first |
| `?action=created` | Only creation events |
| `?model=Incident` | Only incident audit entries |
| `?from=2024-01-01` | Date range filter |
| `model` field | Shows `Incident` not `App\Models\Incident` |
| No POST/PUT/DELETE endpoint | Read-only — audit trail is append-only |

### Security Decisions

**Why read-only API?**  
Audit logs are chain-of-custody evidence. If admins could delete them, an attacker who gains admin access could cover their tracks. Read-only via API enforces this at the application layer.

**Why polymorphic (`auditable_type`, `auditable_id`)?**  
One `audit_logs` table covers all models. Alternative (separate `incident_audit_logs`, `event_audit_logs` tables) = 10+ tables doing the same thing with no structural benefit. Polymorphic scales to any new model with zero migration.

**Why `class_basename()` in AuditLogResource?**  
`class_basename('App\Models\SecurityEvent')` returns `'SecurityEvent'`. Without it, the UI shows full PHP namespaces — meaningless to analysts.

---

## Module 8 — Vulnerabilities

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/vulnerabilities` | `200`, ordered by `cvss_score` DESC + stats |
| `?severity=critical` | Only critical CVEs |
| `?min_cvss=7` | Only CVEs with score ≥ 7.0 |
| `GET /api/vulnerabilities/{id}` | Full detail + references array |
| `references` field | JSON array, not raw string |
| `cvss_score` | Float, not string |

### Security Decisions

**Why CVSS descending order by default?**  
Most dangerous CVEs (10.0) must be visible first. Analysts patch critical CVEs before low ones. UI order should enforce triage priority, not database insert order.

**Why `references` cast to array?**  
MySQL stores JSON as string. Without `'references' => 'array'` in model casts, `$vuln->references` returns a raw JSON string. The cast transparently converts on read/write — no manual JSON encode/decode.

---

## Module 9 — Security Checklist

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/checklists` | `200`, items ordered by `sort_order` |
| `is_active = true` items only | Inactive items filtered out |
| `is_active` field | Returns as boolean (not 0/1 integer) |
| `PATCH /api/checklists/{id}/toggle` | Toggles `completed_at` timestamp |
| Toggle completed item | Sets `completed_at = null` |
| Toggle incomplete item | Sets `completed_at = now()`, `completed_by = user name` |
| Response includes `completed` boolean | True when `completed_at` is set |

---

## Module 10 — Agent Endpoints (Bearer Token Flow)

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/agent/register` authenticated | `201`, token returned as plain text (once) |
| Re-register same machine name | Old token revoked, new token returned |
| `POST /api/agent/events/bulk` with Bearer | `201`, `{created: N}` |
| `POST /api/agent/events/bulk` with session | Also works (dual auth) |
| Bulk insert 100 events | 1 DB query (not 100) |
| Observer NOT fired on bulk insert | Audit log does NOT get 100 entries |
| > 500 events in one request | `422` |
| Missing required event fields | `422` |

### Manual Agent Flow

```bash
# Step 1: Login as admin for session
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"email":"admin@sentinel.dev","password":"password"}'

# Step 2: Register machine agent (get Bearer token)
curl -b cookies.txt -X POST http://localhost:8000/api/agent/register \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"machine_name":"CLASSROOM-PC-01","machine_ip":"192.168.1.101"}'
# → copy the "token" value

# Step 3: Ingest via Bearer (no session, no cookies — simulates exe)
curl -X POST http://localhost:8000/api/agent/events/bulk \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{
    "events": [
      {
        "event_type": "failed_login",
        "severity": "high",
        "source": "windows_event_log",
        "action": "Failed login from workstation",
        "occured_at": "2024-01-15 10:30:00",
        "ip_address": "192.168.1.101"
      }
    ]
  }'
```

### Security Decisions

**Token scope encoding:** Token name = `agent:MACHINE-NAME:IP`. Admins listing tokens can see which machine owns each token and revoke specific machines.

**Why max 500 events?**  
One malformed or compromised agent can't DoS the DB with one huge request. 500 × ~1KB = 500KB max payload.

**Why `DB::table()->insert()` bypassing Eloquent for bulk?**  
`SecurityEvent::create()` in a loop = 1 query per event + fires Observer per event = 100 audit log entries for 1 batch ingest. `DB::table()->insert($chunk)` = 1 query, skips Eloquent, skips Observer. The agent logs 1 audit entry for the entire batch, not 100.

**Why `nullable|ip` on ip_address?**  
Agent events from internal processes (not network-originated) may not have an IP. `ip` rule validates IPv4 and IPv6. `nullable` allows omission.

### Interview Concepts

**Q: Session auth vs token auth?**  
Session = stateful, server stores state (session table/Redis). Every request sends session ID cookie; server looks up the session. Token (Bearer) = stateless, token encodes user identity, server just validates it. Sessions are revocable instantly. Bearer tokens remain valid until expiry unless actively checked against a revocation list.

**Q: How does Sanctum support both simultaneously?**  
`auth:sanctum` checks for session cookie first. If none, checks `Authorization: Bearer <token>`. If neither → 401. Same middleware, same route, two auth pathways. This is why the agent ingest endpoint works for both browser sessions and machine tokens.

---

## Networking Concepts for SentinelForge

### CORS (Cross-Origin Resource Sharing)

Frontend: `localhost:5173`. Backend: `localhost:8000`. Different origins (different ports) = same-origin policy blocks requests. The browser (not the server) enforces this.

Backend sends: `Access-Control-Allow-Origin: http://localhost:5173` on every response. Without it, the browser drops the response before JavaScript sees it.

`config/cors.php`:
- `allowed_origins` = `['http://localhost:5173']`
- `supports_credentials` = `true` (required for cookies cross-origin)

**Why does `supports_credentials: true` matter?**  
Session cookies are only included in cross-origin requests if BOTH: (1) request sets `withCredentials: true`, AND (2) server has `supports_credentials: true` in CORS config. If either is missing → cookie not sent → 401 on every protected API call.

### HTTP Methods and Idempotency

| Method | Idempotent? | Safe? | Use |
|--------|-------------|-------|-----|
| GET | Yes | Yes | Read resource |
| POST | No | No | Create new resource |
| PUT | Yes | No | Full replace |
| PATCH | Yes | No | Partial update |
| DELETE | Yes | No | Remove resource |

**Idempotent** = calling the same request N times produces the same final state as calling it once. `PUT /incidents/1 {status: "resolved"}` called 100 times = same result as 1 call. `POST /incidents` called 100 times = 100 incidents.

### HTTP Status Codes Used in This Project

| Code | Meaning | When We Return It |
|------|---------|-------------------|
| 200 | OK | GET success, PUT/PATCH success |
| 201 | Created | POST that creates a resource |
| 401 | Unauthenticated | No session or token |
| 403 | Forbidden | Authenticated but no permission |
| 404 | Not Found | Model not found (Laravel route model binding) |
| 419 | Page Expired | CSRF token missing or stale |
| 422 | Unprocessable | Validation failed — body has field errors |
| 429 | Too Many Requests | Rate limit hit (throttle middleware) |
| 500 | Server Error | Uncaught exception — log it, return generic message |

**Why never return 204 in this API?**  
204 = no body. This API always returns data (the updated resource or at least `{status: true}`). Frontend always expects a JSON body — returning 204 would break response parsing.

### TCP/IP Basics Relevant to EDR

**Why agents send over HTTP not raw TCP?**  
HTTP has built-in auth headers (Bearer token), JSON encoding, TLS (HTTPS in prod), retry semantics, and standard tooling. Raw TCP would require implementing all of this from scratch.

**IP address types:**  
- `127.0.0.1` = loopback (this machine to itself)
- `192.168.x.x` = private LAN (not internet-routable)
- `10.x.x.x` = private LAN  
- Anything else = potentially external/internet

**Why `nullable|ip` validates both IPv4 and IPv6?**  
Modern Windows machines report IPv6 addresses (`::1` for loopback, `fe80::...` for link-local). An agent running on Windows Vista and Windows 11 must handle both. The validation ensures only valid IPs (not hostnames or garbage strings) are stored.

---

## Laravel / PHP System Design Concepts

### Service Container (IoC / Dependency Injection)

```php
// When controller type-hints a service:
public function __construct(IncidentService $service)
// Laravel instantiates IncidentService automatically — you never call new IncidentService()
// This is Inversion of Control: the container controls object creation
```

**Why IoC?** Makes testing easy — you can bind a mock `IncidentService` in tests. `App::bind(IncidentService::class, MockIncidentService::class)`. The controller code never changes.

### Facade vs Direct Injection

```php
DB::table('security_events')  // Facade — static-looking, resolves to bound instance
$this->db->table(...)          // Direct injection — testable, mockable, explicit
```

Facades are convenient but hide dependencies. In testing, `DB::shouldReceive('select')` works. But facades make it harder to see what a class depends on.

### Eloquent vs Query Builder

```php
SecurityEvent::where('severity','critical')->get()
// Returns Model instances, fires observers, respects casts, eager-loads work, $event->user->name

DB::table('security_events')->where('severity','critical')->get()
// Returns stdClass objects, no observers, no casts, faster for read-heavy bulk ops
// Use for: dashboard aggregate counts, bulk ingest bypass, reporting queries
```

### Why `protected $fillable`?

Mass assignment protection. Without it: `SecurityEvent::create($request->all())` could set any column including `user_id`, `created_at`, or even `id`. `$fillable` whitelists exactly which fields can be mass-assigned. Prevents parameter pollution attacks.

### Form Requests vs Inline Validation

```php
// Bad — validation mixed into controller logic:
public function store(Request $request) {
    $data = $request->validate([...]);
    // controller now has 2 responsibilities
}

// Good — dedicated FormRequest class:
public function store(IncidentRequest $request) {
    // $request->validated() already clean — validation happened before controller ran
    $incident = $this->service->create($request->validated());
}
```

FormRequests are independently testable. Controller has 1 responsibility: receive input, return output.

---

## Full Security Decision Log

| Decision | Chosen Approach | Why |
|----------|-----------------|-----|
| Auth mechanism | Sanctum SPA + Personal Access Token | Session for browser, Bearer for agent exe — same `auth:sanctum` middleware handles both |
| Token storage | HttpOnly session cookie (browser), encrypted file (agent) | HttpOnly = XSS-proof; DPAPI encryption for agent at-rest |
| CSRF protection | XSRF-TOKEN cookie + Axios auto-header | Laravel default; works automatically with `withCredentials: true` |
| Bulk insert | `DB::table()->insert()` bypassing Eloquent | Skips observers → no 100 audit entries per batch. 1 audit log entry for the batch |
| Audit log pattern | Polymorphic observer | One table, all models. Observer fires automatically — zero controller changes needed |
| Audit log — no DELETE | Read-only API | Evidence tampering prevention |
| Incident numbering | `INC-00001` in service layer | Human-readable; doesn't leak count |
| AI processing | Queue job, 3 retries, 180s timeout | Ollama = 10–60s. Sync HTTP times out. Queue = async + retry |
| Event bulk limit | Max 500/request | Prevents single request DoS |
| Controller pattern | Thin controller → Service → Model | Services reusable from CLI/jobs/API. Controllers stay at 1 responsibility |
| Form validation | FormRequest classes | Separation of concerns. Independently testable |
| `occured_at` typo | Kept intentionally | Column exists in DB. Fix = risky data migration. Consistency > correctness |
| Stats embedding | `->additional(['stats' => ...])` | PHP single-threaded dev server: 1 request instead of 2 = 2× faster |
| `class_basename()` | In AuditLogResource | Strips PHP namespace. UI shows `Incident`, not `App\Models\Incident` |

---

## All API Endpoints Reference

```
PUBLIC (no auth):
  POST /api/register              body: {name, email, password, password_confirmation}
  POST /api/login                 body: {email, password}
  GET  /sanctum/csrf-cookie       sets XSRF-TOKEN cookie (required for SPA before POST)

AUTH REQUIRED (session OR Bearer token):
  GET  /api/user                  current authenticated user
  POST /api/logout

  GET  /api/dashboard/stats

  GET  /api/security-events       ?severity= &event_type= &from= &per_page=
  POST /api/security-events
  GET  /api/security-events/{id}

  GET  /api/incidents             ?status= &severity=
  POST /api/incidents             body: {title, severity, detected_at, description?, security_event_id?}
  GET  /api/incidents/{id}        → includes investigations[] array
  PUT  /api/incidents/{id}        body: {status?, title?, assigned_to?, ...}

  GET  /api/incidents/{id}/investigations
  POST /api/incidents/{id}/investigations   body: {activity_type, notes, findings?}
  GET  /api/investigations/{id}

  GET  /api/ai-analyses           ?per_page=
  POST /api/ai-analyses           body: {analysis_type, input:{prompt}, security_event_id?, incident_id?}
  GET  /api/ai-analyses/{id}      poll this for status=completed

  GET  /api/audit-logs            ?action= &model= &from=
  GET  /api/vulnerabilities       ?severity= &min_cvss=
  GET  /api/vulnerabilities/{id}
  GET  /api/checklists
  PATCH /api/checklists/{id}/toggle    no body needed — toggles completed_at

  POST /api/agent/register        body: {machine_name, machine_ip}  → returns Bearer token
  POST /api/agent/events/bulk     body: {events:[...]}  — Bearer token auth
```

---

## Phase 2 Roadmap

```
PHASE 2 — Detection + Real Product
  Detection Rules Engine:
    - detection_rules table: event_type, threshold, window_seconds, severity
    - RuleEngine service runs after each agent batch
    - Auto-create Incidents when threshold exceeded
    - Examples: 5 failed_login from same IP in 60s → critical incident
                1 lsass_access event → critical incident immediately
                100 file_rename in 30s → critical (ransomware pattern)

  Client Agent EXE:
    - Python reading Windows Event Log (win32evtlog)
    - Runs as Windows Service (pywin32)
    - POST /api/agent/events/bulk every 30s
    - Bearer token stored encrypted via DPAPI
    - Installer: Inno Setup (.exe)

  Real-time Push:
    - Laravel Reverb (WebSocket server)
    - Browser notification on critical incident
    - Email via Laravel Mail

  RBAC Enforcement (schema exists, not wired):
    - admin = full access
    - analyst = read + create incidents/notes + run AI
    - viewer = read-only
    Gate::define() or Spatie Laravel-Permission

  Labs + Training (schema exists, no controller):
    - LabController (index, show, run)
    - AutomationService queues execution job
    - Frontend: scenario cards + run button + live progress

  Threat Intelligence:
    - IP check vs AbuseIPDB (free tier API)
    - Auto-elevate severity if IP is flagged

PHASE 3 — Scale + Compliance
  Multi-tenancy: organizations table, all queries scoped to organization_id
  PDF Reports: weekly auto-generated via scheduler, board-level summaries
  UEBA: UserBaseline table, score events against baseline
  mTLS for Agent: mutual TLS authentication, cert-based revocation
  Hardening: rate limit per token, HMAC-SHA256 request signing, IP allowlist per token
```
