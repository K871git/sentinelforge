# MongoDB Foundations — MySQL Developer's Map
> You already think in tables, rows, columns, and JOINs. MongoDB uses different words for the same storage problem — but solves it differently on purpose.  
> Every concept here is mapped to MySQL/Laravel so you're never lost.

---

## Chapter 1 — Why MongoDB Exists (and Why We Use It for AI Analyses)

MySQL is built for **structured, relational data** where every row looks the same.  
MongoDB is built for **flexible, document-shaped data** where every record can look different.

| Concern | MySQL | MongoDB |
|---|---|---|
| Data shape | Every row: same columns | Every document: its own shape |
| Schema | Defined upfront (migration) | Optional — add fields anytime |
| Relations | JOINs across tables | Embedded or reference by ID |
| Query language | SQL | MongoDB Query Language (MQL) + Aggregation Pipeline |
| Transactions | Full ACID | Supported (v4+), but not default pattern |
| Scaling | Vertical (bigger server) | Horizontal (more servers, sharding) |
| Best for | Users, orders, auth, billing | Logs, events, AI results, analytics |

**Why MongoDB for SentinelForge AI analyses — not MySQL?**

```
MySQL AiAnalysis table:
  id | user_id | analysis_type | input | result | status

Problem: "input" and "result" are JSON columns (string in MySQL).
  - A threat_analysis input has: { event_data, ip_address, event_type }
  - A log_summary input has:    { log_entries: [...100 items...], time_range }
  - A vulnerability_scan input: { cve_list, affected_systems }
  All completely different shapes. MySQL stores them as opaque JSON strings.
  You can't query inside them efficiently.

MongoDB AiAnalysis document:
  {
    "_id": ObjectId("..."),
    "analysis_type": "threat_analysis",
    "input_data": {              ← this is a real nested object, queryable
      "event_type": "failed_login",
      "source_ip": "192.168.1.100",
      "occurrences": 47
    },
    "result": {
      "threat_level": "critical",
      "confidence": 0.92,
      "mitre_technique": "T1110"
    },
    "status": "completed"
  }
```

**Rule of thumb:** Use MySQL for things with relationships and fixed structure (users, incidents, checklists). Use MongoDB for things with variable shape and high volume (AI analysis requests, raw event logs, audit trails).

---

## Chapter 2 — Core Concepts (Table by Table)

### MySQL → MongoDB Vocabulary

| MySQL | MongoDB | Notes |
|---|---|---|
| Database | Database | Same concept |
| Table | Collection | A bucket of documents |
| Row | Document | A JSON-like object |
| Column | Field | Key in the document |
| Primary Key (`id`) | `_id` (ObjectId) | Auto-generated, globally unique |
| `INT AUTO_INCREMENT` | `ObjectId` | 12-byte BSON, not an integer |
| `CREATE TABLE` | Implicit (insert first document) | Collections created on first insert |
| `INSERT INTO` | `insertOne()` / `insertMany()` | |
| `SELECT * FROM` | `find({})` | |
| `WHERE` | Filter object `{ field: value }` | |
| `UPDATE SET` | `updateOne()` with `$set` | |
| `DELETE FROM` | `deleteOne()` / `deleteMany()` | |
| `JOIN` | `$lookup` in aggregation | Avoided by design — embed instead |
| `INDEX` | `createIndex()` | Same purpose, different syntax |
| `EXPLAIN` | `.explain("executionStats")` | Query plan analysis |

### What is a Document?

A document is a JSON-like object (internally stored as BSON — Binary JSON):

```json
{
  "_id":           "507f1f77bcf86cd799439011",
  "analysis_type": "threat_analysis",
  "status":        "completed",
  "input_data": {
    "event_type": "failed_login",
    "source_ip":  "192.168.1.100",
    "count":      47
  },
  "result": {
    "threat_level":      "critical",
    "confidence":        0.92,
    "recommended_action": "Block IP immediately"
  },
  "requested_by": 3,
  "created_at":   "2024-01-15T10:30:00Z"
}
```

**Key insight:** `input_data` and `result` are **real nested objects**, not strings. You can query `input_data.source_ip` directly. In MySQL, `JSON_EXTRACT(input, '$.source_ip')` is slow and ugly.

### What is ObjectId?

```python
from bson import ObjectId

# ObjectId is a 12-byte value:
# [4 bytes timestamp][5 bytes random][3 bytes counter]
# → globally unique, chronologically sortable, no central counter needed

id = ObjectId("507f1f77bcf86cd799439011")
print(id.generation_time)   # → datetime(2012, 10, 17, 20, 56, 23)
# The timestamp IS embedded in the ID — you can sort by _id to sort by creation time
```

**Why not integers?**  
MySQL uses `AUTO_INCREMENT` which requires a central counter — doesn't work across multiple servers (sharding). ObjectId is generated client-side, no DB coordination needed. 1M clients can insert simultaneously, zero ID collision.

**Security implication:** ObjectIds are NOT sequential integers. User can't guess `INC-00001` → `INC-00002` to enumerate resources. `507f1f77bcf86cd799439011` is not predictable.

---

## Chapter 3 — Install and Connect MongoDB

### Install MongoDB (Windows)

```
1. Download MongoDB Community Server from mongodb.com
2. Install → check "Install MongoDB as a Service"
3. MongoDB runs on port 27017 by default
4. MongoDB Compass (GUI) — install alongside for visual inspection
```

### Install Python Packages

```bash
pip install mongoengine pymongo python-decouple
# mongoengine = ODM (Object-Document Mapper — like Eloquent but for MongoDB)
# pymongo     = low-level MongoDB driver (mongoengine uses this under the hood)
```

### Connect in Django (settings.py)

```python
# settings.py
import mongoengine
from decouple import config

# Connect to MongoDB — this runs at startup
mongoengine.connect(
    db       = config('MONGO_DB',   default='sentinelforge_ai'),
    host     = config('MONGO_HOST', default='127.0.0.1'),
    port     = int(config('MONGO_PORT', default=27017)),
    username = config('MONGO_USER', default=None),
    password = config('MONGO_PASS', default=None),
)
```

```bash
# .env
MONGO_DB=sentinelforge_ai
MONGO_HOST=127.0.0.1
MONGO_PORT=27017
MONGO_USER=
MONGO_PASS=
```

**Verify connection in Django shell:**
```bash
python manage.py shell

>>> import mongoengine
>>> from mongoengine.connection import get_db
>>> db = get_db()
>>> print(db.name)
sentinelforge_ai
>>> print(db.list_collection_names())
[]   # Empty — no collections yet, that's fine
```

---

## Chapter 4 — MongoEngine Documents (Defining Schema)

MongoEngine is Django's ORM equivalent for MongoDB. You define a **Document** class — MongoEngine maps it to a collection.

### Basic Document

```python
# analysis/documents.py
import mongoengine as me
from datetime import datetime

class AiAnalysis(me.Document):
    # ── Fields ──────────────────────────────────────────────
    analysis_type = me.StringField(
        required=True,
        choices=['threat_assessment', 'event_correlation',
                 'vulnerability_analysis', 'incident_summary', 'log_analysis']
    )
    model_name    = me.StringField(default='llama3.2')
    input_data    = me.DictField(required=True)   # Flexible nested object
    prompt_used   = me.StringField()
    result        = me.DictField()                # AI output — also flexible
    raw_response  = me.StringField()             # Raw LLM text (for debugging)
    status        = me.StringField(
        choices=['pending', 'processing', 'completed', 'failed'],
        default='pending'
    )
    error_message = me.StringField()
    requested_by  = me.IntField(required=True)   # Laravel user.id (integer FK by value)
    tokens_used   = me.IntField()
    processing_ms = me.IntField()
    created_at    = me.DateTimeField(default=datetime.utcnow)
    completed_at  = me.DateTimeField()

    # ── Collection config ────────────────────────────────────
    meta = {
        'collection': 'ai_analyses',           # MySQL: table name
        'ordering':   ['-created_at'],          # Default sort: newest first
        'indexes': [
            'status',                          # Index single field
            'requested_by',
            'analysis_type',
            ('requested_by', '-created_at'),   # Compound index: user + time
        ],
    }

    # ── Methods ──────────────────────────────────────────────
    def mark_completed(self, result: dict, raw: str, ms: int):
        self.status        = 'completed'
        self.result        = result
        self.raw_response  = raw
        self.processing_ms = ms
        self.completed_at  = datetime.utcnow()
        self.save()

    def mark_failed(self, error: str):
        self.status        = 'failed'
        self.error_message = error
        self.completed_at  = datetime.utcnow()
        self.save()

    def __str__(self):
        return f"{self.analysis_type} [{self.status}] by user {self.requested_by}"
```

### Field Types Map (MySQL → MongoEngine)

| MySQL column type | MongoEngine field |
|---|---|
| `VARCHAR(255)` | `StringField(max_length=255)` |
| `TEXT` | `StringField()` (no max) |
| `INT` | `IntField()` |
| `FLOAT` / `DECIMAL` | `FloatField()` / `DecimalField()` |
| `BOOLEAN` | `BooleanField()` |
| `JSON` | `DictField()` or `ListField()` |
| `DATETIME` | `DateTimeField()` |
| `NOT NULL` | `required=True` |
| `DEFAULT 'value'` | `default='value'` |
| `ENUM('a','b')` | `choices=['a', 'b']` |
| `TINYINT(1)` bool | `BooleanField()` |
| FK to another table | `ReferenceField(OtherDocument)` |

**Question:** In MySQL you write `nullable()` in migration. In MongoEngine, what's the equivalent?  
**Answer:** Nothing — MongoDB documents don't require all fields to exist. A field not in `required=True` is simply absent from the document if not set. No NULL concept. If you need a default: `default=None`.

---

## Chapter 5 — CRUD Operations

### CREATE

```python
from analysis.documents import AiAnalysis

# Method 1 — create and save
analysis = AiAnalysis(
    analysis_type = 'threat_assessment',
    input_data    = {
        'event_type': 'failed_login',
        'source_ip':  '192.168.1.100',
        'count':      47
    },
    requested_by  = 3,  # Laravel user ID
)
analysis.save()

print(analysis.id)              # → ObjectId("507f1f77bcf86cd799439011")
print(str(analysis.id))         # → "507f1f77bcf86cd799439011"  (string for JSON)
print(analysis.status)          # → "pending"  (default applied)
print(analysis.created_at)      # → datetime(2024, 1, 15, 10, 30, 0)

# Method 2 — create() shorthand
analysis = AiAnalysis.objects.create(
    analysis_type='log_analysis',
    input_data={'log_count': 1500},
    requested_by=3
)
```

**MySQL equivalent:**
```sql
INSERT INTO ai_analyses (analysis_type, input_data, requested_by, status)
VALUES ('threat_assessment', '{"event_type":"failed_login"}', 3, 'pending');
```

### READ

```python
# Get ALL documents (like SELECT * FROM ai_analyses)
all_analyses = AiAnalysis.objects.all()

# Filter by field (like WHERE status = 'pending')
pending = AiAnalysis.objects(status='pending')

# Multiple filters (AND by default)
user_completed = AiAnalysis.objects(
    requested_by=3,
    status='completed'
)

# Get single by ID (like SELECT * WHERE id = 1)
analysis = AiAnalysis.objects.get(id='507f1f77bcf86cd799439011')
# → Raises AiAnalysis.DoesNotExist if not found (like Model::findOrFail())

# get() safely
try:
    analysis = AiAnalysis.objects.get(id=some_id, requested_by=user_id)
except AiAnalysis.DoesNotExist:
    # Return 404

# First result
latest = AiAnalysis.objects(status='completed').order_by('-created_at').first()

# Count
total = AiAnalysis.objects(requested_by=3).count()

# Limit + skip (pagination)
page_1 = AiAnalysis.objects(requested_by=3).skip(0).limit(15)
page_2 = AiAnalysis.objects(requested_by=3).skip(15).limit(15)

# Only specific fields (like SELECT id, status, created_at)
light = AiAnalysis.objects(requested_by=3).only('status', 'created_at', 'analysis_type')
```

**Lookup operators (the `__` double-underscore pattern):**

```python
# MySQL → MongoEngine lookups
# WHERE cvss_score > 7.0
AiAnalysis.objects(processing_ms__gt=5000)      # gt = greater than

# WHERE created_at >= '2024-01-01'
AiAnalysis.objects(created_at__gte=datetime(2024, 1, 1))

# WHERE status IN ('pending', 'processing')
AiAnalysis.objects(status__in=['pending', 'processing'])

# WHERE status NOT IN (...)
AiAnalysis.objects(status__nin=['failed'])

# WHERE analysis_type LIKE 'threat%'
AiAnalysis.objects(analysis_type__startswith='threat')

# WHERE model_name IS NULL
AiAnalysis.objects(model_name__exists=False)

# Query nested field (this is MongoDB's superpower over MySQL JSON)
# WHERE input_data->>'$.source_ip' = '192.168.1.100'
AiAnalysis.objects(**{'input_data__source_ip': '192.168.1.100'})
# Note: use **{} dict unpacking for dotted field names
```

### UPDATE

```python
# Method 1 — load, modify, save (like $model->save() in Laravel)
analysis = AiAnalysis.objects.get(id=some_id)
analysis.status = 'processing'
analysis.save()

# Method 2 — atomic update without loading (like DB::table()->where()->update())
# More efficient — one DB call, no race condition
AiAnalysis.objects(id=some_id).update_one(
    set__status='processing'                    # $set: { status: 'processing' }
)

# Update multiple
AiAnalysis.objects(status='pending').update(
    set__status='failed',
    set__error_message='Server restart — requeue'
)

# Increment a field (atomic — safe under concurrency)
AiAnalysis.objects(id=some_id).update_one(inc__tokens_used=50)

# Push to a list field
# AiAnalysis.objects(id=some_id).update_one(push__tags='requeued')
```

**MySQL equivalent:**
```sql
UPDATE ai_analyses SET status = 'processing' WHERE id = '507f...';
```

### DELETE

```python
# Delete one
analysis = AiAnalysis.objects.get(id=some_id)
analysis.delete()

# Delete matching
AiAnalysis.objects(status='failed', created_at__lt=thirty_days_ago).delete()

# Delete ALL (dangerous — always filter first)
AiAnalysis.objects(requested_by=999).delete()  # Only for test cleanup
```

---

## Chapter 6 — Indexes

Indexes in MongoDB work exactly like MySQL indexes — they make queries fast by creating a lookup structure.

**Without index:** MongoDB scans every document to find matches (Collection Scan = O(n)).  
**With index:** MongoDB jumps directly to matches (Index Scan = O(log n)).

```python
# In document Meta:
meta = {
    'indexes': [
        'status',                           # Single field — fast filter by status
        'requested_by',                     # Fast: "get all analyses for user 3"
        '-created_at',                      # Sorted index — fast ORDER BY
        ('requested_by', '-created_at'),    # Compound: "user 3's analyses, newest first"
        {
            'fields': ['status'],
            'expireAfterSeconds': 2592000,  # TTL index — auto-delete after 30 days
        },
    ]
}
```

**Compound index — the most important:**
```python
# Query: AiAnalysis.objects(requested_by=3).order_by('-created_at')
# Without compound index: MongoDB finds all requested_by=3 (index), then sorts in memory
# With ('requested_by', '-created_at'): one index lookup, already sorted — fastest possible

# Rule: index order = query filter order + sort order
# (requested_by, -created_at) supports:
#   objects(requested_by=3)                    ← uses first field of compound
#   objects(requested_by=3).order_by('-created_at') ← uses both fields
# Does NOT support:
#   objects(status='completed').order_by('-created_at') ← status not in this index
```

**Check index usage:**
```bash
python manage.py shell

>>> from analysis.documents import AiAnalysis
>>> AiAnalysis.objects(requested_by=3).explain()
# Look for: "stage": "IXSCAN" (index scan) ← good
# Avoid: "stage": "COLLSCAN" (collection scan) ← bad, add an index
```

---

## Chapter 7 — Security in MongoDB

### Threat 1: NoSQL Injection

MySQL has SQL injection. MongoDB has **NoSQL injection** — same concept, different syntax.

**Vulnerable code:**
```python
# NEVER do this — attacker controls the query operator
def get_analysis(request):
    user_id = request.data.get('user_id')  # attacker sends: {"$gt": 0}
    # This becomes: AiAnalysis.objects(requested_by={"$gt": 0})
    # → returns ALL analyses for ALL users
    analysis = AiAnalysis.objects(requested_by=user_id)
```

**How the attack works:**
```
Normal request:  { "user_id": 3 }
Attack request:  { "user_id": {"$gt": 0} }
                                ↑
                 MongoDB operator injected as value
                 → matches all documents where user_id > 0
                 → returns every user's data
```

**Safe code — always use typed fields:**
```python
def get_analysis(request):
    try:
        user_id = int(request.data.get('user_id'))  # int() rejects {"$gt": 0}
    except (TypeError, ValueError):
        return Response({'error': 'Invalid user_id'}, status=400)

    analysis = AiAnalysis.objects(requested_by=user_id)
```

**MongoEngine naturally protects you** — `IntField()` rejects non-integer values. `StringField()` stores the string literally, not as a MongoDB operator. The danger is when you use `pymongo` raw queries: `collection.find({"field": user_input})` — here injection is possible.

**Rule:** Always type-cast user input. Never pass raw request data as a MongoDB query filter.

---

### Threat 2: MongoDB Running Without Authentication

By default, MongoDB has **no authentication**. Anyone who can reach port 27017 can read and delete everything.

**Development (acceptable, but careful):**
```
MongoDB running on 127.0.0.1:27017 — only local connections
Firewall blocks port 27017 from external access
No auth needed if only local services connect
```

**Production (required):**
```bash
# 1. Enable auth in /etc/mongod.conf
security:
  authorization: enabled

# 2. Create admin user
mongosh
use admin
db.createUser({
  user: "admin",
  pwd:  "StrongPasswordHere",
  roles: [{ role: "userAdminAnyDatabase", db: "admin" }]
})

# 3. Create app-specific user (least privilege)
use sentinelforge_ai
db.createUser({
  user: "sf_django",
  pwd:  "AnotherStrongPassword",
  roles: [{ role: "readWrite", db: "sentinelforge_ai" }]
  # readWrite — not root. Can't drop the database, can't access other DBs.
})

# 4. Connect with credentials
mongoengine.connect(
    db='sentinelforge_ai',
    username='sf_django',
    password='AnotherStrongPassword',
    authentication_source='sentinelforge_ai'
)
```

**Principle of least privilege:** The Django service's DB user can only read/write `sentinelforge_ai`. Even if compromised, attacker can't reach other databases or drop the DB.

---

### Threat 3: Sensitive Data in AI Responses

The AI analysis receives security event data (IP addresses, usernames, attack details) and stores it in MongoDB. This is sensitive.

```python
# NEVER log full AI input/output to application logs
import logging
logger = logging.getLogger(__name__)

# BAD
logger.info(f"Analysis input: {analysis.input_data}")   # IPs, usernames in log file

# GOOD
logger.info(f"Analysis {analysis.id} queued for user {analysis.requested_by}")
```

**Field-level encryption for extreme sensitivity (Phase 2):**
```python
# Encrypt the result before storing, decrypt on read
from cryptography.fernet import Fernet

class AiAnalysis(me.Document):
    result_encrypted = me.StringField()   # Store encrypted bytes as base64 string

    def set_result(self, result: dict):
        key = settings.ENCRYPTION_KEY.encode()
        f   = Fernet(key)
        self.result_encrypted = f.encrypt(json.dumps(result).encode()).decode()

    def get_result(self) -> dict:
        if not self.result_encrypted:
            return {}
        key   = settings.ENCRYPTION_KEY.encode()
        f     = Fernet(key)
        raw   = f.decrypt(self.result_encrypted.encode())
        return json.loads(raw)
```

---

## Chapter 8 — Working with ObjectId (Common Mistakes)

ObjectId is not a string and not an integer. This trips up beginners constantly.

```python
from bson import ObjectId

# ✅ Correct: convert string to ObjectId for queries
analysis_id_str = '507f1f77bcf86cd799439011'   # from URL param or JSON body

try:
    obj_id   = ObjectId(analysis_id_str)
    analysis = AiAnalysis.objects.get(id=obj_id)
except Exception:
    return Response({'error': 'Invalid ID'}, status=400)

# ✅ Correct: convert ObjectId to string for JSON response
response_data = {
    'id':     str(analysis.id),    # ObjectId → string
    'status': analysis.status,
}

# ❌ Wrong: comparing string to ObjectId
if analysis.id == '507f1f77bcf86cd799439011':  # always False
    ...

# ✅ Right:
if str(analysis.id) == '507f1f77bcf86cd799439011':  # compare strings
    ...
# or:
if analysis.id == ObjectId('507f1f77bcf86cd799439011'):  # compare ObjectIds
    ...
```

**MongoEngine handles this for you in most cases:**
```python
# MongoEngine accepts string ID here — converts to ObjectId internally
analysis = AiAnalysis.objects.get(id='507f1f77bcf86cd799439011')   # works
```

---

## Chapter 9 — Embedding vs Referencing

This is MongoDB's most important design decision. No JOINs = you must decide upfront.

### Embedding (put data inside the document)

```python
# Embedded: investigation notes INSIDE the incident document
class Note(me.EmbeddedDocument):
    text       = me.StringField(required=True)
    created_by = me.IntField()
    created_at = me.DateTimeField(default=datetime.utcnow)

class IncidentDocument(me.Document):
    title = me.StringField()
    notes = me.EmbeddedDocumentListField(Note)   # List of embedded Note objects
    meta = {'collection': 'incidents'}
```

```python
# Add a note
incident = IncidentDocument.objects.get(id=some_id)
incident.notes.append(Note(text='Investigated the IP', created_by=3))
incident.save()

# Read notes — no JOIN needed
incident = IncidentDocument.objects.get(id=some_id)
for note in incident.notes:
    print(note.text, note.created_at)
```

**Use embedding when:**
- The embedded data belongs to exactly one parent (notes belong to one incident)
- You always access parent + children together
- The embedded list is bounded (not growing to 10,000+ items)

### Referencing (store an ID, look up separately)

```python
# Reference: AiAnalysis stores Laravel user_id (integer) — not an embedded user
class AiAnalysis(me.Document):
    requested_by = me.IntField()   # Laravel users.id — reference by value
    # We store the int, not the whole user object
    # To get user details: call Laravel API with this ID
```

**When we cross DB boundaries (MongoDB ↔ MySQL), always reference by value (integer ID), never by ObjectId.**

```python
# In SentinelForge: AiAnalysis.requested_by = Laravel user.id (integer)
# To get user name for display, call: User::find($analysis->requested_by)
# They live in different databases — no built-in JOIN possible
```

**Use referencing when:**
- Data lives in a different database (MySQL ↔ MongoDB)
- The referenced data is shared by many documents (user referenced by 10,000 analyses)
- The referenced list could grow unboundedly

---

## Chapter 10 — SentinelForge: Full AiAnalysis Document (Final Version)

```python
# analysis/documents.py — production-ready version
import mongoengine as me
from datetime import datetime

class AiAnalysis(me.Document):
    """
    Stores AI analysis requests and results for SentinelForge.
    Lives in MongoDB: schemaless input_data supports any event type.
    requested_by = Laravel users.id (integer FK by value across DB boundary).
    """

    # Request fields
    analysis_type = me.StringField(required=True, choices=[
        'threat_assessment', 'event_correlation',
        'vulnerability_analysis', 'incident_summary', 'log_analysis'
    ])
    model_name    = me.StringField(default='llama3.2', max_length=100)
    input_data    = me.DictField(required=True)
    prompt_used   = me.StringField()

    # Result fields
    result        = me.DictField()
    raw_response  = me.StringField()
    error_message = me.StringField()

    # State
    status = me.StringField(
        required=True,
        choices=['pending', 'processing', 'completed', 'failed'],
        default='pending'
    )

    # Tracking
    requested_by  = me.IntField(required=True)   # Laravel user.id
    tokens_used   = me.IntField()
    processing_ms = me.IntField()
    created_at    = me.DateTimeField(default=datetime.utcnow)
    completed_at  = me.DateTimeField()

    meta = {
        'collection': 'ai_analyses',
        'ordering':   ['-created_at'],
        'indexes': [
            'status',
            'requested_by',
            ('requested_by', '-created_at'),   # Compound: list by user + time
            ('status', 'requested_by'),         # Compound: pending jobs per user
        ],
    }

    def mark_completed(self, result: dict, raw: str, ms: int):
        self.status        = 'completed'
        self.result        = result
        self.raw_response  = raw
        self.processing_ms = ms
        self.completed_at  = datetime.utcnow()
        self.save()

    def mark_failed(self, error: str):
        self.status        = 'failed'
        self.error_message = error
        self.completed_at  = datetime.utcnow()
        self.save()

    def to_api_dict(self) -> dict:
        """Safe serialization — never leak raw_response in API output."""
        return {
            'id':            str(self.id),
            'analysis_type': self.analysis_type,
            'model_name':    self.model_name,
            'status':        self.status,
            'result':        self.result,
            'error':         self.error_message,
            'processing_ms': self.processing_ms,
            'tokens_used':   self.tokens_used,
            'created_at':    self.created_at.isoformat() if self.created_at else None,
            'completed_at':  self.completed_at.isoformat() if self.completed_at else None,
        }
        # Note: raw_response NOT included — it's internal debugging only
```

---

## Self-Check Questions

Answer without looking:

1. What is a MongoDB Collection? What is the MySQL equivalent?
2. What is an ObjectId? Why not just use an integer primary key?
3. Why is `DictField()` better than `JSONField()` in a MySQL column for storing AI input?
4. What is a NoSQL injection attack? Give a one-line example of the vulnerable input.
5. What does `update_one(set__status='processing')` do vs loading and saving the document?
6. When do you embed a document vs reference by ID?
7. Why is `requested_by = IntField()` an integer (not an ObjectId reference)?
8. What is a compound index and when does it help?
9. What is the security risk of running MongoDB without authentication?
10. Why is `str(analysis.id)` needed when returning the ID in a JSON response?

---

**Next:** [05_mongodb_advanced_queries.md](05_mongodb_advanced_queries.md) — Aggregation Pipeline, TTL indexes, stats queries, production patterns
