# SentinelForge — Backend Testing Guide
**Stack:** Laravel 13, Sanctum, MySQL, Ollama (AI), Redis (queues)  
**Scope:** Per-module test instructions + security decisions + SE/interview concepts

---

## How to Run Tests

```bash
# Run full test suite
php artisan test

# Run one module's tests
php artisan test --filter=AuthTest
php artisan test --filter=SecurityEventTest

# Run with coverage (requires Xdebug or PCOV)
php artisan test --coverage

# Fresh DB + seed before tests
php artisan migrate:fresh --seed && php artisan test
```

---

## Module 1 — Auth (Sanctum SPA + API Tokens)

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/login` with valid credentials | `200`, user object returned, session cookie set |
| `POST /api/login` with wrong password | `422`, `credentials` validation error |
| `POST /api/login` with missing fields | `422`, validation errors for email/password |
| `GET /api/user` with session cookie | `200`, authenticated user data |
| `GET /api/user` without cookie | `401 Unauthenticated` |
| `POST /api/logout` | `200`, session invalidated |
| `GET /api/user` after logout | `401` |
| Throttle: 6 login attempts same IP | 6th attempt `429 Too Many Requests` |

### Manual Test Commands

```bash
# Login and get session
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"email":"analyst@sentinel.dev","password":"password"}'

# Access protected route with session
curl -c cookies.txt -b cookies.txt http://localhost:8000/api/user \
  -H "Accept: application/json"

# Logout
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/logout \
  -H "Accept: application/json"
```

### Security Decisions Made

- **Why Sanctum over JWT?** Sanctum uses server-side sessions — token is stored server-side, not in a JWT payload the client decodes. This means you can revoke sessions instantly. JWT tokens are stateless — they remain valid until expiry even after logout.
- **CSRF protection:** SPA auth requires `GET /sanctum/csrf-cookie` first. This sets the XSRF-TOKEN cookie. Axios reads it automatically via `withXSRFToken: true`. Without this, every mutating request (POST/PUT/DELETE) returns `419 Page Expired`.
- **Why throttle login?** Brute-force mitigation. `throttle:login` = 5 attempts per minute per IP. Configured in `RouteServiceProvider::boot()`.

### SE / Interview Concepts

**Q: What's the difference between authentication and authorization?**  
A: Authentication = "Who are you?" (login). Authorization = "What can you do?" (permissions/roles). Sanctum handles auth. Gates/Policies handle authorization.

**Q: What is a session fixation attack?**  
A: Attacker gets an unauthenticated session ID, sends it to victim, victim logs in — now attacker knows the authenticated session ID. Laravel calls `Auth::login()` which calls `Session::migrate(true)` — regenerates session ID on login, preventing fixation.

**Q: What is the difference between `401 Unauthorized` and `403 Forbidden`?**  
A: 401 = "You are not authenticated — tell me who you are." 403 = "I know who you are, but you don't have permission." Returning 401 to logged-in users with no access leaks that the resource exists — 403 is correct there.

---

## Module 2 — Security Events

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/security-events` authenticated | `200`, paginated list (`data`, `meta`, `links`) |
| `GET /api/security-events?severity=critical` | Only critical events |
| `GET /api/security-events?event_type=failed_login` | Filtered by event type |
| `GET /api/security-events?per_page=5` | Max 5 results, `meta.per_page = 5` |
| `GET /api/security-events/{id}` valid | `200`, single event |
| `GET /api/security-events/999` | `404` |
| `POST /api/security-events` valid payload | `201`, event created |
| `POST /api/security-events` missing required fields | `422` |
| `GET /api/security-events` unauthenticated | `401` |

### Manual Test

```bash
# Get all events (session already set from auth test)
curl -b cookies.txt http://localhost:8000/api/security-events \
  -H "Accept: application/json"

# Filter by severity
curl -b cookies.txt "http://localhost:8000/api/security-events?severity=critical" \
  -H "Accept: application/json"

# Create a manual event
curl -b cookies.txt -X POST http://localhost:8000/api/security-events \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "event_type": "failed_login",
    "severity": "high",
    "source": "manual_test",
    "action": "Test manual event creation",
    "occured_at": "2024-01-15 10:30:00",
    "ip_address": "192.168.1.100"
  }'
```

### Security Decisions Made

- **Why `occured_at` (single 'r')?** DB column was created with this typo in migration. Changing it now would break all existing data and require a migration with data copy. For MVP, consistency with the typo is better than a risky migration mid-development.
- **Why validate `ip_address` as `nullable|ip`?** Events from internal processes may not have an IP. `ip` rule validates both IPv4 and IPv6. Without `nullable`, any event without IP would fail validation.
- **Why `source` field?** Tracks WHERE the event came from — `agent_exe`, `manual_test`, `antivirus_hook`, etc. Critical for forensics: if a critical event came from `manual_test`, it's a false positive.

### SE / Interview Concepts

**Q: What is the N+1 query problem?**  
A: If you load 20 events and then loop to get `event->user->name` for each, that's 20 extra queries = 21 total. Fix: `SecurityEvent::with('user')->get()` — Eager loading runs 2 queries total (1 for events, 1 for all related users).

**Q: What is pagination and why use it?**  
A: Returning all rows from a large table in one response would be slow (memory + network). Pagination limits results per page and provides metadata (`total`, `per_page`, `current_page`) so the client can request the next page. Laravel `paginate(15)` does this automatically.

**Q: What does `when()` do in a Laravel query?**  
A: `when($condition, fn)` applies the query constraint only if `$condition` is truthy. It's a clean way to build conditional queries without `if` blocks that modify `$query` externally.

---

## Module 3 — Incidents

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/incidents` | `200`, paginated list |
| `GET /api/incidents?status=open` | Only open incidents |
| `GET /api/incidents?severity=critical` | Only critical |
| `POST /api/incidents` valid | `201`, incident created |
| `POST /api/incidents` missing title | `422` |
| `PUT /api/incidents/{id}` status=investigating | `200`, status updated |
| `PUT /api/incidents/{id}` status=resolved | `200`, resolved_at timestamp set |
| `GET /api/incidents/999` | `404` |
| Observer: incident created | Audit log entry with action=created |
| Observer: incident updated | Audit log entry showing old→new values |

### Manual Status Flow Test

```bash
# Create incident
curl -b cookies.txt -X POST http://localhost:8000/api/incidents \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"title":"Test Brute Force Attack","severity":"high","detected_at":"2024-01-15 10:00:00"}'

# Update to investigating (replace {id} with created ID)
curl -b cookies.txt -X PUT http://localhost:8000/api/incidents/{id} \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"status":"investigating"}'

# Resolve
curl -b cookies.txt -X PUT http://localhost:8000/api/incidents/{id} \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"status":"resolved"}'

# Verify audit log was created
curl -b cookies.txt "http://localhost:8000/api/audit-logs?model=Incident" \
  -H "Accept: application/json"
```

### Security Decisions Made

- **Why no DELETE on incidents?** Security incidents must have a permanent record. Deleting an incident could constitute evidence tampering. For MVP, resolution is the terminal state — incidents are never deleted.
- **Why `incident_number` over just `id`?** `INC-2024-001` is human-readable and year-scoped. If you export to a report or email an analyst, `INC-2024-001` is clear. Integer IDs leak count (the 1000th incident exposes you have 1000 incidents).
- **Why Observer pattern for audit log?** Separates concerns — the IncidentController doesn't know about auditing. The Observer fires automatically on Eloquent model events (`created`, `updated`, `deleted`). Adding/removing audit logging doesn't require changing business logic.

### SE / Interview Concepts

**Q: What is the Observer pattern?**  
A: A behavioral design pattern where an object (subject) maintains a list of dependents (observers) and notifies them of state changes. In Laravel: `Incident::observe(IncidentObserver::class)`. When an incident is created, Laravel calls `IncidentObserver::created(Incident $incident)` automatically.

**Q: What does `$model->getDirty()` do?**  
A: Returns only the attributes that have changed since the model was loaded. Used in observers to capture `old_values` vs `new_values` for the audit log.

**Q: What is a state machine and does Incidents use one?**  
A: A state machine defines valid states and allowed transitions. For MVP, `status` transitions (open → investigating → resolved) are not formally enforced — any transition is allowed. Phase 2 would add state machine validation: you can't go from `resolved` back to `open` without an explicit reopen action.

---

## Module 4 — Investigations

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/incidents/{id}/investigations` | `200`, list of notes for that incident |
| `POST /api/incidents/{id}/investigations` | `201`, note added, incident status updated |
| `GET /api/investigations/999` | `404` |
| Adding note to closed incident | Should still work (MVP: no restriction) |
| Notes ordered by | `created_at` ascending (chronological timeline) |

### Security Decisions Made

- **Why nested routes?** `/api/incidents/3/investigations` communicates ownership. The investigation endpoint knows its parent context from the URL — the controller receives both `$incident` and validates that `investigation->incident_id == $incident->id`.

---

## Module 5 — Dashboard Stats

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/dashboard/stats` | `200`, all 6 stat keys present |
| Stats keys present | `total_events`, `open_incidents`, `investigating`, `resolved`, `ai_analyses`, `critical_events` |
| Stats reflect actual DB counts | Insert 3 open incidents → `open_incidents` = 3 |
| Response time | Should complete under 500ms (all COUNT queries) |

### Security Decisions Made

- **Why `COUNT()` queries not `get()` + `count()`?**  
`SecurityEvent::count()` = 1 query, returns integer.  
`SecurityEvent::get()->count()` = 1 query that loads ALL rows into memory, then PHP counts them.  
On 1 million events: get() loads ~500MB into memory. count() loads nothing — just the number.

---

## Module 6 — AI Analysis

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/ai-analyses` valid prompt | `201`, status=pending |
| `POST /api/ai-analyses` empty prompt | `422` |
| `GET /api/ai-analyses` | `200`, paginated list |
| `GET /api/ai-analyses/{id}` after job runs | status=completed, result_text filled |
| Queue job fails (Ollama down) | status=failed, error captured |

### Manual Queue Test

```bash
# Start queue worker
php artisan queue:work

# Submit analysis
curl -b cookies.txt -X POST http://localhost:8000/api/ai-analyses \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"prompt":"What MITRE technique is Excel spawning cmd.exe?","analysis_type":"behavior_analysis"}'

# Poll status every 5 seconds
curl -b cookies.txt http://localhost:8000/api/ai-analyses/1 \
  -H "Accept: application/json"

# Verify queue stats
php artisan queue:monitor redis:default
```

### Security Decisions Made

- **Why async queue instead of synchronous AI call?** Ollama inference can take 10-60 seconds. A synchronous HTTP request would timeout (default 30s). Queue job lets the HTTP response return immediately (202 Accepted) and the AI processes in background.
- **Why not expose Ollama directly to frontend?** Security boundary: Ollama has no auth. If exposed directly, anyone on the network can query the AI. The Laravel API enforces authentication before the AI call.

### SE / Interview Concepts

**Q: What is a job queue and why use one?**  
A: A job queue decouples work from HTTP requests. Slow work (AI, email, PDF export) goes into the queue; a background worker processes it. The HTTP request returns fast; the client polls for results. Laravel uses Redis queues + `queue:work` process.

**Q: What happens if the queue worker crashes mid-job?**  
A: The job returns to the queue (failed jobs table). `php artisan queue:retry all` re-runs failed jobs. `php artisan queue:failed` lists them. Configure `tries: 3` on the job class for automatic retries.

---

## Module 7 — Audit Logs

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/audit-logs` | `200`, paginated list |
| `GET /api/audit-logs?action=created` | Only creation events |
| `GET /api/audit-logs?model=Incident` | Only incident audit entries |
| Audit log has `user.name` | `with('user')` eager loads user name |
| `model` field shows basename | `SecurityEvent` not `App\Models\SecurityEvent` |
| No POST/DELETE endpoint | Read-only — audit trail is append-only |

### Security Decisions Made

- **Why read-only API?** Audit logs are chain-of-custody evidence. If admins could delete audit logs, attackers who gain admin access could cover their tracks. Read-only via API enforces this.
- **Why polymorphic (`auditable_type`, `auditable_id`)?** One `audit_logs` table covers all models. The alternative (separate `incident_audit_logs`, `event_audit_logs` tables) is 10+ tables doing the same thing.

---

## Module 8 — Vulnerabilities

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/vulnerabilities` | `200`, ordered by `cvss_score` DESC |
| `GET /api/vulnerabilities?severity=critical` | Only critical CVEs |
| `GET /api/vulnerabilities/{id}` | Full vuln detail with references array |
| `references` field | Returns as JSON array (cast in model) |
| `cvss_score` | Returns as float (not string) |

### Security Decisions Made

- **Why CVSS score descending order?** The most dangerous vulnerabilities (score 10.0) must be visible at top. Analysts fix critical CVEs first — UI order should enforce priority.
- **Why `references` cast to array?** MySQL stores JSON as string. Without the cast, `$vuln->references` returns a raw JSON string. With `'references' => 'array'` cast, it returns a PHP array automatically.

---

## Module 9 — Security Checklist

### What to Test

| Test | Expected |
|------|----------|
| `GET /api/checklists` | `200`, 10 items ordered by `sort_order` |
| Items have `is_active = true` | Inactive items not returned |
| `is_active` field | Returns as boolean (not 0/1) |
| Items grouped by category | Endpoint returns flat list (grouping done in frontend) |

---

## Module 10 — Agent Endpoints

### What to Test

| Test | Expected |
|------|----------|
| `POST /api/agent/register` authenticated | `201`, token returned as plain text (once only) |
| `POST /api/agent/register` unauthenticated | `401` |
| Re-register same machine name | Old token revoked, new token returned |
| `POST /api/agent/events/bulk` with Bearer token | `201`, `{ created: N }` |
| `POST /api/agent/events/bulk` with session cookie | Also works (Sanctum dual auth) |
| Bulk insert 100 events | 1 DB query (not 100) |
| Missing required event fields | `422` |
| Exceeding 500 events | `422` |
| Observer NOT fired on bulk insert | Audit log count does NOT increase by 100 |

### Manual Agent Test (Bearer Token Flow)

```bash
# Step 1: Login as admin to get session
curl -c cookies.txt -b cookies.txt -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"email":"admin@sentinel.dev","password":"password"}'

# Step 2: Register machine agent (get Bearer token)
curl -b cookies.txt -X POST http://localhost:8000/api/agent/register \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"machine_name":"CLASSROOM-PC-01","machine_ip":"192.168.1.101"}'
# → Copy the "token" value from response

# Step 3: Ingest events using Bearer token (simulates agent exe — no session/cookies)
curl -X POST http://localhost:8000/api/agent/events/bulk \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "events": [
      {
        "event_type": "failed_login",
        "severity": "high",
        "source": "windows_event_log",
        "action": "Failed login attempt from workstation",
        "occured_at": "2024-01-15 10:30:00",
        "ip_address": "192.168.1.101"
      },
      {
        "event_type": "suspicious_process",
        "severity": "critical",
        "source": "edr_agent",
        "action": "Excel.exe spawned cmd.exe",
        "occured_at": "2024-01-15 10:31:00"
      }
    ]
  }'
```

### Security Decisions Made

- **Token scope in name:** `agent:MACHINE-NAME:IP` encodes both machine name and IP in the token name. When an admin lists tokens, they can see which machine each token belongs to and revoke specific ones.
- **Max 500 events per request:** Prevents a single malformed or malicious agent from DoS-ing the DB with one huge request.
- **IP validation:** `'events.*.ip_address' => 'nullable|ip'` — prevents storing garbage strings as IP addresses. Allows both IPv4 (`192.168.1.1`) and IPv6 (`::1`).

### SE / Interview Concepts

**Q: What is the difference between session auth and token auth?**  
A: Session auth stores state server-side (session table or Redis). Every request sends a session ID cookie; server looks up the session. Token auth (Bearer) is stateless — the token encodes the user identity; server just validates the token. Sessions can be revoked instantly; Bearer tokens remain valid until expiry unless actively checked against a revocation list.

**Q: How does Sanctum support both simultaneously?**  
A: `auth:sanctum` middleware checks for a session cookie first. If none, it checks for `Authorization: Bearer <token>` header. If neither is present, it returns 401. This is why the same `/api/agent/events/bulk` endpoint works for both browser sessions and agent exe tokens.

---

## Networking Concepts for SentinelForge

**CORS (Cross-Origin Resource Sharing):**  
Frontend runs on `localhost:5173`. Backend on `localhost:8000`. These are different origins (different ports). Without CORS headers, the browser blocks requests. `config/cors.php` sets `allowed_origins` to `localhost:5173`. The backend sends `Access-Control-Allow-Origin: http://localhost:5173` on every response.

**Why `withCredentials: true` in Axios?**  
Session cookies are only sent cross-origin if both: (1) the request includes `withCredentials: true`, and (2) the CORS config has `supports_credentials: true`. Without this, Sanctum session auth doesn't work for SPA.

**HTTP Methods and Idempotency:**  
- `GET` — read-only, safe, idempotent (calling 100 times = same result)
- `POST` — creates new resource, NOT idempotent (calling 100 times = 100 resources)
- `PUT` — full replace, idempotent (same state after 1 or 100 calls)
- `PATCH` — partial update, idempotent
- `DELETE` — idempotent (deleting already-deleted resource = same final state)

**Status Codes — What We Use:**  
- `200` — success, body returned
- `201` — created, new resource
- `204` — success, no body (not used in this API — we always return data)
- `401` — unauthenticated (no session/token)
- `403` — authenticated but forbidden (role/permission check failed)
- `404` — resource not found
- `422` — validation failed (body has field errors)
- `429` — rate limited
- `500` — server error (should never reach client in prod — log it, return generic message)

---

## Laravel/PHP SE Concepts

**Service Container (IoC):**  
Laravel's core. When `IncidentController` type-hints `IncidentService $service`, Laravel instantiates it automatically — you don't call `new IncidentService()`. This is Dependency Injection via the IoC container.

**Facades vs Direct Injection:**  
`DB::table()` is a Facade — static-looking syntax that resolves to a bound instance. `$this->db->table()` is direct injection — testable, mockable, explicit. Facades are convenient but harder to test.

**Eloquent vs Query Builder:**  
`SecurityEvent::where('severity','critical')->get()` — Eloquent: returns Model instances, fires observers, respects casts.  
`DB::table('security_events')->where('severity','critical')->get()` — Query Builder: returns stdClass objects, no observers, no casts, faster for read-heavy bulk ops.

**Why `protected $fillable`?**  
Mass assignment protection. Without `$fillable`, `SecurityEvent::create($request->all())` could set any column including `user_id`, `created_at`, or even `id`. `$fillable` whitelists exactly which fields can be mass-assigned.
