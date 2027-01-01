# MongoDB Advanced Queries & Production Patterns
> Aggregation pipeline, TTL indexes, stats queries, production hardening.  
> All examples directly from SentinelForge AI service. Read 04_mongodb_foundations.md first.

---

## Chapter 1 — The Aggregation Pipeline

This is MongoDB's most powerful feature. No SQL equivalent is as flexible.

**What it is:** A pipeline of stages. Each stage transforms the documents.  
Data flows: collection → stage 1 → stage 2 → stage 3 → result

```
Collection → [$match] → [$group] → [$sort] → [$limit] → Result
                ↓           ↓          ↓         ↓
              filter      compute    order     cap output
```

**MySQL analogy:**
```sql
-- MySQL:
SELECT status, COUNT(*) as count
FROM ai_analyses
WHERE requested_by = 3
GROUP BY status
ORDER BY count DESC;

-- MongoDB aggregation equivalent:
db.ai_analyses.aggregate([
  { "$match":  { "requested_by": 3 } },      -- WHERE
  { "$group":  { "_id": "$status",           -- GROUP BY status
                 "count": { "$sum": 1 } } },  -- COUNT(*)
  { "$sort":   { "count": -1 } },            -- ORDER BY count DESC
])
```

### Stage Reference

| Stage | MySQL equivalent | Purpose |
|---|---|---|
| `$match` | `WHERE` | Filter documents |
| `$group` | `GROUP BY` + aggregates | Compute totals, averages |
| `$sort` | `ORDER BY` | Sort results |
| `$limit` | `LIMIT` | Cap output count |
| `$skip` | `OFFSET` | Skip N documents |
| `$project` | `SELECT col1, col2` | Reshape output |
| `$unwind` | (no equivalent) | Expand array into individual docs |
| `$lookup` | `JOIN` | Combine from another collection |
| `$addFields` | computed column | Add computed fields |
| `$count` | `COUNT(*)` | Count documents |

---

## Chapter 2 — Aggregation for SentinelForge AI Stats

### Stats for the AI Analysis Dashboard

```python
# analysis/queries.py
from analysis.documents import AiAnalysis
from datetime import datetime, timedelta

def get_analysis_stats(user_id: int) -> dict:
    """
    Returns stats for the AI Analysis page header.
    Like: GET /api/dashboard/stats in Laravel but for MongoDB.
    """
    pipeline = [
        # Stage 1: Filter to this user's analyses
        { '$match': { 'requested_by': user_id } },

        # Stage 2: Group everything into one document with counts
        { '$group': {
            '_id':       None,       # _id=None = group ALL into one bucket
            'total':     { '$sum': 1 },
            'completed': { '$sum': { '$cond': [{ '$eq': ['$status', 'completed'] }, 1, 0] } },
            'failed':    { '$sum': { '$cond': [{ '$eq': ['$status', 'failed'] }, 1, 0] } },
            'pending':   { '$sum': { '$cond': [{ '$eq': ['$status', 'pending'] }, 1, 0] } },
            'avg_ms':    { '$avg': '$processing_ms' },
            'total_tokens': { '$sum': '$tokens_used' },
        }},

        # Stage 3: Rename _id away (we don't need the grouping key)
        { '$project': {
            '_id':          0,         # 0 = exclude field from output
            'total':        1,         # 1 = include
            'completed':    1,
            'failed':       1,
            'pending':      1,
            'avg_ms':       { '$round': ['$avg_ms', 0] },   # round to int
            'total_tokens': 1,
        }},
    ]

    results = list(AiAnalysis.objects.aggregate(pipeline))

    # If no analyses yet, return zeroed stats
    if not results:
        return { 'total': 0, 'completed': 0, 'failed': 0, 'pending': 0,
                 'avg_ms': 0, 'total_tokens': 0 }

    return results[0]
```

**Usage in view:**
```python
stats = get_analysis_stats(request.user.id)
# → { 'total': 42, 'completed': 38, 'failed': 2, 'pending': 2, 'avg_ms': 8420, 'total_tokens': 15300 }
```

---

### Analysis Type Breakdown (Bar Chart Data)

```python
def get_type_breakdown(user_id: int) -> list:
    """
    Returns count per analysis type for a bar chart.
    Like: SELECT analysis_type, COUNT(*) FROM ai_analyses GROUP BY analysis_type
    """
    pipeline = [
        { '$match': { 'requested_by': user_id, 'status': 'completed' } },
        { '$group': {
            '_id':   '$analysis_type',    # Group by this field
            'count': { '$sum': 1 },
            'avg_processing_ms': { '$avg': '$processing_ms' },
        }},
        { '$sort': { 'count': -1 } },     # Most used first
        { '$project': {
            '_id':   0,
            'type':  '$_id',              # Rename _id → type
            'count': 1,
            'avg_ms': { '$round': ['$avg_processing_ms', 0] },
        }},
    ]

    return list(AiAnalysis.objects.aggregate(pipeline))

# → [
#     { 'type': 'threat_assessment', 'count': 20, 'avg_ms': 7200 },
#     { 'type': 'log_analysis',      'count': 12, 'avg_ms': 9100 },
#     { 'type': 'incident_summary',  'count': 6,  'avg_ms': 5300 },
# ]
```

---

### Daily Analysis Volume (Time Series)

```python
def get_daily_volume(user_id: int, days: int = 7) -> list:
    """
    Returns analysis count per day for the last N days.
    Like: SELECT DATE(created_at), COUNT(*) GROUP BY DATE(created_at)
    """
    cutoff = datetime.utcnow() - timedelta(days=days)

    pipeline = [
        { '$match': {
            'requested_by': user_id,
            'created_at':   { '$gte': cutoff }
        }},
        { '$group': {
            '_id': {
                'year':  { '$year':  '$created_at' },
                'month': { '$month': '$created_at' },
                'day':   { '$dayOfMonth': '$created_at' },
            },
            'count':    { '$sum': 1 },
            'failed':   { '$sum': { '$cond': [{ '$eq': ['$status', 'failed'] }, 1, 0] } },
        }},
        { '$sort': { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
        { '$project': {
            '_id':   0,
            'date':  { '$dateToString': {
                'format': '%Y-%m-%d',
                'date': { '$dateFromParts': {
                    'year': '$_id.year', 'month': '$_id.month', 'day': '$_id.day'
                }}
            }},
            'count':  1,
            'failed': 1,
        }},
    ]

    return list(AiAnalysis.objects.aggregate(pipeline))

# → [
#     { 'date': '2024-01-10', 'count': 5, 'failed': 0 },
#     { 'date': '2024-01-11', 'count': 8, 'failed': 1 },
#     { 'date': '2024-01-12', 'count': 3, 'failed': 0 },
# ]
```

---

## Chapter 3 — $unwind: Expanding Arrays

`$unwind` has no SQL equivalent. It takes an array field and creates one document per array item.

**Example:** An analysis has multiple MITRE techniques in the result:

```python
# Document:
{
    "_id": ObjectId("..."),
    "analysis_type": "threat_assessment",
    "result": {
        "mitre_techniques": ["T1110", "T1078", "T1021"],
        "threat_level": "critical"
    }
}

# Goal: count how often each MITRE technique appears across all analyses
pipeline = [
    { '$match': { 'status': 'completed' } },

    # Unwind the array — creates 3 docs from 1
    { '$unwind': '$result.mitre_techniques' },
    # → { "result.mitre_techniques": "T1110", ... }
    # → { "result.mitre_techniques": "T1078", ... }
    # → { "result.mitre_techniques": "T1021", ... }

    { '$group': {
        '_id':   '$result.mitre_techniques',
        'count': { '$sum': 1 }
    }},

    { '$sort': { 'count': -1 } },
    { '$limit': 10 }
]

top_techniques = list(AiAnalysis.objects.aggregate(pipeline))
# → [{ '_id': 'T1110', 'count': 23 }, { '_id': 'T1078', 'count': 17 }, ...]
```

---

## Chapter 4 — TTL Indexes (Auto-Delete Old Data)

TTL = Time To Live. MongoDB automatically deletes documents after a set time.

**Use case:** Delete failed/old analyses after 30 days to keep storage bounded.

```python
# In document Meta:
meta = {
    'indexes': [
        # Regular indexes
        'status',
        ('requested_by', '-created_at'),

        # TTL index — auto-delete 90 days after created_at
        {
            'fields':              ['created_at'],
            'expireAfterSeconds':  7776000,   # 90 days = 90 * 24 * 3600
        },
    ]
}
```

**How it works:** MongoDB runs a background job every 60 seconds, checks every document with a TTL index, deletes those where `created_at + expireAfterSeconds < now`.

**Selective TTL — only delete failed analyses:**
```python
# Option: Use a separate expiry field, set it only for failed analyses
class AiAnalysis(me.Document):
    expires_at = me.DateTimeField()   # None = never expires

    meta = {
        'indexes': [
            {
                'fields': ['expires_at'],
                'expireAfterSeconds': 0,   # Delete when expires_at < now (not + offset)
            }
        ]
    }

# When marking failed:
def mark_failed(self, error: str):
    self.status     = 'failed'
    self.error_message = error
    self.expires_at = datetime.utcnow() + timedelta(days=7)  # Keep for 7 days, then auto-delete
    self.save()
```

**Security note:** TTL auto-cleanup prevents sensitive analysis data from accumulating indefinitely. Never store raw LLM output longer than needed.

---

## Chapter 5 — Pagination in MongoDB

```python
# analysis/views.py — paginated list
from rest_framework.views import APIView
from rest_framework.response import Response
from analysis.documents import AiAnalysis

class AnalysisListView(APIView):

    def get(self, request):
        page     = int(request.query_params.get('page', 1))
        per_page = min(int(request.query_params.get('per_page', 15)), 100)
        skip     = (page - 1) * per_page

        # Base queryset — user's analyses only (auth scoping)
        qs = AiAnalysis.objects(requested_by=request.user.id)

        # Optional status filter
        status = request.query_params.get('status')
        if status:
            qs = qs.filter(status=status)

        total = qs.count()   # Total count before pagination

        analyses = qs.order_by('-created_at').skip(skip).limit(per_page)

        return Response({
            'data': [a.to_api_dict() for a in analyses],
            'meta': {
                'total':        total,
                'per_page':     per_page,
                'current_page': page,
                'last_page':    -(-total // per_page),  # Ceiling division
            }
        })
```

**Why same `meta` structure as Laravel paginate()?**  
React frontend already reads `meta.total`, `meta.per_page`, `meta.current_page`, `meta.last_page`. Matching Laravel's shape means zero frontend changes when you plug in the Django backend.

---

## Chapter 6 — Query Optimization Checklist

### Always do these before shipping:

```python
# 1. Run explain() on your most common queries
result = AiAnalysis.objects(requested_by=3).order_by('-created_at').explain()
# Look for: "winningPlan.stage" = "IXSCAN" ← indexed
# Red flag: "winningPlan.stage" = "COLLSCAN" ← no index — will be slow at scale

# 2. Use only() to fetch only needed fields (like SELECT specific columns)
# BAD: fetches the entire document including raw_response (can be very large)
analyses = AiAnalysis.objects(requested_by=3)

# GOOD: for a list view, you don't need raw_response or input_data
analyses = AiAnalysis.objects(requested_by=3).only(
    'id', 'analysis_type', 'status', 'created_at', 'processing_ms'
)

# 3. Count separately from fetch (avoid loading docs just to count)
# BAD:
count = len(list(AiAnalysis.objects(requested_by=3)))   # loads ALL docs into memory

# GOOD:
count = AiAnalysis.objects(requested_by=3).count()       # single DB count query

# 4. Avoid unbounded queries
# BAD: returns all 100,000 analyses
all_mine = list(AiAnalysis.objects(requested_by=3))

# GOOD: always paginate
page = AiAnalysis.objects(requested_by=3).skip(0).limit(15)
```

---

## Chapter 7 — Transactions (When You Need Atomicity)

MongoDB supports multi-document transactions since v4.0, but they're rarely used because good schema design avoids the need.

**When you need a transaction:**
```python
# Scenario: Create analysis record + update user quota atomically
# If the quota update fails, the analysis should not exist

from mongoengine.context_managers import switch_db
# Note: transactions require a replica set (even single-node replica set for dev)
```

**For SentinelForge, you don't need transactions** because:
- Each analysis is one document — creating/updating it is naturally atomic
- `mark_completed()` and `mark_failed()` modify only one document — atomic at document level
- Cross-collection transactions would only matter if we had a separate `user_quotas` collection

**Single-document atomicity (what we use):**
```python
# This is atomic — MongoDB guarantees the full document write succeeds or fails
analysis.mark_completed(result, raw, ms)
# Either ALL fields update (status, result, processing_ms, completed_at) or NONE do
```

---

## Chapter 8 — Connecting from Django View: Full Pattern

```python
# analysis/views.py — complete, production-ready view
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from bson import ObjectId
from bson.errors import InvalidId
from .documents import AiAnalysis
from .serializers import AnalysisRequestSerializer
from .tasks import run_threat_analysis

class AnalysisView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Validate input
        serializer = AnalysisRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Create pending record in MongoDB
        analysis = AiAnalysis(
            analysis_type = data['analysis_type'],
            model_name    = data.get('model_name', 'llama3.2'),
            input_data    = data['input_data'],
            requested_by  = request.user.id,   # Always use auth'd user, never from request body
        )
        analysis.save()

        # Queue async Celery task — returns immediately
        run_threat_analysis.delay(str(analysis.id))

        return Response({
            'id':      str(analysis.id),
            'status':  'pending',
            'message': 'Analysis queued'
        }, status=202)

    def get(self, request):
        # List — only user's own analyses (auth scoping)
        analyses = (
            AiAnalysis.objects(requested_by=request.user.id)
            .only('id', 'analysis_type', 'status', 'created_at', 'processing_ms')
            .order_by('-created_at')
            .limit(20)
        )
        return Response({
            'data': [a.to_api_dict() for a in analyses]
        })


class AnalysisDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, analysis_id):
        # Validate ObjectId format first
        try:
            obj_id = ObjectId(analysis_id)
        except InvalidId:
            return Response({'error': 'Invalid analysis ID'}, status=400)

        # Fetch — always scope to requesting user (prevents IDOR)
        try:
            analysis = AiAnalysis.objects.get(
                id=obj_id,
                requested_by=request.user.id   # ← Critical: user can only see their own
            )
        except AiAnalysis.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

        return Response({'data': analysis.to_api_dict()})
```

**Security pattern — `requested_by=request.user.id` on EVERY query:**

```python
# WRONG — IDOR vulnerability (Insecure Direct Object Reference)
analysis = AiAnalysis.objects.get(id=obj_id)
# Attacker submits any ObjectId → sees any user's analysis

# CORRECT — scope every query to the requesting user
analysis = AiAnalysis.objects.get(id=obj_id, requested_by=request.user.id)
# Returns 404 even if the analysis exists — attacker learns nothing
```

**IDOR** = Insecure Direct Object Reference. One of OWASP Top 10. Without user scoping, any authenticated user can read any other user's AI analyses by guessing ObjectIds (even though ObjectIds are hard to guess, it's still a vulnerability).

---

## Chapter 9 — MongoDB Compass (Visual Inspection)

MongoDB Compass is your equivalent of TablePlus/phpMyAdmin for MongoDB. Use it during development.

**What to do with it:**
```
1. Connect to localhost:27017
2. Navigate to: sentinelforge_ai → ai_analyses
3. After submitting an AI analysis from the React UI:
   - Confirm the document was created with status=pending
   - After Celery worker runs: refresh, see status=completed + result filled
   - Check that raw_response is stored (debugging field)
   - Verify indexes: Indexes tab → see your defined indexes

4. Run aggregation pipeline visually:
   - Aggregations tab → build your pipeline stage by stage
   - See intermediate results at each stage (not possible in SQL)

5. Explain query:
   - Documents tab → filter by { "requested_by": 3 }
   - Click "Explain" → see IXSCAN vs COLLSCAN
```

---

## Chapter 10 — Production Hardening Checklist

Before this goes live (Phase 4-5 of your 5-phase plan):

```
Auth & Access:
  [ ] MongoDB auth enabled (authorization: enabled in mongod.conf)
  [ ] App user has readWrite on sentinelforge_ai ONLY (not admin)
  [ ] Admin user password stored in secrets manager, not .env
  [ ] MongoDB not exposed on 0.0.0.0:27017 — bind to 127.0.0.1 only

Connection:
  [ ] Connection string in .env — never hardcoded
  [ ] mongoengine.connect() credentials loaded via python-decouple
  [ ] Connection pooling configured (mongoengine default is fine for MVP)

Data hygiene:
  [ ] TTL index set — old analyses auto-delete (90 days or per policy)
  [ ] raw_response excluded from API responses (internal only)
  [ ] input_data size limit enforced in serializer (don't store 10MB logs)
  [ ] No PII logged in application logs

Indexes:
  [ ] Every filtered field has an index
  [ ] Explain() run on top 3 most common queries — all show IXSCAN
  [ ] Compound index matches query pattern (filter field first, sort field second)

Backups:
  [ ] mongodump scheduled daily
  [ ] Backup stored off-server
  [ ] Restore tested (most people backup but never test restore)
```

---

## Chapter 11 — MongoDB Shell Quick Reference

```bash
# Start MongoDB shell
mongosh

# Show databases
show dbs

# Use sentinelforge_ai database
use sentinelforge_ai

# Show collections
show collections

# Count documents
db.ai_analyses.countDocuments()
db.ai_analyses.countDocuments({ status: "pending" })

# Find all (limit 5)
db.ai_analyses.find().limit(5).pretty()

# Find with filter
db.ai_analyses.find({ requested_by: 3, status: "completed" })

# Find by ObjectId
db.ai_analyses.findOne({ _id: ObjectId("507f1f77bcf86cd799439011") })

# Insert test document
db.ai_analyses.insertOne({
  analysis_type: "threat_assessment",
  status: "pending",
  requested_by: 1,
  input_data: { test: true },
  created_at: new Date()
})

# Update
db.ai_analyses.updateOne(
  { _id: ObjectId("...") },
  { $set: { status: "completed" } }
)

# Delete
db.ai_analyses.deleteOne({ _id: ObjectId("...") })

# Delete all test documents
db.ai_analyses.deleteMany({ "input_data.test": true })

# Check indexes on collection
db.ai_analyses.getIndexes()

# Run aggregation from shell
db.ai_analyses.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$analysis_type", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])

# Explain a query
db.ai_analyses.find({ requested_by: 3 }).explain("executionStats")
```

---

## Chapter 12 — Interview Q&A (MongoDB + NoSQL)

**Q: What is the difference between SQL and NoSQL? When would you pick each?**  
SQL = relational, schema-enforced, ACID transactions, great for structured data with relationships. NoSQL (MongoDB) = document-based, flexible schema, horizontal scaling, great for variable-shape data, high-volume writes, event logs, AI outputs. SentinelForge uses both: MySQL for structured relational data (users, incidents), MongoDB for AI analyses (variable input shapes, high write volume from agents).

**Q: What is the aggregation pipeline?**  
A sequence of transformation stages applied to a collection. Each stage takes the output of the previous one as input. `$match` filters, `$group` computes aggregates, `$project` reshapes output, `$sort` orders, `$limit` caps. More powerful than SQL GROUP BY because stages can be composed arbitrarily and intermediate shapes can change completely between stages.

**Q: What is a TTL index?**  
An index with an `expireAfterSeconds` value. MongoDB's background job automatically deletes documents where `indexed_field + expireAfterSeconds < now`. Useful for session data, log entries, temporary results — anything that should auto-expire without application-level cleanup code.

**Q: What is the N+1 problem in MongoDB?**  
Making one query to get a list, then N queries for each item's related data. Example: get 20 analyses, then `analysis.user.name` for each = 21 queries. Prevention: embed the user name inside the analysis document (denormalization), or use `$lookup` aggregation stage to join in one pipeline.

**Q: What is denormalization? Why is it common in MongoDB?**  
Storing redundant data to avoid joins. In MySQL: `analyses.user_id` → JOIN to `users.name`. In MongoDB: store `user_name` directly in the analysis document. Trade-off: faster reads (no join), but if user name changes, you must update all analysis documents. Acceptable when reads vastly outnumber writes (AI analyses are written once, read many times).

**Q: What is IDOR and how does MongoDB schema help or hurt?**  
Insecure Direct Object Reference — accessing another user's data by guessing/manipulating their ID. MongoDB ObjectIds are harder to guess than sequential integers (INC-00001, INC-00002) but guessability is NOT a security guarantee. Correct fix: always filter by `requested_by=request.user.id` on every query. The schema doesn't protect you — the query scope does.

**Q: What does `$cond` do in aggregation?**  
Inline conditional in aggregation: `{ $cond: [condition, if_true, if_false] }`. Like a ternary operator in the pipeline. Used to conditionally count: `{ $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }` = count only completed documents.

**Q: What is a Collection Scan vs an Index Scan?**  
Collection scan = MongoDB reads every document to find matches — O(n), slow at scale. Index scan = MongoDB navigates an index structure to find matches directly — O(log n). `explain()` output shows which one runs. If you see COLLSCAN on a frequently-queried field, add an index.

**Q: What's the difference between `updateOne` and `save()` in MongoEngine?**  
`save()` loads the full document into Python, modifies it, writes the whole document back — two DB operations, potential race condition between read and write. `update_one(set__field=value)` sends a single atomic `$set` operation to MongoDB — no load, no race condition, more efficient. Use `update_one` for status changes in concurrent environments (Celery workers).

**Q: What is a replica set? Do we need it for SentinelForge dev?**  
A replica set is 3+ MongoDB instances where one is primary (writes) and others are secondaries (read replicas for scale + automatic failover). For SentinelForge dev: single instance is fine. For production: replica set is required for high availability. MongoDB transactions also require a replica set (even a single-node replica set works for dev if you need transactions).

---

## Self-Check Questions

Answer without looking:

1. Write an aggregation pipeline that counts how many analyses are in each status for a given user.
2. What is the difference between `$match` and a regular filter query?
3. What does `$unwind` do? Give a one-sentence example.
4. How do you prevent IDOR in MongoDB queries? Write the MongoEngine line.
5. What is a TTL index? When would you use `expireAfterSeconds: 0` vs a positive number?
6. What does `explain("executionStats")` tell you? What two stages do you look for?
7. Why use `.only('id', 'status', 'created_at')` in a list view?
8. What is denormalization? Give the SentinelForge trade-off for it.
9. What is `$cond` in aggregation? Write it out for counting failed analyses.
10. What is the security issue with `AiAnalysis.objects.get(id=obj_id)` without user scoping?

---

## Final Implementation Flow (for 3-Day Plan)

```
Day 1 — CRUD:
  04_mongodb_foundations.md → Chapter 4 (Document) + Chapter 5 (CRUD)
  Build: AiAnalysis document, POST creates it, GET by ID returns it
  Test: Compass confirms document created, shell confirms fields correct

Day 2 — Async + Queries:
  03_ai_dsa_advanced.md → Chapter 5 (Celery) + Chapter 6 (views)
  04_mongodb_foundations.md → Chapter 8 (ObjectId), Chapter 7 (Security)
  Build: Celery task updates status, mark_completed(), mark_failed()
  Test: POST → 202 → watch Compass → document flips to completed

Day 3 — Stats + Harden:
  05_mongodb_advanced_queries.md → Chapter 2 (stats), Chapter 8 (full view)
  Build: stats endpoint, pagination, TTL index, IDOR scoping on all queries
  Test: explain() shows IXSCAN on all filtered queries
```
