# Django — Databases & REST APIs
> Connecting MySQL / PostgreSQL / MongoDB. Building production-grade REST APIs with Django REST Framework.  
> Laravel analogy at every step.

---

## Chapter 1 — Django with MySQL

Install the driver:
```bash
pip install mysqlclient
# or if mysqlclient fails to compile:
pip install PyMySQL
```

**settings.py:**
```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME':   'sentinelforge',
        'USER':   'santinel',
        'PASSWORD': 'santineldoom',
        'HOST':   '127.0.0.1',
        'PORT':   '3307',
        'OPTIONS': {
            'charset': 'utf8mb4',
            'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
        }
    }
}
```

**Use .env instead of hardcoding (python-decouple):**
```bash
pip install python-decouple
```

```python
# settings.py
from decouple import config

DATABASES = {
    'default': {
        'ENGINE':   'django.db.backends.mysql',
        'NAME':     config('DB_NAME'),
        'USER':     config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST':     config('DB_HOST', default='127.0.0.1'),
        'PORT':     config('DB_PORT', default='3306'),
    }
}
```

```bash
# .env
DB_NAME=sentinelforge
DB_USER=santinel
DB_PASSWORD=santineldoom
DB_HOST=127.0.0.1
DB_PORT=3307
```

```bash
python manage.py migrate   # Creates Django system tables + your app tables
```

---

## Chapter 2 — Django with PostgreSQL

```bash
pip install psycopg2-binary
```

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME':   config('DB_NAME'),
        'USER':   config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST':   config('DB_HOST', default='localhost'),
        'PORT':   config('DB_PORT', default='5432'),
    }
}
```

**PostgreSQL-specific field types Django unlocks:**
```python
from django.contrib.postgres.fields import ArrayField, HStoreField

class ThreatFeed(models.Model):
    tags    = ArrayField(models.CharField(max_length=50))  # TEXT[] column
    details = HStoreField()   # Key-value store column
    # JSONField works on both MySQL and PostgreSQL
```

**When to pick PostgreSQL over MySQL:**
- Full-text search (`SearchVector`, `SearchRank`)
- Array and JSONB operators
- Better concurrent write handling (row-level locking)
- Production security tooling leans toward PostgreSQL

---

## Chapter 3 — Django with MongoDB

MongoDB is NOT supported by Django's built-in ORM — the ORM assumes a relational backend.  
You have three options:

| Option | What it is | Trade-off |
|---|---|---|
| **MongoEngine** | ODM (like Eloquent but for Mongo) | Full-featured, doesn't use Django ORM |
| **Djongo** | Transpiles Django ORM → Mongo queries | Buggy on complex queries, abandoned |
| **Motor + raw** | Async MongoDB driver, no ORM | Full control, more code |

**Recommendation: MongoEngine for SentinelForge AI service (clean ODM, production-ready).**

```bash
pip install mongoengine
```

```python
# settings.py — tell MongoEngine to connect (don't use DATABASES for Mongo)
import mongoengine

MONGODB_SETTINGS = {
    'db':   'sentinelforge_events',
    'host': '127.0.0.1',
    'port': 27017,
}
mongoengine.connect(**MONGODB_SETTINGS)
```

**Define a MongoEngine Document (like a Django model, but for Mongo):**
```python
# security_events/documents.py  (name it documents.py to avoid confusion)
import mongoengine as me
from datetime import datetime

class SecurityEventDocument(me.Document):
    event_type   = me.StringField(max_length=100, required=True)
    severity     = me.StringField(choices=['critical','high','medium','low'], default='low')
    source_host  = me.StringField(max_length=255)
    source_ip    = me.StringField(max_length=45)
    metadata     = me.DictField()          # Equivalent of JSON column — flexible nested data
    occurred_at  = me.DateTimeField()
    created_at   = me.DateTimeField(default=datetime.utcnow)

    meta = {
        'collection': 'security_events',   # Like db_table in Django
        'indexes': ['severity', 'occurred_at', 'source_ip'],
    }

    def to_dict(self):
        return {
            'id':         str(self.id),    # MongoDB ObjectId → string
            'event_type': self.event_type,
            'severity':   self.severity,
            'source_host': self.source_host,
            'metadata':   self.metadata,
        }
```

**MongoEngine QuerySet (same pattern as Django ORM):**
```python
# All events
SecurityEventDocument.objects.all()

# Filter
SecurityEventDocument.objects(severity='critical')
SecurityEventDocument.objects(source_ip__startswith='192.168')

# Create
SecurityEventDocument(event_type='port_scan', severity='high').save()

# Count
SecurityEventDocument.objects(severity='critical').count()

# Delete
SecurityEventDocument.objects(severity='low').delete()
```

**Question:** Why use MongoDB for `security_events` instead of MySQL?  
**Answer:** Security events have variable `metadata` — a port scan event has different fields than an auth failure. In MySQL you'd have sparse columns or ugly JSON strings. In MongoDB, each document naturally carries its own shape. At 1M+ events, MongoDB's horizontal scaling also beats MySQL.

---

## Chapter 4 — Multiple Databases in One Django Project

Django supports multiple databases simultaneously. This is key for SentinelForge:

```python
# settings.py
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',  # Relational: users, incidents, auth
        'NAME':   'sentinelforge',
        ...
    },
    'analytics': {
        'ENGINE': 'django.db.backends.postgresql',  # Optional: reporting, analytics
        'NAME':   'sentinelforge_analytics',
        ...
    }
}
```

**Database router — tell Django which model goes to which DB:**
```python
# core/db_router.py
class AnalyticsRouter:
    def db_for_read(self, model, **hints):
        if model._meta.app_label == 'analytics':
            return 'analytics'
        return 'default'

    def db_for_write(self, model, **hints):
        if model._meta.app_label == 'analytics':
            return 'analytics'
        return 'default'

    def allow_migrate(self, db, app_label, **hints):
        if app_label == 'analytics':
            return db == 'analytics'
        return db == 'default'

# settings.py
DATABASE_ROUTERS = ['core.db_router.AnalyticsRouter']
```

For MongoDB (MongoEngine) — it runs alongside Django's ORM completely separately. Models → MySQL, Documents → MongoDB.

---

## Chapter 5 — Django REST Framework (DRF)

**What it is:** DRF is to Django what Laravel's API layer is to PHP — adds serializers, authentication, permissions, viewsets, and routers on top of Django.

```bash
pip install djangorestframework
```

```python
# settings.py
INSTALLED_APPS = [
    ...
    'rest_framework',
]
```

**Global DRF config:**
```python
# settings.py
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
        'rest_framework.authentication.TokenAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',  # auth:sanctum equivalent
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 15,
}
```

---

## Chapter 6 — Serializers (Laravel Resources)

**Laravel Resource:**
```php
class VulnerabilityResource extends JsonResource {
    public function toArray(Request $request): array {
        return [
            'id'         => $this->id,
            'cve_id'     => $this->cve_id,
            'severity'   => $this->severity,
            'cvss_score' => $this->cvss_score,
        ];
    }
}
```

**Django Serializer:**
```python
# vulnerabilities/serializers.py
from rest_framework import serializers
from .models import Vulnerability

class VulnerabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model  = Vulnerability
        fields = ['id', 'cve_id', 'title', 'severity', 'cvss_score',
                  'affected_product', 'affected_version', 'remediation',
                  'published_at']
        read_only_fields = ['id', 'published_at']

# Explicit serializer (more control — like writing toArray() manually):
class VulnerabilityDetailSerializer(serializers.Serializer):
    id          = serializers.IntegerField(read_only=True)
    cve_id      = serializers.CharField(max_length=30)
    severity    = serializers.ChoiceField(choices=['critical','high','medium','low'])
    cvss_score  = serializers.DecimalField(max_digits=3, decimal_places=1)
```

**Serializer for input validation (FormRequest equivalent):**
```python
class CreateSecurityEventSerializer(serializers.ModelSerializer):
    class Meta:
        model  = SecurityEvent
        fields = ['event_type', 'severity', 'source_host', 'metadata']

    def validate_severity(self, value):
        # Like: Rule::in(['critical','high','medium','low'])
        allowed = ['critical', 'high', 'medium', 'low']
        if value not in allowed:
            raise serializers.ValidationError(f"Must be one of: {allowed}")
        return value

    def validate(self, data):
        # Cross-field validation — like a custom FormRequest rule
        if data.get('severity') == 'critical' and not data.get('source_host'):
            raise serializers.ValidationError("Critical events must have a source_host")
        return data
```

**Using a serializer:**
```python
serializer = CreateSecurityEventSerializer(data=request.data)
if serializer.is_valid():                        # Like $request->validated()
    event = serializer.save()                    # Creates the model
    return Response(serializer.data, status=201)
return Response(serializer.errors, status=422)   # Validation errors
```

**Question:** What is the DRF equivalent of `$request->validated()`?  
**Answer:** `serializer.validated_data` — a dict of cleaned, validated data after `is_valid()` passes.

---

## Chapter 7 — API Views (Controllers → DRF Views)

### Level 1: `@api_view` decorator (function-based, simplest)
```python
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def security_events(request):
    if request.method == 'GET':
        events = SecurityEvent.objects.all()
        serializer = SecurityEventSerializer(events, many=True)
        return Response({'data': serializer.data})

    serializer = CreateSecurityEventSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=201)
    return Response(serializer.errors, status=422)
```

### Level 2: `APIView` class (Class-based, like a Laravel controller)
```python
from rest_framework.views import APIView

class SecurityEventListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        severity = request.query_params.get('severity')   # $request->input('severity')
        queryset = SecurityEvent.objects.all()
        if severity:
            queryset = queryset.filter(severity=severity)
        serializer = SecurityEventSerializer(queryset, many=True)
        return Response({'data': serializer.data})

    def post(self, request):
        serializer = CreateSecurityEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)  # 422 auto on fail
        serializer.save()
        return Response(serializer.data, status=201)

class SecurityEventDetailView(APIView):
    def get_object(self, pk):
        try:
            return SecurityEvent.objects.get(pk=pk)
        except SecurityEvent.DoesNotExist:
            raise Http404

    def get(self, request, pk):
        event = self.get_object(pk)
        return Response(SecurityEventSerializer(event).data)

    def put(self, request, pk):
        event      = self.get_object(pk)
        serializer = CreateSecurityEventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk):
        self.get_object(pk).delete()
        return Response(status=204)
```

### Level 3: `GenericAPIView` + Mixins (like extending a base controller)
```python
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView

class SecurityEventListView(ListCreateAPIView):
    queryset            = SecurityEvent.objects.all()
    serializer_class    = SecurityEventSerializer
    permission_classes  = [IsAuthenticated]
    # DRF handles GET (list) and POST (create) automatically

class SecurityEventDetailView(RetrieveUpdateDestroyAPIView):
    queryset            = SecurityEvent.objects.all()
    serializer_class    = SecurityEventSerializer
    permission_classes  = [IsAuthenticated]
    # DRF handles GET (detail), PUT, PATCH, DELETE automatically
```

### Level 4: `ViewSet` + Router (Laravel Route::resource equivalent)
```python
# security_events/views.py
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response

class SecurityEventViewSet(ModelViewSet):
    queryset           = SecurityEvent.objects.all()
    serializer_class   = SecurityEventSerializer
    permission_classes = [IsAuthenticated]
    # Gives you: list, create, retrieve, update, partial_update, destroy — FREE

    def get_queryset(self):
        # Dynamic filtering — like scopeFilter() in Laravel
        qs = super().get_queryset()
        severity = self.request.query_params.get('severity')
        if severity:
            qs = qs.filter(severity=severity)
        return qs

    @action(detail=False, methods=['get'], url_path='stats')
    def stats(self, request):
        # Custom action — like Route::get('/security-events/stats', ...)
        return Response({
            'total':    SecurityEvent.objects.count(),
            'critical': SecurityEvent.objects.filter(severity='critical').count(),
        })
```

```python
# security_events/urls.py
from rest_framework.routers import DefaultRouter
from .views import SecurityEventViewSet

router = DefaultRouter()
router.register('security-events', SecurityEventViewSet, basename='security-events')

urlpatterns = router.urls
# Auto-generates:
# GET  /security-events/        → list
# POST /security-events/        → create
# GET  /security-events/{id}/   → retrieve
# PUT  /security-events/{id}/   → update
# DELETE /security-events/{id}/ → destroy
# GET  /security-events/stats/  → custom action
```

**Route::resource() comparison:**

| Laravel | DRF Router |
|---|---|
| `Route::resource('events', EventController::class)` | `router.register('events', EventViewSet)` |
| `Route::get('events/stats', [Controller::class, 'stats'])` | `@action(detail=False, methods=['get'])` |
| `->only(['index','store'])` | override `http_method_names` or use `ReadOnlyModelViewSet` |

---

## Chapter 8 — Filtering, Search, Ordering (django-filter)

```bash
pip install django-filter
```

```python
# security_events/filters.py
import django_filters
from .models import SecurityEvent

class SecurityEventFilter(django_filters.FilterSet):
    severity     = django_filters.CharFilter()
    source_host  = django_filters.CharFilter(lookup_expr='icontains')  # LIKE %host%
    from_date    = django_filters.DateTimeFilter(field_name='occurred_at', lookup_expr='gte')
    to_date      = django_filters.DateTimeFilter(field_name='occurred_at', lookup_expr='lte')

    class Meta:
        model  = SecurityEvent
        fields = ['severity', 'source_host']

# views.py — add to ViewSet
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

class SecurityEventViewSet(ModelViewSet):
    ...
    filter_backends  = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class  = SecurityEventFilter
    search_fields    = ['event_type', 'source_host']  # ?search=keyword
    ordering_fields  = ['created_at', 'severity']     # ?ordering=-created_at
```

---

## Chapter 9 — Authentication in DRF

### Option A: Session Authentication (like Sanctum SPA)
Works with Django's built-in session. Frontend must send cookies + CSRF.
```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
    ]
}
```

### Option B: Token Authentication (like Sanctum API tokens)
```bash
# settings.py INSTALLED_APPS:
'rest_framework.authtoken',

# Then migrate:
python manage.py migrate
```

```python
# Generate token for user:
from rest_framework.authtoken.models import Token
token, created = Token.objects.get_or_create(user=user)

# Client sends:
# Authorization: Token abc123def456

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
    ]
}
```

### Option C: JWT (most common for SPAs and microservices)
```bash
pip install djangorestframework-simplejwt
```

```python
# settings.py
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ]
}

# urls.py
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path('api/auth/token/',         TokenObtainPairView.as_view()),
    path('api/auth/token/refresh/', TokenRefreshView.as_view()),
]
```

**Client flow:** POST `/api/auth/token/` → get `access` + `refresh` tokens → send `Authorization: Bearer <access>` on every request.

**Comparison:**

| Auth type | Use when |
|---|---|
| Session | Traditional web app, Django frontend, SPA on same domain |
| Token | Mobile apps, CLI tools, simple API consumers |
| JWT | Microservices, stateless APIs, React SPA, cross-domain |

---

## Chapter 10 — Permissions

```python
from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsAdminOrReadOnly(BasePermission):
    # Like Gate::define('admin-only', ...) in Laravel
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:  # GET, HEAD, OPTIONS
            return True
        return request.user.is_staff       # Admin only for mutations

class IsOwnerOrAdmin(BasePermission):
    # Object-level permission — like Policy in Laravel
    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True
        return obj.user == request.user   # Like Policy: $user->id === $model->user_id

# Apply to ViewSet:
class IncidentViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdminOrReadOnly]
```

**Permission map:**

| Laravel | DRF |
|---|---|
| `auth:sanctum` middleware | `IsAuthenticated` permission class |
| `Gate::allows('admin')` | Custom `BasePermission` subclass |
| `Policy` class | `has_object_permission()` |
| `$this->authorize('update', $model)` | `self.check_object_permissions(request, obj)` |

---

## Chapter 11 — Feature Blueprint (How to Add Any Feature)

This is the repeatable pattern. Every feature in Django follows the same 7 steps.

**Example: Adding "Vulnerabilities" feature**

### Step 1 — Create the app
```bash
python manage.py startapp vulnerabilities
```

### Step 2 — Define the model
```python
# vulnerabilities/models.py
class Vulnerability(models.Model):
    cve_id          = models.CharField(max_length=30, unique=True, null=True)
    title           = models.CharField(max_length=255)
    severity        = models.CharField(max_length=20, default='medium')
    cvss_score      = models.DecimalField(max_digits=3, decimal_places=1, null=True)
    affected_product = models.CharField(max_length=255, null=True, blank=True)
    remediation     = models.TextField(null=True, blank=True)
    published_at    = models.DateTimeField(null=True, blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)
```

### Step 3 — Register app + create migration
```python
# settings.py INSTALLED_APPS: 'vulnerabilities'
```
```bash
python manage.py makemigrations vulnerabilities
python manage.py migrate
```

### Step 4 — Create serializer
```python
# vulnerabilities/serializers.py
class VulnerabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model  = Vulnerability
        fields = '__all__'
```

### Step 5 — Create ViewSet
```python
# vulnerabilities/views.py
class VulnerabilityViewSet(ReadOnlyModelViewSet):  # read-only catalog
    queryset           = Vulnerability.objects.order_by('-cvss_score')
    serializer_class   = VulnerabilitySerializer
    permission_classes = [IsAuthenticated]
    filter_backends    = [DjangoFilterBackend]
    filterset_fields   = ['severity']
```

### Step 6 — Wire URLs
```python
# vulnerabilities/urls.py
router = DefaultRouter()
router.register('vulnerabilities', VulnerabilityViewSet)
urlpatterns = router.urls

# sentinelforge/urls.py
path('api/', include('vulnerabilities.urls')),
```

### Step 7 — Register in Admin + write tests
```python
# vulnerabilities/admin.py
admin.site.register(Vulnerability)
```
```python
# vulnerabilities/tests.py
class VulnerabilityTest(TestCase):
    def test_list_returns_200(self): ...
    def test_filter_by_severity(self): ...
    def test_unauthenticated_returns_401(self): ...
```

**This 7-step pattern works for every domain feature in the system.**

---

## Chapter 12 — Pagination

```python
# core/pagination.py
from rest_framework.pagination import PageNumberPagination

class StandardPagination(PageNumberPagination):
    page_size             = 15
    page_size_query_param = 'per_page'   # ?per_page=50
    max_page_size         = 100

# settings.py
REST_FRAMEWORK = {
    'DEFAULT_PAGINATION_CLASS': 'core.pagination.StandardPagination',
    'PAGE_SIZE': 15,
}
```

Response shape (matches what your React frontend already expects):
```json
{
    "count": 150,
    "next":  "http://api/security-events/?page=2",
    "previous": null,
    "results": [...]
}
```

**Laravel paginate() returns `meta.last_page`. DRF returns `count` and `next` URL. Adjust your React `Vulnerabilities.jsx` accordingly** when connecting to Django backend.

---

## Self-Check Questions

1. What is the DRF equivalent of a Laravel Resource class?
2. What does `serializer.is_valid(raise_exception=True)` do vs `serializer.is_valid()`?
3. When do you use `ModelViewSet` vs `GenericAPIView`?
4. What is the difference between `select_related()` and `prefetch_related()`?
5. What authentication method would you use for SentinelForge's React frontend? Why?
6. What is `has_object_permission()` and when does Django call it?
7. Why can't you use Django's built-in ORM with MongoDB?
8. If you have a ViewSet, how do you add a custom non-CRUD endpoint like `/security-events/stats/`?

---

**Next:** [03_ai_dsa_advanced.md](03_ai_dsa_advanced.md) — AI analysis service, Celery, Ollama integration, Python DSA
