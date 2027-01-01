# Django ORM Advanced — Q(), F(), annotate(), aggregate()
> The gap between a Django beginner and a Django professional is knowing these four tools.  
> Laravel equivalent thinking included throughout.

---

## Why This Matters

Basic ORM (`filter()`, `get()`, `all()`) gets you 70% of the way.  
The remaining 30% — complex conditions, field-to-field comparisons, computed columns, summary stats — requires:

| Tool | What it does | Laravel equivalent |
|---|---|---|
| `Q()` | OR / NOT / nested boolean logic in filters | `->where(fn($q) => $q->where()->orWhere())` |
| `F()` | Reference another field's value in a query | `->whereColumn()`, `->increment()` |
| `annotate()` | Add computed column to each row | `->selectRaw()`, `->withCount()` |
| `aggregate()` | Compute single summary value across all rows | `->count()`, `->avg()`, `->sum()` |

---

## Chapter 1 — Q() Objects: Complex Filter Logic

### The problem without Q()

`filter()` chaining = AND only:
```python
# This gives: threats WHERE severity='high' AND status='open'
Threat.objects.filter(severity='high', status='open')

# But what if you want: severity='high' OR status='critical' ?
# filter() cannot do OR — that's what Q() is for.
```

### Q() syntax

```python
from django.db.models import Q

# OR
Threat.objects.filter(Q(severity='high') | Q(status='critical'))
# SQL: WHERE severity='high' OR status='critical'

# AND (explicit)
Threat.objects.filter(Q(severity='high') & Q(status='open'))
# Same as: filter(severity='high', status='open')

# NOT
Threat.objects.filter(~Q(status='resolved'))
# SQL: WHERE NOT status='resolved'

# Combining Q() with regular kwargs
Threat.objects.filter(Q(severity='high') | Q(severity='medium'), user_id=3)
# SQL: WHERE (severity='high' OR severity='medium') AND user_id=3
# Regular kwargs are always AND'd with Q() objects
```

### Nested Q() — grouping logic

```python
# (severity='high' AND source='mitre') OR (severity='critical')
Threat.objects.filter(
    Q(Q(severity='high') & Q(source='mitre')) | Q(severity='critical')
)
```

### Real SentinelForge use case — Dashboard filter

```python
# User wants: active OR unresolved threats for their account
from django.db.models import Q

def get_active_threats(user_id, search_term=None):
    q = Q(user_id=user_id) & (Q(status='open') | Q(status='in_progress'))

    if search_term:
        q &= Q(description__icontains=search_term) | Q(title__icontains=search_term)

    return Threat.objects.filter(q).order_by('-created_at')
```

### Q() with dynamic filters

```python
def build_filter(filters: dict):
    """Build dynamic Q filter from a dict of conditions — any can be OR'd."""
    q = Q()
    for field, value in filters.items():
        q |= Q(**{field: value})   # dynamic field lookup
    return q

# Usage
result = Threat.objects.filter(build_filter({
    'severity': 'high',
    'source__icontains': 'MITRE',
}))
```

### Questions

**Q1.** What is the difference between `filter(a=1, b=2)` and `filter(Q(a=1) | Q(b=2))`? Write a query that filters users who are either `staff` OR have `is_superuser=True`.

**Q2.** What does `~Q(status='resolved')` do? Is it the same as `exclude(status='resolved')`? When would you prefer one over the other?

**Q3.** In the SentinelForge threat table, write a Q()-based filter to find threats that are (severity='high' AND created in last 7 days) OR (severity='critical' regardless of date).

### Answers

**A1.** `filter(a=1, b=2)` = AND. `filter(Q(a=1) | Q(b=2))` = OR. Query: `User.objects.filter(Q(is_staff=True) | Q(is_superuser=True))`.

**A2.** Both produce `WHERE NOT status='resolved'`. Use `~Q()` when composing complex boolean expressions with other Q() objects. `exclude()` is cleaner for standalone negation.

**A3.**
```python
from datetime import datetime, timedelta

cutoff = datetime.now() - timedelta(days=7)
threats = Threat.objects.filter(
    Q(severity='high', created_at__gte=cutoff) | Q(severity='critical')
)
```

---

## Chapter 2 — F() Expressions: Field-to-Field Operations

### The problem without F()

```python
# WRONG — pulls data into Python, updates individually → N+1 problem
for product in Product.objects.all():
    product.stock -= product.sold
    product.save()

# RIGHT — single SQL UPDATE, no Python iteration
from django.db.models import F
Product.objects.update(stock=F('stock') - F('sold'))
# SQL: UPDATE product SET stock = stock - sold
```

### F() in filter — compare two fields

```python
# Find threats where resolution_time > estimated_time (overdue)
Threat.objects.filter(resolution_time__gt=F('estimated_time'))
# SQL: WHERE resolution_time > estimated_time

# Find threats where actual_severity > predicted_severity
Threat.objects.filter(actual_severity__gt=F('predicted_severity'))

# Find employees earning more than their manager
Employee.objects.filter(salary__gt=F('manager__salary'))
# F() can traverse relationships with __
```

### F() in update — atomic database-level operation

```python
# Atomic increment — no race condition (critical for counters)
Threat.objects.filter(id=threat_id).update(
    view_count=F('view_count') + 1,
    last_accessed=Now()    # django.db.models.functions.Now
)
# SQL: UPDATE threats SET view_count = view_count + 1 WHERE id = ?

# Without F(): read count → Python +1 → write back = RACE CONDITION
# Two concurrent requests both read count=5, both write 6 → lost update
```

### F() in annotate — computed field per row

```python
from django.db.models import F, ExpressionWrapper, DurationField

# Add computed 'response_time' column to each row
threats = Threat.objects.annotate(
    response_time=ExpressionWrapper(
        F('resolved_at') - F('created_at'),
        output_field=DurationField()
    )
)
for t in threats:
    print(t.response_time)   # timedelta object
```

### Real SentinelForge use case — Score gap

```python
# Find AI analyses where AI confidence > user-set threshold by more than 20 points
from django.db.models import F

AiAnalysis.objects.filter(
    ai_confidence__gt=F('user_threshold') + 20
)
# SQL: WHERE ai_confidence > user_threshold + 20
```

### Questions

**Q1.** What is the race condition problem with incrementing a counter without F()? How does F() solve it at the database level?

**Q2.** Write a query to find all Threat records where `resolved_at` is less than `created_at` (corrupted data).

**Q3.** Use F() to bulk-update all open threats: set `priority = priority + 1` for all threats created more than 48 hours ago.

### Answers

**A1.** Without F(): read count (e.g. 5) → Python +1 = 6 → write 6. Two concurrent requests both read 5 → both write 6 → you've lost one increment. F() sends the arithmetic to the database: `UPDATE SET count = count + 1` — the DB serializes this atomically.

**A2.** `Threat.objects.filter(resolved_at__lt=F('created_at'))`

**A3.**
```python
from datetime import datetime, timedelta
from django.db.models import F

cutoff = datetime.now() - timedelta(hours=48)
Threat.objects.filter(status='open', created_at__lt=cutoff).update(
    priority=F('priority') + 1
)
```

---

## Chapter 3 — annotate(): Computed Columns Per Row

### Concept

`annotate()` adds a computed value to each row of the QuerySet — like `SELECT *, <computed_column> FROM ...`.

```python
# Laravel: ->withCount('comments') or ->selectRaw('*, COUNT(reviews.id) as review_count')
# Django: .annotate(review_count=Count('reviews'))
```

### annotate() with Count

```python
from django.db.models import Count, Avg, Sum, Max, Min

# How many threats each user has
from myapp.models import User, Threat

users = User.objects.annotate(
    threat_count=Count('threat')    # 'threat' = lowercase model name (reverse FK)
)

for user in users:
    print(user.username, user.threat_count)   # threat_count is now a field on each object

# With filter inside annotation (conditional count)
from django.db.models import Q

users = User.objects.annotate(
    open_threats=Count('threat', filter=Q(threat__status='open')),
    resolved_threats=Count('threat', filter=Q(threat__status='resolved')),
)
```

### annotate() with expressions

```python
from django.db.models import F, ExpressionWrapper, FloatField

# Add score_ratio computed field: ai_score / max_score
analyses = AiAnalysis.objects.annotate(
    score_ratio=ExpressionWrapper(
        F('ai_score') / F('max_score'),
        output_field=FloatField()
    )
)

# Order by computed field
analyses = analyses.order_by('-score_ratio')
```

### annotate() with Value and Concat

```python
from django.db.models import Value
from django.db.models.functions import Concat

# Add full_name as computed column
users = User.objects.annotate(
    full_name=Concat('first_name', Value(' '), 'last_name')
)
```

### Distinct with annotate

```python
# Count unique users per threat category (avoid double-counting)
Category.objects.annotate(
    user_count=Count('threat__user', distinct=True)
)
```

### Real SentinelForge dashboard use case

```python
from django.db.models import Count, Avg, Q

def get_threat_summary(user_id):
    """Per-severity breakdown with counts and avg AI confidence."""
    return Threat.objects.filter(user_id=user_id).values('severity').annotate(
        total=Count('id'),
        avg_confidence=Avg('ai_confidence'),
        open_count=Count('id', filter=Q(status='open')),
    ).order_by('-total')

# Returns QuerySet like:
# [
#   {'severity': 'high', 'total': 12, 'avg_confidence': 0.87, 'open_count': 5},
#   {'severity': 'medium', 'total': 8, 'avg_confidence': 0.72, 'open_count': 3},
# ]
```

### Questions

**Q1.** What is the difference between `annotate()` and `aggregate()`? Which one gives you one row per object, and which gives one value for the whole QuerySet?

**Q2.** Write a query to get each `ThreatCategory` with a count of threats in each and average AI confidence score.

**Q3.** How do you annotate a conditional count? Write a query that annotates each user with both their `high_severity_count` and `low_severity_count` on a single query.

**Q4.** What is `distinct=True` in `Count()` and when do you need it?

### Answers

**A1.** `annotate()` = per-row computed value (result still has N rows, each with extra column). `aggregate()` = single summary value for entire QuerySet (returns a Python dict, not a QuerySet).

**A2.**
```python
ThreatCategory.objects.annotate(
    threat_count=Count('threat'),
    avg_confidence=Avg('threat__ai_confidence')
).order_by('-threat_count')
```

**A3.**
```python
users = User.objects.annotate(
    high_severity_count=Count('threat', filter=Q(threat__severity='high')),
    low_severity_count=Count('threat', filter=Q(threat__severity='low')),
)
```

**A4.** `distinct=True` deduplicates the counted column. Without it: if a user has 3 threats each with 2 tags, `Count('threat__tag')` = 6, not 3 unique threats. Use when joining through a relationship that can produce duplicate rows.

---

## Chapter 4 — aggregate(): Summary Statistics

### Concept

`aggregate()` collapses the entire QuerySet to a single dict of summary stats. End of the chain.

```python
from django.db.models import Count, Avg, Sum, Max, Min

result = Threat.objects.aggregate(
    total=Count('id'),
    avg_confidence=Avg('ai_confidence'),
    max_score=Max('risk_score'),
    min_score=Min('risk_score'),
    total_risk=Sum('risk_score'),
)

# result is a plain dict:
# {'total': 150, 'avg_confidence': 0.78, 'max_score': 99, 'min_score': 10, 'total_risk': 11700}
print(result['total'])   # 150
```

### aggregate() with filter

```python
# Aggregate only on a filtered subset
result = Threat.objects.filter(user_id=3, status='open').aggregate(
    open_count=Count('id'),
    avg_risk=Avg('risk_score'),
)
```

### aggregate() vs annotate() — side by side

```python
# annotate: each user gets their own threat_count
users = User.objects.annotate(threat_count=Count('threat'))
# → QuerySet of User objects, each with .threat_count attribute

# aggregate: one dict for all users combined
result = User.objects.aggregate(total_threats=Count('threat'))
# → {'total_threats': 350}

# Think: annotate = GROUP BY user. aggregate = no GROUP BY (summary for all).
```

### Combining annotate() + aggregate()

```python
# Step 1: annotate per-user threat count
# Step 2: aggregate to find average threats per user
result = User.objects.annotate(
    threat_count=Count('threat')
).aggregate(
    avg_threats_per_user=Avg('threat_count')
)
# → {'avg_threats_per_user': 7.3}
```

### Real SentinelForge dashboard stats endpoint

```python
from django.db.models import Count, Avg, Max, Q

def get_dashboard_stats(user_id):
    base_qs = Threat.objects.filter(user_id=user_id)

    stats = base_qs.aggregate(
        total=Count('id'),
        open=Count('id', filter=Q(status='open')),
        resolved=Count('id', filter=Q(status='resolved')),
        avg_risk=Avg('risk_score'),
        highest_risk=Max('risk_score'),
    )

    # Breakdown by severity (uses annotate, not aggregate)
    by_severity = base_qs.values('severity').annotate(
        count=Count('id')
    ).order_by('-count')

    return {
        'summary': stats,
        'by_severity': list(by_severity),
    }
```

### Questions

**Q1.** What does `aggregate()` return? Can you chain a `filter()` on the result?

**Q2.** Write a single query to get the total number of analyses, average AI score, and max AI score for a specific user.

**Q3.** What is the difference between `Count('id')` and `Count('threat__id')` when called on a User queryset?

**Q4.** How do you compute the "average number of open threats per user"? Show the annotate+aggregate chain.

### Answers

**A1.** A plain Python `dict`. Cannot chain on it — the QuerySet ends when you call `aggregate()`. Apply `filter()` before `aggregate()`.

**A2.**
```python
AiAnalysis.objects.filter(user_id=user_id).aggregate(
    total=Count('id'),
    avg_score=Avg('ai_score'),
    max_score=Max('ai_score'),
)
```

**A3.** `Count('id')` on User counts users (each user counted once). `Count('threat__id')` on User counts total threats across all users (join to threat table). Use `distinct=True` if a user can appear multiple times via the join.

**A4.**
```python
result = User.objects.annotate(
    open_count=Count('threat', filter=Q(threat__status='open'))
).aggregate(
    avg_open_per_user=Avg('open_count')
)
```

---

## Chapter 5 — select_related() vs prefetch_related()

These solve the N+1 problem — the most common Django performance bug.

### The N+1 problem

```python
threats = Threat.objects.all()
for t in threats:
    print(t.user.username)   # EACH ITERATION = 1 SQL query to fetch user
# 100 threats = 101 SQL queries
```

### select_related() — SQL JOIN (forward ForeignKey, OneToOne)

```python
# SQL: SELECT threats.*, users.* FROM threats INNER JOIN users ON ...
threats = Threat.objects.select_related('user', 'category').all()
for t in threats:
    print(t.user.username)   # already in memory — 0 extra queries
# 100 threats = 1 SQL query total

# Use when: accessing a ForeignKey or OneToOne on the fetched objects
# select_related('user__profile')  → traverse two levels
```

### prefetch_related() — separate query + Python join (reverse FK, ManyToMany)

```python
# 2 SQL queries total (one for users, one for threats — joined in Python)
users = User.objects.prefetch_related('threat_set').all()
for u in users:
    print(u.threat_set.all())   # pre-fetched — 0 extra queries

# Use when: accessing reverse FK (user.threat_set) or ManyToMany
# Cannot use select_related for reverse FK — Django won't allow it
```

### Side-by-side comparison

| | select_related | prefetch_related |
|---|---|---|
| SQL | INNER JOIN in one query | Two queries, Python join |
| Use for | ForeignKey, OneToOne (forward) | Reverse FK, ManyToMany |
| Data load | All joined in one result set | Separate result sets merged |
| Customization | Cannot add filters | Use `Prefetch()` object for filtering |

### Prefetch() with custom queryset

```python
from django.db.models import Prefetch

users = User.objects.prefetch_related(
    Prefetch(
        'threat_set',
        queryset=Threat.objects.filter(status='open').order_by('-risk_score'),
        to_attr='open_threats'    # store result as .open_threats list
    )
)

for u in users:
    print(u.open_threats)   # already filtered and sorted, 0 extra queries
```

### Questions

**Q1.** What is the N+1 problem? Show a concrete example with threat and user. What is the fix?

**Q2.** When do you use `select_related` vs `prefetch_related`? Can you use `select_related` for a reverse ForeignKey?

**Q3.** What does `Prefetch(to_attr='open_threats')` do differently than `prefetch_related('threat_set')`?

### Answers

**A1.** N+1: fetching N objects then making 1 query per object to get related data = N+1 total queries. For 100 threats accessing `.user`, that's 101 queries. Fix: `Threat.objects.select_related('user').all()` — 1 SQL JOIN query, no per-iteration queries.

**A2.** `select_related` = SQL JOIN, for ForeignKey and OneToOne in the forward direction. `prefetch_related` = separate query, for reverse FK and ManyToMany. No — `select_related` cannot traverse a reverse FK (one user → many threats). Use `prefetch_related` for that.

**A3.** `prefetch_related('threat_set')` stores the result in `user.threat_set` (manager), requires `.all()` to access. `to_attr='open_threats'` stores it as a plain Python list on `user.open_threats` — no `.all()` needed, and you can apply filters/ordering to the prefetch queryset.

---

## Chapter 6 — values() and values_list()

### values() — return dicts instead of model objects

```python
# Returns list of dicts — faster, less memory than full model objects
threats = Threat.objects.filter(user_id=3).values('id', 'title', 'severity')
# [{'id': 1, 'title': 'SQL Injection', 'severity': 'high'}, ...]

# Use with annotate for GROUP BY style queries
Threat.objects.values('severity').annotate(count=Count('id'))
# SQL: SELECT severity, COUNT(id) FROM threats GROUP BY severity
# [{'severity': 'high', 'count': 5}, {'severity': 'medium', 'count': 3}]
```

### values_list() — return tuples

```python
# Flat list of one column
threat_ids = Threat.objects.values_list('id', flat=True)
# QuerySet of integers: [1, 2, 3, 4, ...]

# Tuples of multiple columns
Threat.objects.values_list('id', 'title')
# [(1, 'SQL Injection'), (2, 'XSS'), ...]
```

---

## Chapter 7 — Putting It All Together (SentinelForge Example)

### Full threat analytics endpoint

```python
from django.db.models import Count, Avg, Max, Q, F
from django.db.models.functions import TruncDate

def get_user_analytics(user_id):
    base = Threat.objects.filter(user_id=user_id)

    # Summary stats — aggregate (one dict)
    summary = base.aggregate(
        total=Count('id'),
        open=Count('id', filter=Q(status='open')),
        avg_risk=Avg('risk_score'),
        highest_risk=Max('risk_score'),
    )

    # Per severity breakdown — values + annotate (GROUP BY)
    by_severity = list(
        base.values('severity').annotate(
            count=Count('id'),
            avg_confidence=Avg('ai_confidence'),
        ).order_by('-count')
    )

    # Overdue threats — F() field comparison
    overdue = base.filter(
        Q(status='open') & Q(deadline__lt=F('created_at') + timedelta(days=7))
    ).count()

    # High risk with complex conditions — Q() OR logic
    urgent = base.filter(
        Q(severity='critical') | Q(Q(severity='high') & Q(risk_score__gte=80))
    ).select_related('user').order_by('-risk_score')[:10]

    return {
        'summary': summary,
        'by_severity': by_severity,
        'overdue_count': overdue,
        'urgent_threats': [
            {'id': t.id, 'title': t.title, 'risk': t.risk_score}
            for t in urgent
        ],
    }
```

### Common interview query questions

**"Get the top 5 users by total threat count."**
```python
User.objects.annotate(
    threat_count=Count('threat')
).order_by('-threat_count')[:5]
```

**"Get average AI confidence for each threat status."**
```python
Threat.objects.values('status').annotate(
    avg_confidence=Avg('ai_confidence')
)
```

**"Find threats where AI score is higher than the user's average AI score."**
```python
from django.db.models import OuterRef, Subquery, Avg

# Subquery approach
user_avg = Threat.objects.filter(
    user_id=OuterRef('user_id')
).values('user_id').annotate(avg=Avg('ai_score')).values('avg')

Threat.objects.annotate(
    user_avg=Subquery(user_avg)
).filter(ai_score__gt=F('user_avg'))
```

---

## Quick Reference Cheatsheet

```python
from django.db.models import Q, F, Count, Avg, Sum, Max, Min

# OR filter
Model.objects.filter(Q(a=1) | Q(b=2))

# NOT filter
Model.objects.filter(~Q(status='resolved'))

# Field comparison
Model.objects.filter(score__gt=F('max_score'))

# Atomic update
Model.objects.filter(pk=id).update(views=F('views') + 1)

# Annotate (per row)
Model.objects.annotate(count=Count('related_model'))

# Annotate + conditional
Model.objects.annotate(
    open=Count('related', filter=Q(related__status='open'))
)

# Aggregate (whole QuerySet → dict)
Model.objects.aggregate(total=Count('id'), avg=Avg('score'))

# GROUP BY pattern
Model.objects.values('category').annotate(count=Count('id'))

# N+1 fix — forward FK
Model.objects.select_related('user', 'category')

# N+1 fix — reverse FK / M2M
Model.objects.prefetch_related('comment_set')
```
