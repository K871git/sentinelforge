# Django Foundations — Laravel Developer's Map
> You already think in MVC, middleware, ORM, migrations, and REST. Django uses different words for the same ideas.  
> This file maps every Laravel concept to Django so you're never lost.

---

## Chapter 1 — Philosophy: Why Django Exists

Laravel's motto: *"The PHP framework for web artisans."*  
Django's motto: *"The web framework for perfectionists with deadlines."*

Both are **batteries-included** frameworks. The key philosophical differences:

| Concern | Laravel | Django |
|---|---|---|
| Language | PHP | Python |
| ORM | Eloquent (Active Record) | Django ORM (also Active Record) |
| Admin Panel | None built-in | Powerful auto-generated admin |
| Routing | Explicit, fluent | URL patterns (regex/path converters) |
| Template engine | Blade | Django Templates / Jinja2 |
| Package manager | Composer | pip + requirements.txt |
| Virtual env | No concept | virtualenv / venv (required) |
| Config | .env + config/*.php | settings.py + .env (via python-decouple) |

**Key mental shift:** In Laravel, you write `php artisan make:controller`. In Django, you write `python manage.py startapp`. Same category of command, different model — in Django a "startapp" creates a mini-module, not just one file.

---

## Chapter 2 — Setup: Your First Django Project

### Step 1 — Python virtual environment

Always use a virtual environment. This is Django's equivalent of `vendor/` but explicit.

```bash
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Your terminal now shows (venv) prefix — you're isolated
```

**Why:** Without a venv, `pip install django` installs globally and projects conflict. Same reason you don't commit `vendor/` and use `composer install` per project.

### Step 2 — Install Django

```bash
pip install django

# Verify
python -m django --version
```

### Step 3 — Create a project

```bash
django-admin startproject sentinelforge .
# The trailing dot = create in current folder, don't nest a folder inside a folder
```

### Step 4 — Run the dev server

```bash
python manage.py runserver
# Open: http://127.0.0.1:8000
```

**Laravel analogy:** `php artisan serve`

---

## Chapter 3 — Project Structure (File by File, Laravel Mapped)

After `django-admin startproject sentinelforge .` you get:

```
sentinelforge/        ← Project config package (like Laravel's config/ + bootstrap/)
    __init__.py       ← Marks this as a Python package (no Laravel equivalent, just leave it)
    settings.py       ← .env + config/app.php + config/database.php ALL IN ONE FILE
    urls.py           ← routes/web.php + routes/api.php combined
    wsgi.py           ← public/index.php entry point for production WSGI servers
    asgi.py           ← Same but for async (WebSocket, async views)
manage.py             ← php artisan (THE command-line tool)
```

### settings.py — the heart of configuration

```python
# settings.py

DEBUG = True          # APP_DEBUG=true in .env

ALLOWED_HOSTS = []    # Like SANCTUM_STATEFUL_DOMAINS — who can call this

INSTALLED_APPS = [    # Like config/app.php providers array
    'django.contrib.admin',       # Auto admin panel (no Laravel equivalent)
    'django.contrib.auth',        # Auth system
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Your own apps go here — same as registering Service Providers
]

DATABASES = {         # config/database.php
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

MIDDLEWARE = [         # bootstrap/app.php ->withMiddleware()
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',   # Laravel's VerifyCsrfToken
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'sentinelforge.urls'  # Points to your main urls.py
```

**Question for you:** In Laravel, `INSTALLED_APPS` = what? Think about where you register `AppServiceProvider` and `SanctumServiceProvider`.  
**Answer:** Service Providers in `config/app.php['providers']`. Same concept — register subsystems.

---

## Chapter 4 — Apps: Django's Module System

This is Django's most important structural concept and has no direct Laravel equivalent.

**In Laravel:** Everything lives in `app/`. You might manually create folders like `app/Services/`, `app/Http/Controllers/`.

**In Django:** You explicitly create "apps" — self-contained modules with their own models, views, URLs, tests.

```bash
python manage.py startapp security_events
# Creates:
security_events/
    migrations/      ← database/migrations/ (per-app!)
    __init__.py
    admin.py         ← register models for auto-admin panel
    apps.py          ← AppServiceProvider equivalent
    models.py        ← app/Models/*.php
    tests.py         ← tests/Feature/*.php
    views.py         ← app/Http/Controllers/*.php
    urls.py          ← routes/api.php (you create this manually)
```

**Register the app in settings.py:**

```python
INSTALLED_APPS = [
    ...
    'security_events',   # Like adding ServiceProvider to config/app.php
]
```

**Rule of thumb for apps:** One app = one domain concept. For SentinelForge:
- `accounts` → auth, users
- `security_events` → event ingestion, storage
- `incidents` → incident tracking
- `ai_analysis` → AI service calls
- `vulnerabilities` → CVE catalog

---

## Chapter 5 — Models (Eloquent → Django ORM)

### Laravel Eloquent:
```php
class SecurityEvent extends Model
{
    protected $fillable = ['event_type', 'severity', 'source_host'];
    protected $casts    = ['metadata' => 'array'];
}
```

### Django ORM equivalent:
```python
# security_events/models.py
from django.db import models

class SecurityEvent(models.Model):
    # Field types replace $casts and $fillable combined
    event_type  = models.CharField(max_length=100)
    severity    = models.CharField(max_length=20, choices=[
        ('critical', 'Critical'),
        ('high',     'High'),
        ('medium',   'Medium'),
        ('low',      'Low'),
    ], default='low')
    source_host = models.CharField(max_length=255, blank=True, null=True)
    metadata    = models.JSONField(blank=True, null=True)   # JSON cast
    occurred_at = models.DateTimeField(null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)   # $timestamps = true
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        db_table   = 'security_events'    # $table = 'security_events'
        ordering   = ['-created_at']       # $defaultOrder (default sort)

    def __str__(self):
        return f"{self.event_type} — {self.severity}"  # Like __toString()
```

### Field type map (Laravel → Django):

| Laravel | Django |
|---|---|
| `string(255)` | `CharField(max_length=255)` |
| `text()` | `TextField()` |
| `integer()` | `IntegerField()` |
| `decimal(8,2)` | `DecimalField(max_digits=8, decimal_places=2)` |
| `boolean()` | `BooleanField()` |
| `json()` | `JSONField()` |
| `timestamp()` | `DateTimeField()` |
| `unsignedBigInteger()` FK | `ForeignKey(Model, on_delete=models.CASCADE)` |
| `unique()` | `unique=True` on the field |
| `nullable()` | `null=True, blank=True` |
| `default('medium')` | `default='medium'` |

**`null=True` vs `blank=True`:** `null=True` = NULL in DB. `blank=True` = allow empty in Django Forms. For DB-only fields, only `null=True` matters.

### Relationships:

```python
class Incident(models.Model):
    title      = models.CharField(max_length=255)
    severity   = models.CharField(max_length=20)
    assigned_to = models.ForeignKey(
        'auth.User',                # Like belongsTo(User::class)
        on_delete=models.SET_NULL,  # SET NULL on delete
        null=True, blank=True,
        related_name='incidents'    # reverse: user.incidents.all()
    )

class InvestigationNote(models.Model):
    incident = models.ForeignKey(
        Incident,
        on_delete=models.CASCADE,   # delete notes when incident deleted
        related_name='notes'
    )
    content = models.TextField()
```

**Relationship map:**

| Laravel | Django |
|---|---|
| `belongsTo` | `ForeignKey` on THIS model |
| `hasMany` | Access via `related_name` on the other model |
| `belongsToMany` | `ManyToManyField` |
| `hasOne` | `OneToOneField` |
| `morphTo/morphMany` | `GenericForeignKey` (contenttypes) |

---

## Chapter 6 — Migrations (Same Concept, Different Syntax)

### Create migration after changing a model:
```bash
python manage.py makemigrations
# Like: php artisan make:migration

python manage.py migrate
# Like: php artisan migrate

python manage.py showmigrations
# Like: php artisan migrate:status
```

**Key difference:** In Laravel, YOU write the migration schema. In Django, `makemigrations` **generates the migration file automatically** from your model changes. You rarely write migrations by hand.

```python
# auto-generated: security_events/migrations/0001_initial.py
from django.db import migrations, models

class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name='SecurityEvent',
            fields=[
                ('id', models.BigAutoField(primary_key=True)),
                ('event_type', models.CharField(max_length=100)),
                ('severity', models.CharField(max_length=20, default='low')),
                ...
            ],
        ),
    ]
```

**Django tracks which migration each app is on** — same as Laravel's `migrations` table.

---

## Chapter 7 — Views (Controllers → Views)

**Mental shift:** Django calls them "views", not controllers. Same thing.

### Function-based view (simplest form):

```python
# security_events/views.py
from django.http import JsonResponse
from .models import SecurityEvent

def event_list(request):
    if request.method == 'GET':
        events = SecurityEvent.objects.all().values()
        return JsonResponse(list(events), safe=False)
```

### Class-based view (closer to Laravel controllers):

```python
from django.views import View
from django.http import JsonResponse
import json

class SecurityEventView(View):

    def get(self, request):
        # Like: public function index(Request $request)
        events = SecurityEvent.objects.filter(severity='critical')
        data   = list(events.values('id', 'event_type', 'severity'))
        return JsonResponse({'data': data})

    def post(self, request):
        # Like: public function store(Request $request)
        body = json.loads(request.body)
        event = SecurityEvent.objects.create(**body)
        return JsonResponse({'id': event.id}, status=201)
```

**Question:** In Laravel, `Auth::user()` gives you the authenticated user. What do you think Django uses?  
**Answer:** `request.user` — it's on the request object directly.

---

## Chapter 8 — URLs (Routes → URLconf)

**Laravel (routes/api.php):**
```php
Route::get('/security-events', [SecurityEventController::class, 'index']);
Route::post('/security-events', [SecurityEventController::class, 'store']);
```

**Django (sentinelforge/urls.py + security_events/urls.py):**

Main urls.py — like Laravel's route groups:
```python
# sentinelforge/urls.py
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),                           # auto admin
    path('api/', include('security_events.urls')),             # Route::prefix('api')
    path('api/auth/', include('accounts.urls')),
]
```

App-level urls.py — create manually:
```python
# security_events/urls.py
from django.urls import path
from . import views

urlpatterns = [
    path('security-events/',      views.SecurityEventView.as_view(), name='events-list'),
    path('security-events/<int:pk>/', views.SecurityEventDetailView.as_view(), name='events-detail'),
]
# <int:pk> = Route::get('/events/{id}', ...) where {id} is an integer
```

**Path converters (like Laravel route constraints):**

| Django | Laravel |
|---|---|
| `<int:pk>` | `{id}` with `->whereNumber('id')` |
| `<str:slug>` | `{slug}` |
| `<slug:slug>` | `{slug}` with slug regex |
| `<uuid:id>` | `{id}` with uuid validation |

---

## Chapter 9 — The Django Admin Panel (No Laravel Equivalent)

This is Django's superpower. Auto-generate a full CRUD admin interface from your models.

```python
# security_events/admin.py
from django.contrib import admin
from .models import SecurityEvent

@admin.register(SecurityEvent)
class SecurityEventAdmin(admin.ModelAdmin):
    list_display  = ['id', 'event_type', 'severity', 'source_host', 'created_at']
    list_filter   = ['severity']           # Sidebar filters
    search_fields = ['event_type', 'source_host']  # Search bar
    ordering      = ['-created_at']
```

Create a superuser:
```bash
python manage.py createsuperuser
```

Visit `http://127.0.0.1:8000/admin/` → full CRUD interface, free, zero extra code.

**Why it matters for learning:** You can seed and inspect your DB visually without Postman or a DB client.

---

## Chapter 10 — Middleware

**Laravel (bootstrap/app.php):**
```php
$middleware->append(CheckIsActive::class);
```

**Django (settings.py MIDDLEWARE list):**
```python
# Create: accounts/middleware.py
class IsActiveMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response  # Like next middleware in chain

    def __call__(self, request):
        if request.user.is_authenticated and not request.user.is_active:
            from django.http import JsonResponse
            return JsonResponse({'error': 'Account inactive'}, status=403)
        return self.get_response(request)  # Pass to next — like $next($request)

# Register in settings.py:
MIDDLEWARE = [
    ...
    'accounts.middleware.IsActiveMiddleware',
]
```

---

## Chapter 11 — Authentication (Built-in)

Django ships with a full auth system: users, passwords (bcrypt by default), sessions, permissions.

```python
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User

# Register
user = User.objects.create_user(
    username='strider',
    email='strider@example.com',
    password='secret'   # auto-hashed with PBKDF2+SHA256
)

# Login
user = authenticate(request, username='strider', password='secret')
if user:
    login(request, user)  # Creates session — like Auth::guard()->attempt()

# Logout
logout(request)  # Like Auth::guard('web')->logout()

# Protect a view
from django.contrib.auth.decorators import login_required

@login_required  # Redirect to login if not authenticated
def protected_view(request):
    return JsonResponse({'user': request.user.username})
```

**Custom User model (best practice — do this FIRST in any project):**
```python
# accounts/models.py
from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    is_active     = models.BooleanField(default=True)
    last_login_at = models.DateTimeField(null=True, blank=True)
    # AbstractUser already has: username, email, password, first_name, last_name

# settings.py — tell Django to use YOUR User model
AUTH_USER_MODEL = 'accounts.User'
```

**Do this before first migration.** Changing it later is painful (same as changing your users table structure after deployment).

---

## Chapter 12 — manage.py Commands (artisan Map)

| php artisan | python manage.py |
|---|---|
| `serve` | `runserver` |
| `migrate` | `migrate` |
| `make:migration` | `makemigrations` |
| `migrate:status` | `showmigrations` |
| `migrate:rollback` | `migrate app_name 0001` (target specific migration) |
| `make:model` | `startapp` (creates the whole app) |
| `tinker` | `shell` (or `shell_plus` with django-extensions) |
| `db:seed` | `loaddata` (fixtures) or write a management command |
| `route:list` | No built-in; install `django-extensions` → `show_urls` |
| custom command | write in `management/commands/` |

### Write a custom management command (artisan equivalent):
```python
# security_events/management/commands/seed_events.py
from django.core.management.base import BaseCommand
from security_events.models import SecurityEvent

class Command(BaseCommand):
    help = 'Seed test security events'

    def handle(self, *args, **options):
        SecurityEvent.objects.create(event_type='login_failure', severity='high')
        self.stdout.write(self.style.SUCCESS('Seeded events'))
```

```bash
python manage.py seed_events
# Like: php artisan db:seed --class=SecurityEventSeeder
```

---

## Chapter 13 — ORM QuerySets (Eloquent Builder Map)

| Laravel Eloquent | Django ORM |
|---|---|
| `SecurityEvent::all()` | `SecurityEvent.objects.all()` |
| `SecurityEvent::find(1)` | `SecurityEvent.objects.get(pk=1)` |
| `SecurityEvent::where('severity', 'critical')` | `SecurityEvent.objects.filter(severity='critical')` |
| `->where('score', '>', 7)` | `.filter(cvss_score__gt=7)` |
| `->whereNull('resolved_at')` | `.filter(resolved_at__isnull=True)` |
| `->whereLike('title', '%login%')` | `.filter(title__icontains='login')` |
| `->orderBy('created_at', 'desc')` | `.order_by('-created_at')` |
| `->limit(10)` | `[:10]` (Python slicing) |
| `->paginate(15)` | `Paginator(queryset, 15)` |
| `->first()` | `.first()` |
| `->count()` | `.count()` |
| `->pluck('email')` | `.values_list('email', flat=True)` |
| `->select('id','email')` | `.values('id', 'email')` |
| `->with('user')` | `.select_related('user')` (FK) |
| `->with('tags')` | `.prefetch_related('tags')` (M2M) |
| `->create([...])` | `Model.objects.create(...)` |
| `->update([...])` | `queryset.update(field=value)` |
| `->delete()` | `queryset.delete()` |

**Lookups (the `__` double-underscore pattern):**
```python
# field__lookup = value
SecurityEvent.objects.filter(
    severity__in=['critical', 'high'],   # whereIn
    created_at__gte='2024-01-01',        # where >= date
    source_host__startswith='192.168',   # whereLike '192.168%'
    metadata__has_key='port',            # JSON field lookup
)
```

**Question:** In Eloquent, N+1 is solved with `->with('relation')`. What is Django's equivalent for a ForeignKey relationship?  
**Answer:** `.select_related('user')` — does a SQL JOIN. `.prefetch_related()` does a separate query and stitches in Python — better for M2M or reverse FK.

---

## Chapter 14 — Testing

**Laravel (PHPUnit):**
```php
class SecurityEventTest extends TestCase {
    use RefreshDatabase;
    public function test_can_create_event(): void {
        $response = $this->postJson('/api/security-events', [...]);
        $response->assertStatus(201);
    }
}
```

**Django (unittest / pytest):**
```python
# security_events/tests.py
from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from .models import SecurityEvent

User = get_user_model()

class SecurityEventTest(TestCase):
    # TestCase wraps each test in a transaction and rolls back = RefreshDatabase

    def setUp(self):
        # Like: User::factory()->create() in setUp
        self.user = User.objects.create_user(username='test', password='pass')
        self.client = Client()
        self.client.force_login(self.user)  # Like: $this->actingAs($user)

    def test_can_list_events(self):
        SecurityEvent.objects.create(event_type='login_failure', severity='high')
        response = self.client.get('/api/security-events/')
        self.assertEqual(response.status_code, 200)   # assertStatus(200)

    def test_unauthenticated_returns_401(self):
        client = Client()   # fresh, not logged in
        response = client.get('/api/security-events/')
        self.assertEqual(response.status_code, 401)
```

```bash
python manage.py test
# Like: php artisan test
```

---

## Self-Check Questions

After reading this file, answer these without looking:

1. What is a Django "app" and why is it different from a Laravel controller?
2. Where do you register a Django app? What is the Laravel equivalent?
3. What does `makemigrations` do that `php artisan make:migration` doesn't?
4. What is `request.user` in Django? What's the Laravel equivalent?
5. Why should you create a custom User model BEFORE the first migration?
6. What is the Django ORM equivalent of `->with('user')` for a ForeignKey?
7. What does `null=True, blank=True` mean — why both?
8. How do you protect a view to require authentication in Django?

---

**Next:** [02_databases_rest.md](02_databases_rest.md) — MySQL, PostgreSQL, MongoDB + Django REST Framework
