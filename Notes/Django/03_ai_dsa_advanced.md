# Django — AI Service, DSA & Advanced Patterns
> Building the SentinelForge AI analysis microservice.  
> Python DSA for SE-I interviews. Advanced Django for production.

---

## Chapter 1 — The AI Service Architecture

Before writing code, understand what this service does:

```
Laravel (orchestrator)
    │
    └──► POST /api/analyze  (Django AI service)
              │
              ├──► Validate input (DRF serializer)
              ├──► Store request in MongoDB (pending)
              ├──► Send to Ollama (local LLM)
              ├──► Parse + validate response
              ├──► Update MongoDB record (completed/failed)
              └──► Return structured result to Laravel
```

**Why Django for this and not just Python scripts?**
- Persistent HTTP service (Laravel calls it like any API)
- DRF gives you auth, validation, structured responses for free
- Celery integration for async analysis (don't block the HTTP request)
- MongoDB via MongoEngine for schemaless analysis storage
- Admin panel to inspect analysis requests/results during dev

---

## Chapter 2 — Project Setup for AI Service

```bash
mkdir ai_service
cd ai_service
python -m venv venv
venv\Scripts\activate   # Windows

pip install django djangorestframework mongoengine python-decouple requests celery redis
django-admin startproject config .
python manage.py startapp analysis
```

**Directory structure:**
```
ai_service/
├── config/
│   ├── settings.py
│   ├── urls.py
│   └── celery.py          ← Async task queue setup
├── analysis/
│   ├── documents.py       ← MongoDB documents (not Django models)
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   ├── tasks.py           ← Celery async tasks
│   ├── ollama_client.py   ← Ollama HTTP wrapper
│   └── tests.py
├── manage.py
├── requirements.txt
└── .env
```

---

## Chapter 3 — MongoDB Document for AI Analyses

```python
# analysis/documents.py
import mongoengine as me
from datetime import datetime

class AiAnalysis(me.Document):
    # Input
    analysis_type   = me.StringField(choices=[
        'threat_assessment', 'event_correlation', 'vulnerability_analysis',
        'incident_summary', 'log_analysis'
    ], required=True)
    model_name      = me.StringField(default='llama3.2')
    input_data      = me.DictField(required=True)   # Flexible: event data, log entries, etc.
    prompt_used     = me.StringField()

    # Output
    result          = me.DictField()
    raw_response    = me.StringField()   # Keep the raw LLM output for debugging
    status          = me.StringField(choices=['pending','processing','completed','failed'],
                                     default='pending')
    error_message   = me.StringField()

    # Metadata
    requested_by    = me.IntField()     # Laravel user ID (FK to MySQL user, by ID only)
    model_version   = me.StringField()
    tokens_used     = me.IntField()
    processing_ms   = me.IntField()

    created_at      = me.DateTimeField(default=datetime.utcnow)
    completed_at    = me.DateTimeField()

    meta = {
        'collection': 'ai_analyses',
        'indexes': ['status', 'analysis_type', 'created_at', 'requested_by'],
    }

    def mark_completed(self, result: dict, raw: str, ms: int):
        self.status       = 'completed'
        self.result       = result
        self.raw_response = raw
        self.processing_ms = ms
        self.completed_at = datetime.utcnow()
        self.save()

    def mark_failed(self, error: str):
        self.status        = 'failed'
        self.error_message = error
        self.completed_at  = datetime.utcnow()
        self.save()
```

---

## Chapter 4 — Ollama Client (HTTP Wrapper)

Ollama runs locally on port 11434. It has a simple REST API.

```python
# analysis/ollama_client.py
import requests
import json
import time
from typing import Optional

OLLAMA_BASE_URL = 'http://localhost:11434'

class OllamaError(Exception):
    pass

class OllamaClient:
    def __init__(self, model: str = 'llama3.2', timeout: int = 60):
        self.model   = model
        self.timeout = timeout

    def generate(self, prompt: str, system: str = None) -> dict:
        """
        Call Ollama /api/generate endpoint.
        Returns: {'response': str, 'tokens': int, 'ms': int}
        """
        payload = {
            'model':  self.model,
            'prompt': prompt,
            'stream': False,  # Wait for full response
        }
        if system:
            payload['system'] = system

        start = time.time()
        try:
            resp = requests.post(
                f'{OLLAMA_BASE_URL}/api/generate',
                json=payload,
                timeout=self.timeout
            )
            resp.raise_for_status()
        except requests.Timeout:
            raise OllamaError(f"Ollama timeout after {self.timeout}s")
        except requests.ConnectionError:
            raise OllamaError("Cannot connect to Ollama — is it running?")
        except requests.HTTPError as e:
            raise OllamaError(f"Ollama HTTP error: {e}")

        ms   = int((time.time() - start) * 1000)
        data = resp.json()

        return {
            'response': data.get('response', ''),
            'tokens':   data.get('eval_count', 0),
            'ms':       ms,
        }

    def analyze_threat(self, event_data: dict) -> dict:
        """
        Structured prompt for threat analysis.
        Always returns a parseable dict — NEVER trust raw LLM output directly.
        """
        system_prompt = """You are a cybersecurity analyst AI assistant.
        Analyze security events and return ONLY valid JSON.
        Never include explanations outside the JSON structure."""

        prompt = f"""Analyze this security event and return JSON:

Event: {json.dumps(event_data, indent=2)}

Return this exact JSON structure:
{{
    "threat_level": "critical|high|medium|low",
    "summary": "one sentence description",
    "attack_type": "identified attack pattern or null",
    "recommended_action": "what analyst should do",
    "confidence": 0.0 to 1.0
}}"""

        result = self.generate(prompt, system=system_prompt)
        return self._parse_json_response(result['response']), result['tokens'], result['ms']

    def _parse_json_response(self, raw: str) -> dict:
        """
        LLMs often wrap JSON in markdown code blocks.
        Extract and parse safely — never eval(), never trust blindly.
        """
        raw = raw.strip()

        # Strip ```json ... ``` markdown wrapping
        if '```' in raw:
            raw = raw.split('```')[1]
            if raw.startswith('json'):
                raw = raw[4:]

        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            # Fallback: try to find {} block in the response
            start = raw.find('{')
            end   = raw.rfind('}')
            if start != -1 and end != -1:
                try:
                    return json.loads(raw[start:end+1])
                except json.JSONDecodeError:
                    pass
            raise OllamaError(f"Could not parse LLM response as JSON: {raw[:200]}")

# Key principle: ALWAYS validate AI output. Never trust it.
# AI output = untrusted data, same as user input.
```

**Question:** Why do we never use `eval()` on LLM output?  
**Answer:** `eval()` executes arbitrary Python code. If the model hallucinates `__import__('os').system('rm -rf /')`, you've got remote code execution. Always `json.loads()`, always validate the schema after parsing.

---

## Chapter 5 — Celery: Async Task Queue

**Why async for AI analysis?**  
Ollama can take 5–60 seconds per request. If a Laravel HTTP request waits for it, the HTTP timeout fires, the user sees an error, and you've wasted the analysis.

**Pattern:** Accept the job → return job ID immediately → process in background → client polls for result.

```
Client POST /analyze →  "job_id: abc123, status: pending" (instant)
                              │
                              ▼
                        Celery Worker picks up task
                              │
                              ▼
                        Ollama processes (10–60s)
                              │
                              ▼
                        MongoDB updated: status=completed
                              │
Client GET /analyze/abc123 → "status: completed, result: {...}"
```

### Setup Celery:

```bash
pip install celery redis
# Redis runs on localhost:6379 — same role as Laravel's queue driver
```

```python
# config/celery.py
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('ai_service')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()

# config/__init__.py
from .celery import app as celery_app
__all__ = ['celery_app']

# settings.py
CELERY_BROKER_URL       = 'redis://localhost:6379/0'  # Queue storage
CELERY_RESULT_BACKEND   = 'redis://localhost:6379/0'  # Result storage
```

```python
# analysis/tasks.py
from celery import shared_task
from .documents import AiAnalysis
from .ollama_client import OllamaClient, OllamaError

@shared_task(bind=True, max_retries=2)
def run_threat_analysis(self, analysis_id: str):
    """
    Celery task — runs in background worker, not in HTTP request.
    analysis_id = MongoDB ObjectId as string.
    """
    try:
        analysis = AiAnalysis.objects.get(id=analysis_id)
        analysis.status = 'processing'
        analysis.save()

        client = OllamaClient(model=analysis.model_name)
        result, tokens, ms = client.analyze_threat(analysis.input_data)

        # Validate the result schema before storing
        required_keys = {'threat_level', 'summary', 'recommended_action', 'confidence'}
        if not required_keys.issubset(result.keys()):
            raise ValueError(f"AI response missing keys: {required_keys - result.keys()}")

        analysis.tokens_used = tokens
        analysis.mark_completed(result, str(result), ms)

    except OllamaError as exc:
        analysis.mark_failed(str(exc))
        raise self.retry(exc=exc, countdown=30)   # Retry after 30s

    except Exception as exc:
        analysis.mark_failed(str(exc))
```

### Start the Celery worker:
```bash
celery -A config worker --loglevel=info
# Like running: php artisan queue:work
```

---

## Chapter 6 — Analysis API Endpoint

```python
# analysis/serializers.py
from rest_framework import serializers

class AnalysisRequestSerializer(serializers.Serializer):
    analysis_type = serializers.ChoiceField(choices=[
        'threat_assessment', 'event_correlation', 'vulnerability_analysis',
        'incident_summary', 'log_analysis'
    ])
    model_name    = serializers.CharField(default='llama3.2', required=False)
    input_data    = serializers.DictField()   # Flexible input

    def validate_input_data(self, value):
        if not value:
            raise serializers.ValidationError("input_data cannot be empty")
        return value

class AnalysisResultSerializer(serializers.Serializer):
    id              = serializers.CharField()
    analysis_type   = serializers.CharField()
    status          = serializers.CharField()
    result          = serializers.DictField(allow_null=True)
    error_message   = serializers.CharField(allow_null=True)
    processing_ms   = serializers.IntegerField(allow_null=True)
    created_at      = serializers.DateTimeField()
```

```python
# analysis/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .documents import AiAnalysis
from .serializers import AnalysisRequestSerializer, AnalysisResultSerializer
from .tasks import run_threat_analysis

class AnalysisView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = AnalysisRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Store in MongoDB as pending
        analysis = AiAnalysis(
            analysis_type = data['analysis_type'],
            model_name    = data.get('model_name', 'llama3.2'),
            input_data    = data['input_data'],
            requested_by  = request.user.id,  # Laravel user ID passed via JWT
        )
        analysis.save()

        # Queue async task — returns immediately
        run_threat_analysis.delay(str(analysis.id))

        return Response({
            'id':     str(analysis.id),
            'status': 'pending',
            'message': 'Analysis queued'
        }, status=202)   # 202 Accepted = "we got it, processing"

    def get(self, request):
        analyses = AiAnalysis.objects(requested_by=request.user.id).order_by('-created_at')[:20]
        return Response([{
            'id':     str(a.id),
            'type':   a.analysis_type,
            'status': a.status,
        } for a in analyses])


class AnalysisDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, analysis_id):
        try:
            analysis = AiAnalysis.objects.get(id=analysis_id, requested_by=request.user.id)
        except AiAnalysis.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

        return Response({
            'id':            str(analysis.id),
            'analysis_type': analysis.analysis_type,
            'status':        analysis.status,
            'result':        analysis.result,
            'error':         analysis.error_message,
            'processing_ms': analysis.processing_ms,
            'created_at':    analysis.created_at.isoformat(),
        })
```

---

## Chapter 7 — Connecting Laravel → Django

Laravel calls the Django AI service as a plain HTTP client:

```php
// Laravel: app/Services/AiAnalysisService.php
use Illuminate\Support\Facades\Http;

class AiAnalysisService
{
    private string $baseUrl;

    public function __construct()
    {
        $this->baseUrl = config('services.ai_service.url', 'http://127.0.0.1:8001');
    }

    public function queueAnalysis(string $type, array $inputData, int $userId): array
    {
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . config('services.ai_service.key'),
            'Content-Type'  => 'application/json',
        ])->post("{$this->baseUrl}/api/analyze/", [
            'analysis_type' => $type,
            'input_data'    => $inputData,
        ]);

        if (!$response->successful()) {
            throw new RuntimeException('AI service error: ' . $response->body());
        }

        return $response->json();  // ['id' => 'abc123', 'status' => 'pending']
    }

    public function getResult(string $analysisId): array
    {
        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . config('services.ai_service.key'),
        ])->get("{$this->baseUrl}/api/analyze/{$analysisId}/");

        return $response->json();
    }
}
```

**Service-to-service auth options:**
1. **Shared secret key** — simplest, stored in both `.env` files
2. **JWT** — Laravel generates a token, Django validates it
3. **Internal network only** — no auth if services are in same private network (dev only)

---

## Chapter 8 — Python DSA for SE-I Interviews

Python is the dominant language for DSA interviews. These patterns connect to SentinelForge concepts.

### Arrays & Sliding Window
```python
# Problem: Find the hour with maximum security events (sliding window)
def max_events_in_window(events: list[int], k: int) -> int:
    """events = list of event counts per minute, k = window size in minutes"""
    window_sum = sum(events[:k])
    max_sum    = window_sum

    for i in range(k, len(events)):
        window_sum += events[i] - events[i - k]  # slide: add right, drop left
        max_sum = max(max_sum, window_sum)

    return max_sum

# O(n) time, O(1) space
# Concept: Don't recompute sum from scratch each time — maintain a running window
```

### HashMap Patterns
```python
# Problem: Find duplicate CVE IDs in a vulnerability list (Two Sum pattern)
def find_duplicate_cves(cve_list: list[str]) -> list[str]:
    seen    = {}    # {cve_id: first_seen_index}
    dupes   = []

    for i, cve in enumerate(cve_list):
        if cve in seen:
            dupes.append(cve)
        else:
            seen[cve] = i

    return dupes

# O(n) time, O(n) space — trade memory for speed
# Classic trade-off question interviewers ask about
```

### Two Pointers
```python
# Problem: Merge two sorted event logs by timestamp
def merge_event_logs(log1: list, log2: list) -> list:
    merged = []
    i = j  = 0

    while i < len(log1) and j < len(log2):
        if log1[i]['ts'] <= log2[j]['ts']:
            merged.append(log1[i]); i += 1
        else:
            merged.append(log2[j]); j += 1

    # Append remainder
    merged.extend(log1[i:])
    merged.extend(log2[j:])
    return merged

# O(n+m) time — same as merge step in merge sort
```

### Stack (Used for: event correlation, balanced tokens)
```python
# Problem: Validate that all JSON brackets in a security log are balanced
def is_balanced(s: str) -> bool:
    stack = []
    pairs = {')': '(', '}': '{', ']': '['}

    for ch in s:
        if ch in '({[':
            stack.append(ch)
        elif ch in ')}]':
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()

    return len(stack) == 0

# O(n) time, O(n) space
# Ask: "Could we improve space?" → Yes, if input is streaming (process and discard)
```

### Binary Search
```python
# Problem: Find the first event that occurred after a given timestamp
def first_event_after(events: list, target_ts: int) -> int:
    """events is sorted by timestamp. Returns index or -1."""
    lo, hi = 0, len(events) - 1
    result = -1

    while lo <= hi:
        mid = (lo + hi) // 2
        if events[mid]['ts'] >= target_ts:
            result = mid
            hi = mid - 1   # Look further left (earlier match)
        else:
            lo = mid + 1

    return result

# O(log n) — classic. Know when to use: sorted input, search for boundary
```

### Recursion + Memoization (DP)
```python
# Problem: Count paths through an incident correlation tree
from functools import lru_cache

@lru_cache(maxsize=None)
def count_paths(node: int, graph: tuple) -> int:
    """
    graph = tuple of tuples (adjacency list) — hashable for lru_cache
    Returns: number of paths from node to leaf
    """
    neighbors = graph[node]
    if not neighbors:
        return 1   # Leaf node
    return sum(count_paths(n, graph) for n in neighbors)

# Key concept: lru_cache = memoization. Same as storing in a dict manually.
# lru_cache requires hashable arguments — why we use tuple not list
```

### Graphs — BFS for Event Correlation
```python
from collections import deque

def find_related_events(start_id: int, event_graph: dict[int, list[int]]) -> set[int]:
    """
    BFS: find all events reachable from start_id (related events cluster).
    event_graph = {event_id: [related_event_ids]}
    """
    visited = {start_id}
    queue   = deque([start_id])

    while queue:
        node = queue.popleft()
        for neighbor in event_graph.get(node, []):
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)

    return visited

# O(V + E) — vertices + edges
# DFS: use a stack (or recursion). BFS: use a deque. Level-by-level = BFS.
```

### Sorting
```python
# Sort vulnerabilities: critical first, then by cvss_score descending
vulns = [
    {'cve': 'CVE-2024-1', 'severity': 'high',     'cvss': 7.5},
    {'cve': 'CVE-2024-2', 'severity': 'critical',  'cvss': 9.8},
    {'cve': 'CVE-2024-3', 'severity': 'critical',  'cvss': 10.0},
]

SEV_ORDER = {'critical': 0, 'high': 1, 'medium': 2, 'low': 3}

vulns.sort(key=lambda v: (SEV_ORDER[v['severity']], -v['cvss']))
# Tuple sort: primary=severity order, secondary=score descending (negate for desc)
# O(n log n) — Python's Timsort
```

### Big O Quick Reference for Interviews

| Operation | Complexity | Example |
|---|---|---|
| Hash lookup/insert | O(1) avg | `dict[key]`, `key in set` |
| Binary search | O(log n) | Sorted list lookup |
| Single loop | O(n) | List traversal |
| Nested loop | O(n²) | Bubble sort, brute-force pairs |
| Merge sort | O(n log n) | Python's `.sort()` internally |
| DFS/BFS on graph | O(V + E) | Event correlation |
| Recursion without memo | O(2ⁿ) | Dangerous — always check for DP |

**Interview tip:** Always state Big O before coding. "I'll use a hashmap for O(1) lookup, making the overall solution O(n) time and O(n) space." Shows you think before you code.

---

## Chapter 9 — Advanced Django Patterns

### Signals (like Laravel Model Observers)
```python
# Like: protected static function booted() { static::created(fn($m) => ...) }
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import SecurityEvent
from audit.models import AuditLog

@receiver(post_save, sender=SecurityEvent)
def log_event_created(sender, instance, created, **kwargs):
    if created:
        AuditLog.objects.create(
            action      = 'created',
            model_name  = 'SecurityEvent',
            object_id   = instance.id,
            user_id     = None,  # system-generated
        )
# Signals = decoupled side effects. Keep business logic out of them.
```

### Custom Model Manager (like Eloquent scopes)
```python
class CriticalEventManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(severity='critical')

class SecurityEvent(models.Model):
    ...
    critical = CriticalEventManager()   # SecurityEvent.critical.all()
    objects  = models.Manager()         # SecurityEvent.objects.all() (default)

# Like: public function scopeCritical($query) { return $query->where('severity','critical'); }
```

### select_related + prefetch_related (avoid N+1)
```python
# N+1 problem:
incidents = Incident.objects.all()
for inc in incidents:
    print(inc.assigned_user.name)   # Each loop fires another SQL query!

# Fix with select_related (JOIN):
incidents = Incident.objects.select_related('assigned_user').all()
# Single SQL: SELECT incidents.*, users.* FROM incidents JOIN users ...

# Fix with prefetch_related (for reverse FK or M2M):
incidents = Incident.objects.prefetch_related('notes').all()
# Two SQL: 1 for incidents, 1 for all notes WHERE incident_id IN (...)
```

### Custom Exception Handling
```python
# config/exceptions.py
from rest_framework.views import exception_handler
from rest_framework.response import Response

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        return Response({
            'status':  False,
            'message': response.data.get('detail', 'Error'),
            'errors':  response.data if isinstance(response.data, dict) else None,
        }, status=response.status_code)

    return response

# settings.py
REST_FRAMEWORK = {
    'EXCEPTION_HANDLER': 'config.exceptions.custom_exception_handler',
}
```

### Environment-specific settings
```python
# config/settings/base.py      ← shared settings
# config/settings/development.py ← DEBUG=True, SQLite, no HTTPS
# config/settings/production.py  ← DEBUG=False, real DB, HTTPS, HSTS

# settings/development.py:
from .base import *
DEBUG = True
DATABASES = { 'default': { ... sqlite ... } }

# Run with:
python manage.py runserver --settings=config.settings.development
# Or: DJANGO_SETTINGS_MODULE=config.settings.development python manage.py runserver
```

---

## Chapter 10 — Building the AI Analysis Model Step by Step

This is the full implementation roadmap for SentinelForge's AI service.

### Phase 1 — Foundation (do first)
```
1. [ ] django-admin startproject config .
2. [ ] python manage.py startapp analysis
3. [ ] Install: djangorestframework mongoengine python-decouple
4. [ ] Configure MongoDB connection in settings.py
5. [ ] Create AiAnalysis MongoDB document
6. [ ] Basic CRUD endpoints with DRF
7. [ ] Token auth (shared secret from Laravel)
8. [ ] python manage.py test  — all passing
```

### Phase 2 — Ollama Integration
```
9.  [ ] pip install requests
10. [ ] Write OllamaClient class with generate() method
11. [ ] Write analyze_threat() with structured prompt
12. [ ] Write _parse_json_response() with fallback logic
13. [ ] Test OllamaClient in Django shell: python manage.py shell
14. [ ] Test with llama3.2: ollama pull llama3.2
```

### Phase 3 — Async (Celery)
```
15. [ ] pip install celery redis
16. [ ] Install Redis locally (or Docker: docker run -d -p 6379:6379 redis)
17. [ ] config/celery.py setup
18. [ ] analysis/tasks.py with @shared_task
19. [ ] Update POST endpoint to call task.delay() instead of inline
20. [ ] Run worker: celery -A config worker -l info
21. [ ] Test full flow: POST → 202 → worker runs → GET shows completed
```

### Phase 4 — Laravel Integration
```
22. [ ] Add API key auth to Django (simple token check middleware)
23. [ ] Add AiAnalysisService to Laravel
24. [ ] Laravel endpoint: POST /api/ai-analyses → calls Django
25. [ ] Laravel polling: GET /api/ai-analyses/{id} → calls Django
26. [ ] Error handling: Ollama down, timeout, malformed response
```

### Phase 5 — Harden
```
27. [ ] Rate limit the analysis endpoint (DRF throttle)
28. [ ] Input size limits (don't pass 10MB logs to the LLM)
29. [ ] Result schema validation (required keys check)
30. [ ] Log all analysis requests + outcomes
31. [ ] Retry policy (Celery max_retries=2, countdown=30)
32. [ ] Stale job cleanup (periodic Celery task to mark timed-out jobs as failed)
```

---

## Chapter 11 — Interview Q&A Set (Django + Python)

**Q: What is the difference between `@staticmethod` and `@classmethod` in Python?**  
A: `@staticmethod` takes no implicit first argument — it's a plain function namespaced inside a class. `@classmethod` takes `cls` as the first argument — it receives the class itself, useful for factory methods: `User.from_email(email)`.

**Q: What is `__slots__` and why would you use it?**  
A: `__slots__` replaces the per-instance `__dict__` with a fixed set of attributes. Reduces memory usage (~30-50%) for classes with millions of instances (like event log objects). Trade-off: can't add new attributes dynamically.

**Q: Explain Python's GIL.**  
A: Global Interpreter Lock — only one thread executes Python bytecode at a time. Consequence: CPU-bound multithreading in Python is limited (use multiprocessing or async). I/O-bound work (HTTP calls, DB queries) is fine with threads because GIL releases during I/O wait. This is why Celery workers use multiple processes, not threads.

**Q: What is the N+1 problem in Django ORM?**  
A: Accessing a related object inside a loop fires a new query per iteration. Fix: `select_related()` for ForeignKey (JOIN), `prefetch_related()` for reverse FK or ManyToMany (batch query). The Django Debug Toolbar shows N+1 clearly in development.

**Q: What does `raise_exception=True` do in `serializer.is_valid()`?**  
A: Automatically returns a 400/422 response with validation errors if `is_valid()` fails — no need to manually `return Response(serializer.errors, status=422)`.

**Q: When would you use Celery vs async views in Django?**  
A: Celery for work that outlives the HTTP request lifecycle (AI processing, email, report generation). Async views (ASGI) for concurrent I/O within a single request (call 3 APIs simultaneously). Celery tasks survive server restarts and can retry; async views cannot.

**Q: How does Django prevent SQL injection?**  
A: The ORM parameterizes all queries by default — values are never interpolated into SQL strings directly. `Model.objects.filter(name=user_input)` → `WHERE name = %s` with `[user_input]` passed separately. Never use `Model.objects.raw(f"SELECT * WHERE name='{user_input}'")`.

**Q: What is the difference between `null=True` and `blank=True`?**  
A: `null=True` — allow NULL in the database column. `blank=True` — allow empty string in Django Forms and serializer validation. For string fields, prefer `blank=True` only (empty string instead of NULL). For non-string fields (DateTimeField, IntegerField), use `null=True, blank=True` together.

**Q: What is `select_related` vs `prefetch_related`?**  
A: `select_related` — SQL JOIN, fetches related object in same query. Use for ForeignKey and OneToOne. `prefetch_related` — separate SQL query, Python-side join. Use for ManyToMany and reverse FK. `select_related` is faster for single objects; `prefetch_related` is better when the related set is large.

**Q: Explain Django's request-response cycle.**  
A: HTTP request → WSGI/ASGI server → Django middleware stack (top to bottom) → URL routing → View → Serializer/Template → Response → Middleware stack (bottom to top) → HTTP response. Same as Laravel: Middleware → Router → Controller → Response → Middleware.

---

## Self-Check Questions

1. What does `run_threat_analysis.delay(str(analysis.id))` do vs calling `run_threat_analysis()` directly?
2. Why do we return 202 (Accepted) instead of 201 (Created) for async analysis requests?
3. Why must `_parse_json_response` strip markdown code blocks before `json.loads()`?
4. What happens if Ollama is not running and `run_threat_analysis` task fires?
5. What is the GIL and why does it matter for Celery?
6. Write the Big O for: HashMap lookup, binary search, BFS on a graph.
7. What is the N+1 problem and how do you detect it in development?
8. Why should you never use `eval()` on LLM output?

---

## Final Architecture Summary

```
SentinelForge Services:

backend/      Laravel 13 + MySQL
              → Auth, RBAC, Incidents, Investigations
              → Calls ai_service/ via Http::post()
              → Calls automation/ via exec() or queue

ai_service/   Django + DRF + MongoDB + Celery + Redis
              → Receives analysis requests from Laravel
              → Queues async Ollama calls
              → Stores results in MongoDB
              → Returns structured, validated AI output

frontend/     React + Vite
              → Authenticates with Laravel (session/JWT)
              → Reads from Laravel API only
              → Polls analysis status via Laravel proxy

automation/   PowerShell scripts
              → Called by Laravel queue jobs
              → Predefined operations only (no ad-hoc)
              → Returns structured JSON results
```

**You are now equipped to build the entire Django AI service layer for SentinelForge.**
