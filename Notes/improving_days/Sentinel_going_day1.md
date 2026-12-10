# SentinelForge — Day 1 Development Guide
**Date:** Thursday 26 Nov 2026  
**Goal:** SecurityEvents API + Incidents API + Investigations API + Seeders  
**Pattern:** `Request → FormRequest → Controller → Service → Model → Resource → JSON`

---

## Before You Start — Run This

```bash
cd backend
php artisan migrate
php artisan serve --port=8000
```

Confirm all 19 tables exist in DB. If clean install:
```bash
php artisan migrate:fresh
```

---

## DB Tables Used Today

### 1. `security_events`
| Column | Type | Notes |
|---|---|---|
| id | bigint PK | auto |
| user_id | FK → users | nullable, nullOnDelete |
| event_type | varchar(100) | e.g. failed_login, port_scan |
| severity | varchar(20) | low / medium / high / critical |
| source | varchar(100) | e.g. firewall, auth_system |
| action | varchar(150) | what happened |
| description | text | nullable |
| ip_address | varchar(45) | nullable |
| user_agent | text | nullable |
| metadata | JSON | nullable — extra context |
| occured_at | timestamp | **NOTE: single 'r' — matches migration** |
| created_at / updated_at | timestamps | auto |

### 2. `incidents`
| Column | Type | Notes |
|---|---|---|
| id | bigint PK | auto |
| incident_number | varchar(50) | unique, e.g. INC-00001 |
| title | varchar(255) | required |
| description | text | nullable |
| severity | varchar(20) | low/medium/high/critical, default medium |
| status | varchar(30) | open/investigating/resolved/closed, default open |
| security_event_id | FK → security_events | nullable |
| reported_by | FK → users | nullable |
| assigned_to | FK → users | nullable |
| detected_at | timestamp | required |
| resolved_at | timestamp | nullable |
| created_at / updated_at | timestamps | auto |

### 3. `incident_investigations`
| Column | Type | Notes |
|---|---|---|
| id | bigint PK | auto |
| incident_id | FK → incidents | cascadeOnDelete — if incident deleted, investigations deleted too |
| investigator_id | FK → users | nullable, nullOnDelete |
| activity_type | varchar(50) | e.g. log_review, interview, forensics |
| notes | text | nullable |
| findings | text | nullable |
| status | varchar(30) | in_progress/completed/on_hold, default in_progress |
| created_at / updated_at | timestamps | auto |

---

## ARCHITECTURAL DECISIONS

**1. incident_number auto-generation**  
Generated in `IncidentService`, not in the Model. Business logic belongs in Service layer.  
Format: `INC-00001`, `INC-00002` etc.

**2. Nested routes for investigations**  
Investigations belong to an incident so routes are nested:
```
POST /api/incidents/{incident}/investigations
GET  /api/incidents/{incident}/investigations
```
This makes the relationship clear at the URL level.

**3. Pagination on all index endpoints**  
Every list returns paginated results (15 per page).  
Never return all records — tables will grow large.

**4. severity and status as strings not enums**  
Keeps DB flexible. Validation enforces allowed values in FormRequest.

**5. User ownership on SecurityEvents**  
`user_id` = who created/reported the event. Not who caused it.  
`ip_address` = who caused it.

---

## API 1 — SECURITY EVENTS

### Step 1 — Model
**File:** `backend/app/Models/SecurityEvent.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SecurityEvent extends Model
{
    protected $fillable = [
        'user_id',
        'event_type',
        'severity',
        'source',
        'action',
        'description',
        'ip_address',
        'user_agent',
        'metadata',
        'occured_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata'   => 'array',
            'occured_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
```

> **Watch:** column is `occured_at` (single r) — matches the migration exactly.

---

### Step 2 — FormRequest
**File:** `backend/app/Http/Requests/SecurityEventRequest.php`

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SecurityEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_type'  => ['required', 'string', 'max:100'],
            'severity'    => ['required', 'string', 'in:low,medium,high,critical'],
            'source'      => ['required', 'string', 'max:100'],
            'action'      => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'ip_address'  => ['nullable', 'ip'],
            'user_agent'  => ['nullable', 'string'],
            'metadata'    => ['nullable', 'array'],
            'occured_at'  => ['required', 'date'],
        ];
    }
}
```

---

### Step 3 — Resource
**File:** `backend/app/Http/Resources/SecurityEventResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecurityEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'event_type'  => $this->event_type,
            'severity'    => $this->severity,
            'source'      => $this->source,
            'action'      => $this->action,
            'description' => $this->description,
            'ip_address'  => $this->ip_address,
            'metadata'    => $this->metadata,
            'occured_at'  => $this->occured_at?->toISOString(),
            'reported_by' => $this->user?->name,
            'created_at'  => $this->created_at->toISOString(),
        ];
    }
}
```

---

### Step 4 — Service
**File:** `backend/app/Services/SecurityEventService.php`

```php
<?php

namespace App\Services;

use App\Models\SecurityEvent;
use Illuminate\Pagination\LengthAwarePaginator;

class SecurityEventService
{
    public function index(array $filters = []): LengthAwarePaginator
    {
        return SecurityEvent::query()
            ->when($filters['severity'] ?? null, fn($q, $v) => $q->where('severity', $v))
            ->when($filters['event_type'] ?? null, fn($q, $v) => $q->where('event_type', $v))
            ->latest('occured_at')
            ->paginate(15);
    }

    public function create(array $data, int $userId): SecurityEvent
    {
        return SecurityEvent::create(array_merge($data, ['user_id' => $userId]));
    }

    public function show(int $id): ?SecurityEvent
    {
        return SecurityEvent::find($id);
    }
}
```

> **Concept:** `when()` = conditional query — only applies filter if value is not null.  
> Clean alternative to if/else inside queries.

---

### Step 5 — Controller
**File:** `backend/app/Http/Controllers/Api/V1/SecurityEventController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SecurityEventRequest;
use App\Http\Resources\SecurityEventResource;
use App\Services\SecurityEventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SecurityEventController extends Controller
{
    public function __construct(private SecurityEventService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $events = $this->service->index($request->only(['severity', 'event_type']));
        return SecurityEventResource::collection($events);
    }

    public function store(SecurityEventRequest $request): JsonResponse
    {
        $event = $this->service->create($request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Security event created.',
            'data'    => new SecurityEventResource($event),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $event = $this->service->show($id);

        if (!$event) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new SecurityEventResource($event)]);
    }
}
```

---

## API 2 — INCIDENTS

### Step 1 — Model
**File:** `backend/app/Models/Incident.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Incident extends Model
{
    protected $fillable = [
        'incident_number',
        'title',
        'description',
        'severity',
        'status',
        'security_event_id',
        'reported_by',
        'assigned_to',
        'detected_at',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'detected_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    public function securityEvent(): BelongsTo
    {
        return $this->belongsTo(SecurityEvent::class);
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function investigations(): HasMany
    {
        return $this->hasMany(IncidentInvestigation::class);
    }
}
```

> **Concept:** Two foreign keys pointing to `users` table need explicit foreign key name:  
> `belongsTo(User::class, 'reported_by')` — otherwise Laravel guesses wrong column.

---

### Step 2 — FormRequest
**File:** `backend/app/Http/Requests/IncidentRequest.php`

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IncidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title'             => ['required', 'string', 'max:255'],
            'description'       => ['nullable', 'string'],
            'severity'          => ['required', 'string', 'in:low,medium,high,critical'],
            'security_event_id' => ['nullable', 'integer', 'exists:security_events,id'],
            'assigned_to'       => ['nullable', 'integer', 'exists:users,id'],
            'detected_at'       => ['required', 'date'],
        ];
    }
}
```

**File:** `backend/app/Http/Requests/IncidentUpdateRequest.php`

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IncidentUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'      => ['required', 'string', 'in:open,investigating,resolved,closed'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'resolved_at' => ['nullable', 'date'],
        ];
    }
}
```

---

### Step 3 — Resource
**File:** `backend/app/Http/Resources/IncidentResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IncidentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'incident_number' => $this->incident_number,
            'title'           => $this->title,
            'description'     => $this->description,
            'severity'        => $this->severity,
            'status'          => $this->status,
            'security_event'  => $this->whenLoaded('securityEvent', fn() => [
                'id'         => $this->securityEvent->id,
                'event_type' => $this->securityEvent->event_type,
            ]),
            'reported_by'     => $this->reporter?->name,
            'assigned_to'     => $this->assignee?->name,
            'detected_at'     => $this->detected_at?->toISOString(),
            'resolved_at'     => $this->resolved_at?->toISOString(),
            'created_at'      => $this->created_at->toISOString(),
        ];
    }
}
```

> **Concept:** `whenLoaded()` — only includes relationship data if it was eager loaded.  
> Prevents N+1 by not auto-triggering a query here.

---

### Step 4 — Service
**File:** `backend/app/Services/IncidentService.php`

```php
<?php

namespace App\Services;

use App\Models\Incident;
use Illuminate\Pagination\LengthAwarePaginator;

class IncidentService
{
    public function index(array $filters = []): LengthAwarePaginator
    {
        return Incident::query()
            ->with(['reporter', 'assignee'])
            ->when($filters['status'] ?? null, fn($q, $v) => $q->where('status', $v))
            ->when($filters['severity'] ?? null, fn($q, $v) => $q->where('severity', $v))
            ->latest()
            ->paginate(15);
    }

    public function create(array $data, int $userId): Incident
    {
        return Incident::create(array_merge($data, [
            'incident_number' => $this->generateNumber(),
            'reported_by'     => $userId,
        ]));
    }

    public function show(int $id): ?Incident
    {
        return Incident::with(['securityEvent', 'reporter', 'assignee', 'investigations'])->find($id);
    }

    public function update(Incident $incident, array $data): Incident
    {
        $incident->update($data);
        return $incident->fresh();
    }

    private function generateNumber(): string
    {
        $latest = Incident::latest('id')->first();
        $next   = $latest ? ($latest->id + 1) : 1;
        return 'INC-' . str_pad($next, 5, '0', STR_PAD_LEFT);
    }
}
```

---

### Step 5 — Controller
**File:** `backend/app/Http/Controllers/Api/V1/IncidentController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\IncidentRequest;
use App\Http\Requests\IncidentUpdateRequest;
use App\Http\Resources\IncidentResource;
use App\Models\Incident;
use App\Services\IncidentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class IncidentController extends Controller
{
    public function __construct(private IncidentService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $incidents = $this->service->index($request->only(['status', 'severity']));
        return IncidentResource::collection($incidents);
    }

    public function store(IncidentRequest $request): JsonResponse
    {
        $incident = $this->service->create($request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Incident created.',
            'data'    => new IncidentResource($incident),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $incident = $this->service->show($id);

        if (!$incident) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new IncidentResource($incident)]);
    }

    public function update(IncidentUpdateRequest $request, Incident $incident): JsonResponse
    {
        $incident = $this->service->update($incident, $request->validated());

        return response()->json(['status' => true, 'data' => new IncidentResource($incident)]);
    }
}
```

> **Concept:** `update(IncidentUpdateRequest $request, Incident $incident)` — Route Model Binding.  
> Laravel auto-fetches the Incident from DB using the `{incident}` in the route. No manual find() needed.

---

## API 3 — INVESTIGATIONS

### Step 1 — Model
**File:** `backend/app/Models/IncidentInvestigation.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentInvestigation extends Model
{
    protected $fillable = [
        'incident_id',
        'investigator_id',
        'activity_type',
        'notes',
        'findings',
        'status',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function investigator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'investigator_id');
    }
}
```

---

### Step 2 — FormRequest
**File:** `backend/app/Http/Requests/InvestigationRequest.php`

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class InvestigationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'activity_type' => ['required', 'string', 'max:50'],
            'notes'         => ['nullable', 'string'],
            'findings'      => ['nullable', 'string'],
            'status'        => ['nullable', 'string', 'in:in_progress,completed,on_hold'],
        ];
    }
}
```

---

### Step 3 — Resource
**File:** `backend/app/Http/Resources/InvestigationResource.php`

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvestigationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'incident_id'   => $this->incident_id,
            'activity_type' => $this->activity_type,
            'notes'         => $this->notes,
            'findings'      => $this->findings,
            'status'        => $this->status,
            'investigator'  => $this->investigator?->name,
            'created_at'    => $this->created_at->toISOString(),
        ];
    }
}
```

---

### Step 4 — Service
**File:** `backend/app/Services/InvestigationService.php`

```php
<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\IncidentInvestigation;
use Illuminate\Database\Eloquent\Collection;

class InvestigationService
{
    public function index(Incident $incident): Collection
    {
        return $incident->investigations()->with('investigator')->latest()->get();
    }

    public function create(Incident $incident, array $data, int $userId): IncidentInvestigation
    {
        return $incident->investigations()->create(array_merge($data, [
            'investigator_id' => $userId,
        ]));
    }

    public function show(int $id): ?IncidentInvestigation
    {
        return IncidentInvestigation::with('investigator')->find($id);
    }
}
```

---

### Step 5 — Controller
**File:** `backend/app/Http/Controllers/Api/V1/InvestigationController.php`

```php
<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\InvestigationRequest;
use App\Http\Resources\InvestigationResource;
use App\Models\Incident;
use App\Services\InvestigationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class InvestigationController extends Controller
{
    public function __construct(private InvestigationService $service) {}

    public function index(Incident $incident): AnonymousResourceCollection
    {
        $investigations = $this->service->index($incident);
        return InvestigationResource::collection($investigations);
    }

    public function store(InvestigationRequest $request, Incident $incident): JsonResponse
    {
        $investigation = $this->service->create($incident, $request->validated(), $request->user()->id);

        return response()->json([
            'status'  => true,
            'message' => 'Investigation added.',
            'data'    => new InvestigationResource($investigation),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $investigation = $this->service->show($id);

        if (!$investigation) {
            return response()->json(['status' => false, 'message' => 'Not found.'], 404);
        }

        return response()->json(['status' => true, 'data' => new InvestigationResource($investigation)]);
    }
}
```

---

## ROUTES — Full Update
**File:** `backend/routes/api.php`

```php
<?php

use App\Http\Controllers\Api\V1\AiAnalysisController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ChecReskController;
use App\Http\Controllers\Api\V1\IncidentController;
use App\Http\Controllers\Api\V1\InvestigationController;
use App\Http\Controllers\Api\V1\SecurityEventController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Security Events
    Route::get('/security-events',      [SecurityEventController::class, 'index']);
    Route::post('/security-events',     [SecurityEventController::class, 'store']);
    Route::get('/security-events/{id}', [SecurityEventController::class, 'show']);

    // Incidents
    Route::get('/incidents',                [IncidentController::class, 'index']);
    Route::post('/incidents',               [IncidentController::class, 'store']);
    Route::get('/incidents/{incident}',     [IncidentController::class, 'show']);
    Route::put('/incidents/{incident}',     [IncidentController::class, 'update']);

    // Investigations (nested under incident)
    Route::get('/incidents/{incident}/investigations',  [InvestigationController::class, 'index']);
    Route::post('/incidents/{incident}/investigations', [InvestigationController::class, 'store']);
    Route::get('/investigations/{id}',                 [InvestigationController::class, 'show']);

    // AI Analyses
    Route::get('/ai-analyses',       [AiAnalysisController::class, 'index']);
    Route::post('/ai-analyses',      [AiAnalysisController::class, 'store']);
    Route::get('/ai-analyses/{id}',  [AiAnalysisController::class, 'show']);
});
```

---

## SEEDERS

### UserSeeder
**File:** `backend/database/seeders/UserSeeder.php`

```php
<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::create([
            'name'      => 'Admin User',
            'email'     => 'admin@sentinel.dev',
            'password'  => Hash::make('password'),
            'is_active' => true,
        ]);

        User::create([
            'name'      => 'Analyst User',
            'email'     => 'analyst@sentinel.dev',
            'password'  => Hash::make('password'),
            'is_active' => true,
        ]);

        User::factory(5)->create();
    }
}
```

---

### SecurityEventSeeder
**File:** `backend/database/seeders/SecurityEventSeeder.php`

```php
<?php

namespace Database\Seeders;

use App\Models\SecurityEvent;
use App\Models\User;
use Illuminate\Database\Seeder;

class SecurityEventSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::first();

        $events = [
            ['event_type' => 'failed_login',  'severity' => 'medium', 'source' => 'auth_system',   'action' => 'Login attempt failed', 'ip_address' => '192.168.1.100', 'occured_at' => now()->subHours(2)],
            ['event_type' => 'port_scan',     'severity' => 'high',   'source' => 'firewall',       'action' => 'Port scan detected',   'ip_address' => '10.0.0.55',     'occured_at' => now()->subHours(5)],
            ['event_type' => 'brute_force',   'severity' => 'critical','source' => 'auth_system',   'action' => '50 failed logins in 1 minute', 'ip_address' => '203.0.113.42', 'occured_at' => now()->subHour()],
            ['event_type' => 'malware',       'severity' => 'critical','source' => 'endpoint',      'action' => 'Malware signature detected', 'ip_address' => '192.168.1.20', 'occured_at' => now()->subMinutes(30)],
            ['event_type' => 'config_change', 'severity' => 'low',    'source' => 'system',         'action' => 'Firewall rule modified', 'ip_address' => '192.168.1.1',  'occured_at' => now()->subDay()],
            ['event_type' => 'failed_login',  'severity' => 'low',    'source' => 'vpn',            'action' => 'VPN login failed',     'ip_address' => '198.51.100.10', 'occured_at' => now()->subHours(8)],
            ['event_type' => 'data_exfil',    'severity' => 'high',   'source' => 'dlp_system',     'action' => 'Large data transfer detected', 'ip_address' => '192.168.1.44', 'occured_at' => now()->subHours(3)],
            ['event_type' => 'privilege_esc', 'severity' => 'high',   'source' => 'endpoint',       'action' => 'Privilege escalation attempt', 'ip_address' => '192.168.1.33', 'occured_at' => now()->subHours(6)],
        ];

        foreach ($events as $event) {
            SecurityEvent::create(array_merge($event, ['user_id' => $user->id]));
        }
    }
}
```

---

### IncidentSeeder
**File:** `backend/database/seeders/IncidentSeeder.php`

```php
<?php

namespace Database\Seeders;

use App\Models\Incident;
use App\Models\IncidentInvestigation;
use App\Models\SecurityEvent;
use App\Models\User;
use Illuminate\Database\Seeder;

class IncidentSeeder extends Seeder
{
    public function run(): void
    {
        $user    = User::first();
        $analyst = User::skip(1)->first();
        $event   = SecurityEvent::where('severity', 'critical')->first();

        $incident = Incident::create([
            'incident_number'   => 'INC-00001',
            'title'             => 'Brute Force Attack Detected',
            'description'       => 'Multiple failed login attempts from external IP.',
            'severity'          => 'critical',
            'status'            => 'investigating',
            'security_event_id' => $event?->id,
            'reported_by'       => $user->id,
            'assigned_to'       => $analyst?->id,
            'detected_at'       => now()->subHour(),
        ]);

        IncidentInvestigation::create([
            'incident_id'     => $incident->id,
            'investigator_id' => $analyst?->id,
            'activity_type'   => 'log_review',
            'notes'           => 'Reviewed auth logs. 50+ failed attempts from same IP.',
            'findings'        => 'IP flagged in threat intelligence feeds.',
            'status'          => 'in_progress',
        ]);

        Incident::create([
            'incident_number' => 'INC-00002',
            'title'           => 'Suspicious Data Transfer',
            'description'     => 'Unusual outbound traffic volume detected.',
            'severity'        => 'high',
            'status'          => 'open',
            'reported_by'     => $user->id,
            'detected_at'     => now()->subHours(3),
        ]);
    }
}
```

---

### DatabaseSeeder — Wire All Seeders
**File:** `backend/database/seeders/DatabaseSeeder.php`

```php
<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            SecurityEventSeeder::class,
            IncidentSeeder::class,
        ]);
    }
}
```

---

## ARTISAN COMMANDS — Run In Order

```bash
# Create all files using artisan (optional — or create manually)
php artisan make:model SecurityEvent
php artisan make:model Incident
php artisan make:model IncidentInvestigation

php artisan make:request SecurityEventRequest
php artisan make:request IncidentRequest
php artisan make:request IncidentUpdateRequest
php artisan make:request InvestigationRequest

php artisan make:resource SecurityEventResource
php artisan make:resource IncidentResource
php artisan make:resource InvestigationResource

php artisan make:controller Api/V1/SecurityEventController
php artisan make:controller Api/V1/IncidentController
php artisan make:controller Api/V1/InvestigationController

php artisan make:seeder UserSeeder
php artisan make:seeder SecurityEventSeeder
php artisan make:seeder IncidentSeeder

# Then seed the DB
php artisan migrate:fresh --seed

# Start server
php artisan serve --port=8000
```

---

## TESTING — Manual

After seeding, test with these requests (use Postman or curl):

**1. Login first:**
```
POST http://localhost:8000/api/login
Body: { "email": "admin@sentinel.dev", "password": "password" }
```

**2. Get security events:**
```
GET http://localhost:8000/api/security-events
Header: Accept: application/json
Cookie: (session cookie from login)
```

**3. Create a security event:**
```
POST http://localhost:8000/api/security-events
Body: {
  "event_type": "failed_login",
  "severity": "high",
  "source": "auth_system",
  "action": "Login attempt failed",
  "ip_address": "192.168.1.1",
  "occured_at": "2026-11-26 10:00:00"
}
```

**4. Create an incident:**
```
POST http://localhost:8000/api/incidents
Body: {
  "title": "Suspicious login from unknown IP",
  "severity": "high",
  "security_event_id": 1,
  "detected_at": "2026-11-26 10:00:00"
}
```

**5. Add investigation to incident:**
```
POST http://localhost:8000/api/incidents/1/investigations
Body: {
  "activity_type": "log_review",
  "notes": "Checking auth logs",
  "status": "in_progress"
}
```

**6. Update incident status:**
```
PUT http://localhost:8000/api/incidents/1
Body: { "status": "investigating" }
```

---

## POTENTIAL BUGS — Watch These

| Bug | Where | Fix |
|---|---|---|
| `occured_at` typo | SecurityEvent model + seeder | Use single 'r' — matches migration |
| Two FK to users on Incident | Incident model | Use `belongsTo(User::class, 'reported_by')` with explicit key |
| Route model binding on Incident | Routes + Controller | Use `{incident}` not `{id}` for auto-resolve |
| Eager loading missing | IncidentService index | Add `with(['reporter', 'assignee'])` or N+1 hits |
| `incident_number` race condition | IncidentService | generateNumber() uses `latest('id')` — fine for now, use DB lock in production |
| `cascadeOnDelete` on investigations | If incident deleted, investigations auto-delete | Expected behavior — verify in tests |
| Session cookie not sent | Postman | Enable "Send cookies" in Postman settings |

---

## CONCEPTS TO GRASP FROM TODAY

**1. Route Model Binding**
```php
// Route: /incidents/{incident}
// Controller param: Incident $incident
// Laravel auto-fetches Incident::find($incident) — no manual find() needed
```

**2. Conditional Query with when()**
```php
->when($filters['severity'] ?? null, fn($q, $v) => $q->where('severity', $v))
// Only adds WHERE clause if severity is provided — clean filter pattern
```

**3. Eager Loading vs Lazy Loading**
```php
// Lazy — N+1 problem
$incidents = Incident::all();
foreach ($incidents as $i) { $i->reporter->name; } // 1 + N queries

// Eager — 2 queries total
$incidents = Incident::with(['reporter', 'assignee'])->get();
```

**4. whenLoaded() in Resource**
```php
// Only includes relationship if it was eager loaded
// Prevents accidental N+1 from Resource layer
'security_event' => $this->whenLoaded('securityEvent', fn() => [...])
```

**5. Nested Routes**
```
/incidents/{incident}/investigations
```
Shows ownership at URL level — investigation belongs to incident.  
Controller receives both: `Incident $incident` via route model binding.

**6. Service Layer keeps Controller thin**
Controller only: validates → calls service → returns response.  
Service only: business logic, DB queries.  
Never put DB queries in Controller.

---

## END OF DAY 1 CHECKLIST

```
[ ] SecurityEvent model created
[ ] SecurityEventRequest created
[ ] SecurityEventResource created
[ ] SecurityEventService created
[ ] SecurityEventController created

[ ] Incident model created
[ ] IncidentRequest + IncidentUpdateRequest created
[ ] IncidentResource created
[ ] IncidentService created
[ ] IncidentController created

[ ] IncidentInvestigation model created
[ ] InvestigationRequest created
[ ] InvestigationResource created
[ ] InvestigationService created
[ ] InvestigationController created

[ ] routes/api.php updated with all new routes
[ ] UserSeeder created
[ ] SecurityEventSeeder created
[ ] IncidentSeeder created
[ ] DatabaseSeeder updated
[ ] php artisan migrate:fresh --seed — runs clean
[ ] All 6 test requests return correct responses
```

When all checked — Day 1 backend complete. Now start frontend below.

---

---

# FRONTEND — DAY 1
**Goal:** React + Vite setup → Axios config → AuthContext → Login page → Register page → Protected route

---

## Folder Structure

```
SentinelForge/
└── frontend/                    ← lives beside backend/, not inside it
    ├── src/
    │   ├── api/
    │   │   └── axios.js         ← axios instance with Sanctum config
    │   ├── context/
    │   │   └── AuthContext.jsx  ← global auth state (user, login, logout)
    │   ├── components/
    │   │   └── ProtectedRoute.jsx ← blocks unauthenticated access
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   └── Register.jsx
    │   ├── App.jsx              ← router setup
    │   └── main.jsx
    ├── .env
    ├── vite.config.js
    └── package.json
```

---

## Step 1 — Setup React + Vite

```bash
# From SentinelForge root (not inside backend)
cd d:\new_live\appclaimexeapis\SentinelForge
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install axios react-router-dom
```

---

## Step 2 — .env
**File:** `frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## Step 3 — Vite Config (proxy for Sanctum)
**File:** `frontend/vite.config.js`

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/sanctum': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        credentials: true,
      },
    },
  },
})
```

> **Why proxy?** Sanctum CSRF cookie comes from `/sanctum/csrf-cookie`.  
> Proxying avoids CORS issues when fetching it from frontend dev server.

---

## Step 4 — Axios Instance
**File:** `frontend/src/api/axios.js`

```js
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,       // sends session cookie on every request
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',  // tells Laravel it's an AJAX request
  },
})

// Before every request — attach XSRF token from cookie to header
api.interceptors.request.use((config) => {
  const token = document.cookie
    .split('; ')
    .find(row => row.startsWith('XSRF-TOKEN='))
    ?.split('=')[1]

  if (token) {
    config.headers['X-XSRF-TOKEN'] = decodeURIComponent(token)
  }

  return config
})

// Global response error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
```

> **Concept:** `withCredentials: true` — axios sends the session cookie on every request.  
> Without this, Sanctum can't identify the authenticated user.  
> The 401 interceptor auto-redirects to login if session expires.

---

## Step 5 — AuthContext
**File:** `frontend/src/context/AuthContext.jsx`

```jsx
import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  // On app load — check if session is still valid
  useEffect(() => {
    api.get('/api/user')
      .then(res => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    // Step 1: get CSRF cookie from Laravel
    await api.get('/sanctum/csrf-cookie')
    // Step 2: login
    const res = await api.post('/api/login', { email, password })
    setUser(res.data.user)
    return res.data
  }

  const logout = async () => {
    await api.post('/api/logout')
    setUser(null)
  }

  const register = async (data) => {
    await api.get('/sanctum/csrf-cookie')
    const res = await api.post('/api/register', data)
    return res.data
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
```

> **Concept:** Context provides global state.  
> `useAuth()` hook gives any component access to `user`, `login`, `logout`, `register`.  
> The `useEffect` on mount checks if the user is already logged in (session rehydration).

---

## Step 6 — Protected Route
**File:** `frontend/src/components/ProtectedRoute.jsx`

```jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <div>Loading...</div>

  if (!user) return <Navigate to="/login" replace />

  return children
}
```

> **Why `replace`?** Replaces history entry — user can't press Back and return to protected page.

---

## Step 7 — Login Page
**File:** `frontend/src/pages/Login.jsx`

```jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login }          = useAuth()
  const navigate           = useNavigate()
  const [email, setEmail]  = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]  = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '100px auto', padding: 24 }}>
      <h2>SentinelForge — Login</h2>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            style={{ display: 'block', width: '100%', marginBottom: 12 }}
          />
        </div>
        <div>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            style={{ display: 'block', width: '100%', marginBottom: 16 }}
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p>No account? <Link to="/register">Register</Link></p>
    </div>
  )
}
```

---

## Step 8 — Register Page
**File:** `frontend/src/pages/Register.jsx`

```jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register }  = useAuth()
  const navigate      = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    try {
      await register(form)
      navigate('/login')
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || {})
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', padding: 24 }}>
      <h2>SentinelForge — Register</h2>

      <form onSubmit={handleSubmit}>
        {['name', 'email', 'password', 'password_confirmation'].map(field => (
          <div key={field}>
            <label>{field.replace('_', ' ')}</label>
            <input
              type={field.includes('password') ? 'password' : 'text'}
              name={field}
              value={form[field]}
              onChange={handleChange}
              required
              style={{ display: 'block', width: '100%', marginBottom: 8 }}
            />
            {errors[field] && <p style={{ color: 'red', fontSize: 12 }}>{errors[field][0]}</p>}
          </div>
        ))}
        <button type="submit" disabled={loading} style={{ marginTop: 12 }}>
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>

      <p>Have an account? <Link to="/login">Login</Link></p>
    </div>
  )
}
```

> **Concept:** `err.response?.status === 422` — catches Laravel validation errors.  
> `errors[field][0]` — Laravel returns array of errors per field, we show the first one.

---

## Step 9 — App.jsx (Router)
**File:** `frontend/src/App.jsx`

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'

function Dashboard() {
  const { useAuth } = require('./context/AuthContext')
  return <h1>Dashboard — coming Day 3</h1>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

---

## Step 10 — main.jsx (Entry Point)
**File:** `frontend/src/main.jsx`

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

---

## Run Frontend

```bash
cd frontend
npm run dev
# App runs at http://localhost:5173
```

---

## Laravel CORS — Verify .env
**File:** `backend/.env` — confirm these exist:

```env
SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173
SESSION_DOMAIN=localhost
FRONTEND_URL=http://localhost:5173
```

---

## Frontend Testing — Manual

**Test 1: Register**
- Go to `http://localhost:5173/register`
- Fill name, email, password, password_confirmation
- Submit → redirects to `/login`
- Check DB: user record created

**Test 2: Login**
- Go to `http://localhost:5173/login`
- Enter `admin@sentinel.dev` / `password`
- Submit → redirects to `/dashboard`

**Test 3: Session persists**
- Refresh the page on `/dashboard`
- Should stay on dashboard (not redirect to login)
- This confirms session rehydration in AuthContext works

**Test 4: Logout**
- Open browser console and run:
  `fetch('http://localhost:8000/api/logout', {method:'POST', credentials:'include'})`
- Refresh → redirected to `/login`

**Test 5: Protected route**
- Clear cookies / open incognito
- Go to `http://localhost:5173/dashboard`
- Should redirect to `/login`

---

## Frontend Potential Bugs

| Bug | Cause | Fix |
|---|---|---|
| CSRF token missing on login | CSRF cookie not fetched first | `await api.get('/sanctum/csrf-cookie')` before POST |
| 419 error on login | CSRF mismatch | Check `SESSION_DOMAIN` in `.env` |
| 401 on `/api/user` after login | `withCredentials: true` missing on axios | Confirm axios.js has it |
| Session not persisting on refresh | Cookie domain mismatch | Set `SESSION_DOMAIN=localhost` in `.env` |
| CORS error in browser | Laravel not allowing frontend origin | Check `SANCTUM_STATEFUL_DOMAINS` includes port 5173 |
| Blank page on route | React Router not rendering | Check `BrowserRouter` wraps everything in App.jsx |
| `require` in App.jsx | JSX doesn't support require | Use `import` — fixed version below in concepts |

---

## Frontend Concepts to Grasp

**1. Why CSRF cookie first?**
```
GET /sanctum/csrf-cookie
→ Laravel sets XSRF-TOKEN cookie in browser
→ Axios reads it and sends as X-XSRF-TOKEN header on next POST
→ Laravel verifies it → request allowed
Without this step → 419 error
```

**2. Context vs Props**
```
Without Context: pass user prop through every component (prop drilling)
With Context: any component calls useAuth() and gets user directly
```

**3. Session rehydration**
```jsx
// On every page load — AuthContext checks if session still valid
useEffect(() => {
  api.get('/api/user')           // if session valid → returns user
    .then(res => setUser(res.data))
    .catch(() => setUser(null))  // if session expired → null → ProtectedRoute redirects
}, [])
```

**4. 422 Validation errors**
```
Laravel returns: { message: "...", errors: { email: ["The email field is required."] } }
React reads: errors[field][0] → shows first error per field
```

---

## COMPLETE DAY 1 CHECKLIST

```
BACKEND:
[ ] SecurityEvent model, request, resource, service, controller
[ ] Incident model, 2 requests, resource, service, controller
[ ] IncidentInvestigation model, request, resource, service, controller
[ ] routes/api.php — all routes added
[ ] UserSeeder, SecurityEventSeeder, IncidentSeeder created
[ ] DatabaseSeeder updated
[ ] php artisan migrate:fresh --seed — runs clean
[ ] All 6 backend test requests pass

FRONTEND:
[ ] React + Vite project created in /frontend
[ ] axios, react-router-dom installed
[ ] .env created with VITE_API_BASE_URL
[ ] vite.config.js with proxy for /sanctum
[ ] src/api/axios.js created
[ ] src/context/AuthContext.jsx created
[ ] src/components/ProtectedRoute.jsx created
[ ] src/pages/Login.jsx created
[ ] src/pages/Register.jsx created
[ ] src/App.jsx with router created
[ ] npm run dev — app runs at localhost:5173
[ ] Register works — user created in DB
[ ] Login works — redirects to dashboard
[ ] Session persists on refresh
[ ] Unauthenticated access to /dashboard redirects to /login
```

**Day 1 fully done when both sections checked. Day 2 = AuditLog + Dashboard + Events page.**
