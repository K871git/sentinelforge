# SentinelForge — Day 1 Testing Guide
**Date:** 16 Dec 2026  
**Goal:** Test everything built in Day 1 — backend APIs + frontend UI + understand the React + Sanctum flow  

---

## START SERVERS

```bash
# Terminal 1 — Backend
cd backend
php artisan serve --port=8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```

---

## STEP 1 — Seed the Database

Wipe and re-seed fresh test data:

```bash
cd backend
php artisan migrate:fresh --seed
```

**What this creates:**
- `admin@sentinel.dev` / `password` — Admin user
- `analyst@sentinel.dev` / `password` — Analyst user
- 5 random users via factory
- 8 security events (failed_login, port_scan, brute_force, malware, etc.)
- 2 incidents (INC-00001 critical, INC-00002 high)
- 1 investigation on INC-00001

Verify counts:
```bash
php artisan tinker --execute="
  echo 'Users: ' . App\Models\User::count() . PHP_EOL;
  echo 'Events: ' . App\Models\SecurityEvent::count() . PHP_EOL;
  echo 'Incidents: ' . App\Models\Incident::count() . PHP_EOL;
"
```

---

## STEP 2 — Test Backend APIs (curl)

### Auth

**Register new user:**
```bash
curl -s -X POST http://localhost:8000/api/register \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@sentinel.dev\",\"password\":\"password123\",\"password_confirmation\":\"password123\"}"
```
Expected: `201` with user object

**Login:**
```bash
curl -s -c cookies.txt -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"email\":\"admin@sentinel.dev\",\"password\":\"password\"}"
```
Expected: `{"status":true,"message":"Login successful.","user":{...}}`  
`-c cookies.txt` saves the session cookie for next requests.

**Get current user:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/user \
  -H "Accept: application/json"
```
Expected: user object — confirms session works

---

### Security Events

**List all events:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/security-events \
  -H "Accept: application/json"
```
Expected: paginated list of 8 events

**Filter by severity:**
```bash
curl -s -b cookies.txt "http://localhost:8000/api/security-events?severity=critical" \
  -H "Accept: application/json"
```
Expected: only critical events

**Get single event:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/security-events/1 \
  -H "Accept: application/json"
```

**Create a new event:**
```bash
curl -s -b cookies.txt -X POST http://localhost:8000/api/security-events \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"event_type\":\"sql_injection\",\"severity\":\"high\",\"source\":\"waf\",\"action\":\"SQL injection attempt blocked\",\"ip_address\":\"10.0.0.99\",\"occured_at\":\"2026-12-16 10:00:00\"}"
```
Expected: `201` with new event

---

### Incidents

**List all incidents:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/incidents \
  -H "Accept: application/json"
```

**Filter by status:**
```bash
curl -s -b cookies.txt "http://localhost:8000/api/incidents?status=open" \
  -H "Accept: application/json"
```

**Get incident with investigations:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/incidents/1 \
  -H "Accept: application/json"
```

**Create incident:**
```bash
curl -s -b cookies.txt -X POST http://localhost:8000/api/incidents \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"title\":\"Ransomware detected on endpoint\",\"severity\":\"critical\",\"detected_at\":\"2026-12-16 09:00:00\"}"
```
Expected: `201` with `incident_number: INC-00003`

**Update incident status:**
```bash
curl -s -b cookies.txt -X PUT http://localhost:8000/api/incidents/2 \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"status\":\"investigating\"}"
```

---

### Investigations

**List investigations for incident:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/incidents/1/investigations \
  -H "Accept: application/json"
```

**Add investigation:**
```bash
curl -s -b cookies.txt -X POST http://localhost:8000/api/incidents/1/investigations \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"activity_type\":\"forensics\",\"notes\":\"Disk image captured from endpoint\",\"status\":\"in_progress\"}"
```

---

### Error Cases to Test

**401 — Unauthenticated:**
```bash
curl -s http://localhost:8000/api/security-events -H "Accept: application/json"
```
Expected: `{"message":"Unauthenticated."}`

**422 — Validation failure:**
```bash
curl -s -b cookies.txt -X POST http://localhost:8000/api/security-events \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"event_type\":\"test\"}"
```
Expected: `422` with field errors for missing severity, source, action, occured_at

**404 — Not found:**
```bash
curl -s -b cookies.txt http://localhost:8000/api/incidents/999 \
  -H "Accept: application/json"
```
Expected: `{"status":false,"message":"Not found."}`

---

## STEP 3 — Test Frontend UI

Open `http://localhost:5173`

### Test 1 — Redirect to login
- Go to `http://localhost:5173/dashboard`
- **Expected:** Redirected to `/login` — ProtectedRoute working

### Test 2 — Register
- Go to `http://localhost:5173/register`
- Fill: name, email, password (8+ chars), confirm password
- Submit → **Expected:** Redirected to `/login`
- Verify in DB:
```bash
php artisan tinker --execute="dump(App\Models\User::latest()->first()->email);"
```

### Test 3 — Login
- Go to `http://localhost:5173/login`
- Email: `admin@sentinel.dev` / Password: `password`
- Submit → **Expected:** Redirected to `/dashboard`

### Test 4 — Session persists on refresh
- While on `/dashboard`, press `F5`
- **Expected:** Stays on dashboard — session rehydration in AuthContext working
- If redirected to login → session cookie issue

### Test 5 — Theme toggle
- Click the sun/moon button on login page
- **Expected:** Page switches between dark and light theme
- Refresh page → **Expected:** Theme persists (stored in localStorage)

### Test 6 — Login validation
- Submit empty form → **Expected:** Browser HTML5 validation fires (required fields)
- Enter wrong credentials → **Expected:** "Invalid credentials." error shown

### Test 7 — Register validation  
- Submit mismatched passwords → **Expected:** 422 error from Laravel shows under field
- Submit existing email → **Expected:** "The email has already been taken."

### Test 8 — Mobile responsive
- Press `F12` → toggle device toolbar → select iPhone/mobile size
- **Expected:** Left brand panel hides, logo appears inside the card

---

## STEP 4 — Understand the Flow While Testing

### What happens when you click Login

```
1. Login.jsx handleSubmit() fires
2. AuthContext.login(email, password) called
3.   → GET /sanctum/csrf-cookie     ← sets XSRF-TOKEN cookie
4.   → POST /api/login              ← axios sends XSRF-TOKEN header + session cookie
5.     → AuthController::login()
6.     → AuthService::login()       ← finds user, checks is_active, Auth::attempt()
7.     → session()->regenerate()    ← new session ID on login (security)
8.     → returns { user: {...} }
9.   → setUser(res.data.user)       ← React state updated
10.  → navigate('/dashboard')       ← React Router pushes new route
```

### What happens on page refresh

```
1. App.jsx mounts → AppInner calls useTheme() → sets data-theme on <html>
2. AuthProvider mounts → useEffect fires
3.   → GET /api/user                ← browser sends session cookie automatically
4.     → Sanctum verifies session
5.     → returns logged-in user OR 401
6. If 200 → setUser(data) → ProtectedRoute allows dashboard
7. If 401 → setUser(null) → ProtectedRoute redirects to /login
```

### Why CORS was breaking on 500

```
Normal flow:
  Request → HandleCors middleware (adds CORS headers) → Controller → Response → CORS headers present

When dd() was in controller:
  Request → HandleCors middleware → dd() fires → process dies → no response through middleware → no CORS headers
  Browser sees response with no CORS headers → CORS blocked error
```

---

## STEP 5 — Logout Test

Open browser console while logged in:
```js
fetch('http://localhost:8000/api/logout', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Accept': 'application/json' }
})
```
Then refresh → **Expected:** Redirected to `/login`

---

## WHAT TO UNDERSTAND FROM TODAY

| Concept | Where it shows up | Why it matters |
|---|---|---|
| CSRF cookie must be fetched before POST | AuthContext.login() line 1 | Without it → 419 error |
| withCredentials: true on axios | axios.js | Without it → session cookie not sent → always 401 |
| Session rehydration | AuthContext useEffect | App knows you're logged in after page refresh |
| ProtectedRoute | App.jsx wrapping /dashboard | Blocks unauthenticated access at React layer |
| 401 interceptor must NOT redirect | axios.js | Redirecting on 401 caused the infinite loop |
| HandleCors must be prepended | bootstrap/app.php | CORS headers must run before any error can bypass middleware |
| is_active check | AuthService::login() | Deactivated users can't login even with correct password |

---

## KNOWN ISSUES FIXED TODAY

| Issue | Root Cause | Fix |
|---|---|---|
| CORS wildcard blocked | No cors.php — Laravel 13 defaults to `*` | Created config/cors.php with specific origin + credentials |
| Infinite page refresh loop | axios interceptor doing window.location.href on 401 | Removed redirect — ProtectedRoute handles it |
| 500 on POST /api/login | dd() left in controller | Replaced with Log::info() |
| "Invalid credentials" fallback showing | Any error (CORS/500) → catch block → default message | Fixed underlying 500 — now shows real backend message |

---

## DAY 1 TESTING CHECKLIST

```
BACKEND:
[ ] migrate:fresh --seed runs clean
[ ] User count: 7 (2 seeded + 5 factory)
[ ] Security event count: 8
[ ] Incident count: 2
[ ] POST /api/login returns 200 with user
[ ] GET /api/user returns 200 (with cookie)
[ ] GET /api/security-events returns paginated list
[ ] GET /api/security-events?severity=critical filters correctly
[ ] POST /api/security-events creates event (201)
[ ] GET /api/incidents returns list
[ ] POST /api/incidents creates with auto INC-number (201)
[ ] PUT /api/incidents/1 updates status
[ ] POST /api/incidents/1/investigations creates investigation
[ ] GET /api/incidents/999 returns 404
[ ] GET /api/security-events unauthenticated returns 401

FRONTEND:
[ ] /dashboard without login → redirects to /login
[ ] Register form → user created in DB
[ ] Login with admin@sentinel.dev / password → reaches /dashboard
[ ] F5 on /dashboard → stays on dashboard (session persists)
[ ] Wrong credentials → shows "Invalid credentials." message
[ ] Theme toggle → switches dark/light
[ ] Theme persists on refresh
[ ] Mobile view → logo shows in card, left panel hides
```

**All checked = Day 1 fully verified. Ready for Day 2 — Dashboard + Events page.**
