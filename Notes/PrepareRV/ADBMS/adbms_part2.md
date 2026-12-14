# ADB503MJ — Advanced DBMS | Part 2
> Unit 3: Transaction Management & Concurrency | Unit 4: Query Optimization | Unit 5: NoSQL & Emerging
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 3 — Transaction Management and Concurrency Control

## 3.1 ACID Properties — The Foundation

A **Transaction** = a logical unit of work (one or more SQL statements treated as a whole).

| Property | Meaning | Example |
|----------|---------|---------|
| **Atomicity** | All or nothing — either all operations commit or all rollback | Bank transfer: debit + credit both happen or neither |
| **Consistency** | DB moves from one valid state to another — all constraints satisfied | Account balance can't go negative |
| **Isolation** | Concurrent transactions don't interfere with each other | Two transfers don't see each other's partial state |
| **Durability** | Once committed, data survives crashes — written to disk | Committed transfer survives power failure |

```sql
BEGIN;                              -- start transaction
  UPDATE Account SET bal = bal - 500 WHERE acc_id = 1;
  UPDATE Account SET bal = bal + 500 WHERE acc_id = 2;
COMMIT;                             -- make permanent

-- If anything fails:
ROLLBACK;                           -- undo everything since BEGIN

SAVEPOINT sp1;                      -- partial savepoint
ROLLBACK TO SAVEPOINT sp1;          -- rollback to this point only
```

---

## 3.2 Transaction State Diagram

```
           BEGIN
             ↓
          [Active]
         /        \
   failure      partial commit
       ↓               ↓
   [Failed]       [Partially Committed]
       ↓           /         \
   [Aborted]  failure      success
   (rollback)      ↓           ↓
              [Failed]    [Committed]
```

| State | Meaning |
|-------|---------|
| **Active** | Transaction is executing |
| **Partially Committed** | Last statement executed, not yet flushed to disk |
| **Committed** | Successfully completed, changes permanent |
| **Failed** | Cannot proceed normally |
| **Aborted** | Rolled back, DB restored to state before transaction |

---

## 3.3 Concurrency Problems

When multiple transactions run simultaneously without control:

**1. Dirty Read** — T2 reads data written by T1 (not yet committed). T1 rolls back → T2 used wrong data.
```
T1: UPDATE salary = 70000 (not committed yet)
T2: READ salary → gets 70000  ← dirty read
T1: ROLLBACK → salary reverts to 60000
T2: used wrong value!
```

**2. Non-Repeatable Read** — T1 reads same row twice, gets different values (T2 updated+committed between reads).
```
T1: READ salary → 60000
T2: UPDATE salary = 70000, COMMIT
T1: READ salary again → 70000  ← non-repeatable!
```

**3. Phantom Read** — T1 re-executes a query and gets different NUMBER of rows (T2 inserted/deleted rows between).
```
T1: SELECT COUNT(*) WHERE dept=10 → 5
T2: INSERT new employee in dept 10, COMMIT
T1: SELECT COUNT(*) WHERE dept=10 → 6  ← phantom row appeared!
```

**4. Lost Update** — Two transactions both update same record, one overwrites the other.
```
T1 reads x=10, T2 reads x=10
T1 writes x=15, T2 writes x=12  ← T1's update is lost
```

---

## 3.4 Serializability

**Serial schedule** = transactions run one after another, no interleaving. Always correct.
**Serializable schedule** = concurrent schedule whose result equals SOME serial schedule. Goal of concurrency control.

### Conflict Serializability:
Two operations **conflict** if:
- They belong to different transactions AND
- They access the same data item AND
- At least one is a WRITE

**Conflict Equivalent** = reorder non-conflicting operations to get same result.
**Conflict Serializable** = can be transformed to a serial schedule by swapping non-conflicting operations.

### Precedence (Serialization) Graph:
- One node per transaction
- Edge Ti → Tj if Ti's operation conflicts with Tj's and Ti comes first
- **If graph has NO cycle → schedule is conflict serializable**

```
Schedule: R1(A), R2(A), W1(A), W2(A)

Conflicts:
  W1(A) conflicts W2(A) → edge T1→T2
  R2(A) conflicts W1(A) → edge T2→T1  ← cycle!

Cycle T1→T2→T1 → NOT serializable
```

---

## 3.5 Locking Protocols

**Shared Lock (S)** = read lock. Multiple transactions can hold S-lock simultaneously.
**Exclusive Lock (X)** = write lock. Only ONE transaction can hold X-lock. No others allowed.

**Compatibility Matrix:**
```
         S     X
  S   [ Yes | No  ]
  X   [ No  | No  ]
```

### Two-Phase Locking (2PL):
```
Phase 1 — Growing: acquire locks, cannot release
Phase 2 — Shrinking: release locks, cannot acquire

Lock Point = moment when last lock is acquired (all data accessed, no releases yet)
```

**2PL guarantees conflict serializability.**

**Variants:**
| Variant | Rule | Benefit |
|---------|------|---------|
| Basic 2PL | Release locks during shrinking phase | Serializable but allows cascading rollback |
| Strict 2PL | Hold ALL X-locks until commit/abort | Prevents dirty reads, cascading rollback |
| Rigorous 2PL | Hold ALL locks (S and X) until commit/abort | Strictest — most common in practice |

---

## 3.6 Deadlock

**Deadlock** = T1 waits for T2, T2 waits for T1 → both wait forever.

```
T1 holds lock on A, wants B
T2 holds lock on B, wants A
→ Deadlock!
```

### Wait-For Graph:
- Node per transaction
- Edge Ti → Tj if Ti is waiting for Tj
- **Cycle in wait-for graph = deadlock**

```
T1 → T2 → T3 → T1  ← cycle = deadlock
```

**Detection:** Run wait-for graph periodically, find cycles, pick victim to abort.

**Prevention Strategies:**
| Strategy | Idea |
|----------|------|
| **Wait-Die** | Older transaction waits; younger dies (preempted) |
| **Wound-Wait** | Older wounds (aborts) younger; younger waits |
| **Timeout** | Abort transaction if it waits too long |
| **Banker's Algorithm** | Never enter unsafe state |
| **Lock ordering** | Always acquire locks in fixed global order |

---

## 3.7 Timestamp Ordering

**Alternative to locking — no locks, use timestamps.**

Each transaction Ti gets a unique timestamp TS(Ti) at start.
Each data item X has: **read_TS(X)** = max TS of any transaction that read X, **write_TS(X)** = max TS of any transaction that wrote X.

**Rules:**
```
Ti wants to READ X:
  if TS(Ti) < write_TS(X) → Ti is too old → ROLLBACK Ti
  else → allow read, update read_TS(X) = max(read_TS(X), TS(Ti))

Ti wants to WRITE X:
  if TS(Ti) < read_TS(X) → Ti's write is too late → ROLLBACK Ti
  if TS(Ti) < write_TS(X) → Ti's write is obsolete → ROLLBACK Ti
  else → allow write, update write_TS(X) = TS(Ti)
```

---

## 3.8 MVCC (Multi-Version Concurrency Control)

**Used by:** PostgreSQL, Oracle, MySQL InnoDB, MongoDB.

Idea: Keep **multiple versions** of data. Writers create new versions, readers see older consistent snapshot.
- Readers never block writers
- Writers never block readers
- Each transaction sees a consistent snapshot of DB as of its start time

---

## 3.9 Recovery

### Log-Based Recovery:
Maintain a **Write-Ahead Log (WAL)** — write log entry BEFORE modifying data.

```
Log entry format: <Ti, X, old_value, new_value>
Transaction commit: <Ti, COMMIT>
Transaction abort:  <Ti, ABORT>

UNDO: reverse changes of uncommitted transactions (use old_value)
REDO: re-apply changes of committed transactions (use new_value)
```

### Checkpoint:
Periodically write all modified buffers to disk + log a `<CHECKPOINT>`.
On recovery, only process transactions after the last checkpoint → faster recovery.

### ARIES Algorithm (Most Important Recovery Algorithm):
3 phases:
1. **Analysis** — scan log from last checkpoint, find which transactions were active at crash
2. **Redo** — redo ALL logged changes (even uncommitted ones) to bring DB to crash state
3. **Undo** — undo changes of transactions that didn't commit

```
Analysis: determine winner (committed) and loser (uncommitted) transactions
Redo: even losers' changes are redone (crash might have written them to disk)
Undo: then losers' changes are undone (using CLR — Compensation Log Records)
```

**Shadow Paging** — alternative: maintain two page tables (current + shadow). On commit, shadow becomes current. On abort, discard current.

---

### Questions — Unit 3

**Q1.** Explain ACID properties with the bank transfer example. What would happen without each property?

**Q2.** A schedule is: R1(A), W2(A), R2(B), W1(B).
- Identify all conflicts
- Draw the precedence graph
- Is this schedule conflict serializable?

**Q3.** Explain all 3 concurrency problems (dirty read, non-repeatable read, phantom read) with transaction timelines. Which isolation level prevents each?

**Q4.** What is 2PL? Differentiate basic, strict, and rigorous 2PL. Why does basic 2PL allow cascading rollback but strict doesn't?

**Q5.** Two transactions T1 and T2:
- T1 holds lock on table A, requests lock on B
- T2 holds lock on table B, requests lock on A
Draw the wait-for graph. Is this a deadlock? How do Wait-Die and Wound-Wait handle it?

**Q6.** Explain ARIES recovery algorithm's 3 phases with a simple example. Why is REDO done before UNDO?

---

# UNIT 4 — Query Processing and Optimization

## 4.1 Query Processing Pipeline

```
SQL Query
    ↓
[Parser]           → check syntax, build parse tree
    ↓
[Semantic Analyzer] → check table/column names exist, validate permissions
    ↓
[Query Optimizer]   → generate multiple query plans, choose cheapest
    ↓
[Execution Plan]    → actual execution strategy
    ↓
[Execution Engine]  → run the plan, return result
```

---

## 4.2 EXPLAIN / EXPLAIN ANALYZE

```sql
-- See query execution plan (what DB plans to do)
EXPLAIN SELECT * FROM Employee WHERE salary > 70000;

-- See actual execution stats (what DB actually did)
EXPLAIN ANALYZE SELECT * FROM Employee WHERE salary > 70000;

-- Output shows:
-- Seq Scan      → full table scan (bad for large tables)
-- Index Scan    → uses index (good)
-- Hash Join     → join using hash table
-- Merge Join    → join on sorted data
-- Nested Loop   → nested loop join
-- Cost: 0.00..35.50 rows=1000 width=50
--       ↑ startup cost .. total cost
```

---

## 4.3 Cost-Based vs Heuristic Optimization

### Cost-Based Optimization:
- Estimate cost of each possible query plan using **statistics** (row counts, column cardinality, histograms)
- **Selectivity** = fraction of rows passing a condition
  - `salary > 70000` on 1000 rows with uniform dist: selectivity = 0.3 → 300 rows
- Choose plan with lowest estimated cost (I/O + CPU)

### Heuristic Optimization (Rule-Based):
Apply algebraic transformations to improve query:
```
1. Push selection (σ) as early as possible → reduce rows early
2. Push projection (π) early → reduce columns
3. Replace cartesian product + selection with JOIN
4. Combine cascaded selections: σ_a(σ_b(R)) → σ_{a AND b}(R)
5. Rearrange joins for smaller intermediate results
```

---

## 4.4 Join Algorithms

### Nested Loop Join — O(n × m):
```
For each row r in Relation R:
    For each row s in Relation S:
        if r.join_col == s.join_col → output (r,s)
```
- Simple, works for any join condition
- Expensive for large tables
- Inner relation should be small (or indexed)

### Merge Join — O(n log n + m log m):
```
1. Sort R on join attribute
2. Sort S on join attribute
3. Merge (like merge sort) — single pass through both sorted relations
```
- Fast when both relations are already sorted or have indexes
- Only works for equi-joins

### Hash Join — O(n + m) average:
```
Build phase:   Build hash table on smaller relation (R)
Probe phase:   For each row in S, probe hash table for match
```
- Fastest for large unsorted relations
- Requires enough memory for hash table

| Algorithm | Best For | Time |
|-----------|---------|------|
| Nested Loop | Small tables, indexed inner | O(n×m) |
| Merge Join | Pre-sorted or indexed data | O(n log n) |
| Hash Join | Large unsorted, equi-join | O(n+m) |

---

## 4.5 Distributed Databases

**Transparency levels** (user shouldn't need to know about distribution):
- **Location transparency** — user doesn't know where data is stored
- **Fragmentation transparency** — user doesn't know data is split
- **Replication transparency** — user doesn't know multiple copies exist

**Fragmentation types:**
```
Horizontal fragmentation (sharding):
  Employee_North = σ_{region='North'}(Employee)
  Employee_South = σ_{region='South'}(Employee)
  → split rows

Vertical fragmentation:
  Employee_Personal = π_{emp_id, name, dob}(Employee)
  Employee_Work     = π_{emp_id, dept_id, salary}(Employee)
  → split columns

Mixed: combine both
```

**Replication:** Store copies of data at multiple sites → better read performance, fault tolerance, but update propagation overhead.

---

### Questions — Unit 4

**Q1.** What does `EXPLAIN ANALYZE` output tell you? A query on a 1-million-row table shows "Seq Scan". What does this mean and how would you fix it?

**Q2.** Explain heuristic optimization. Transform this relational algebra expression to a more efficient form:
```
π_{name}(σ_{dept='IT' AND salary>60000}(Employee × Department))
```

**Q3.** Compare Nested Loop Join, Merge Join, and Hash Join. For joining a 10-row config table with a 10-million-row transactions table, which algorithm is best?

**Q4.** What is selectivity? If a table has 100,000 rows and a column has 500 distinct values uniformly distributed, what is the selectivity of `col = 'x'`? How does this affect the optimizer's decision?

**Q5.** What is horizontal vs vertical fragmentation in distributed databases? Give a real-world example for each. What is the main challenge in distributed query processing?

---

# UNIT 5 — NoSQL and Emerging Databases

## 5.1 Why NoSQL?

Relational DBs struggle with:
- **Huge scale** (billions of rows, petabytes)
- **Variable/flexible schema** (social media posts, IoT events)
- **High write throughput** (logs, streams)
- **Geographic distribution** (data close to users worldwide)

NoSQL = "Not Only SQL" — not a replacement, but a different tool for different problems.

---

## 5.2 CAP Theorem — Must Know

> "In a distributed system, you can only guarantee 2 out of 3 properties simultaneously."

```
         C (Consistency)
        / \
       /   \
      /     \
     P ——————A
(Partition  (Availability)
 Tolerance)
```

| Property | Meaning |
|----------|---------|
| **Consistency (C)** | Every read gets the most recent write (or error) |
| **Availability (A)** | Every request gets a response (not necessarily latest data) |
| **Partition Tolerance (P)** | System works even if network partitions (nodes can't communicate) |

**Practical reality:** Network partitions WILL happen → you must choose P. So real choice is **CP vs AP**:
- **CP:** Consistent + Partition Tolerant → may refuse requests during partition (HBase, MongoDB in strong mode, Zookeeper)
- **AP:** Available + Partition Tolerant → may return stale data (Cassandra, CouchDB, DynamoDB)
- CA: Consistent + Available → only possible without partitions (traditional RDBMS on single node)

---

## 5.3 NoSQL Types — The 4 Families

| Type | Database | Data Model | Use Case |
|------|----------|-----------|---------|
| **Document** | MongoDB, CouchDB | JSON/BSON documents | Content mgmt, catalogs, user profiles |
| **Key-Value** | Redis, DynamoDB | Key → Value blob | Caching, sessions, leaderboards |
| **Column-Family** | Cassandra, HBase | Rows with dynamic column families | Time-series, IoT, write-heavy analytics |
| **Graph** | Neo4j, Amazon Neptune | Nodes + Edges | Social networks, recommendations, fraud detection |

---

## 5.4 MongoDB — Deep Dive

MongoDB stores data as **BSON documents** (Binary JSON) in **Collections** (like tables).
No fixed schema — different documents in same collection can have different fields.

```javascript
// Document example (BSON internally, looks like JSON)
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "name": "Kishor",
  "age": 22,
  "address": {                    // embedded document
    "city": "Pune",
    "pin": "411001"
  },
  "courses": ["Python", "DBMS"]  // array field
}
```

### CRUD Operations:
```javascript
// INSERT
db.students.insertOne({ name: "Kishor", marks: 85, dept: "MCA" })
db.students.insertMany([
  { name: "Ravi", marks: 90 },
  { name: "Priya", marks: 78 }
])

// FIND (Read)
db.students.find()                              // all documents
db.students.find({ dept: "MCA" })              // filter
db.students.find({ marks: { $gt: 80 } })       // marks > 80
db.students.find({ marks: { $gte: 75, $lte: 90 } })  // range
db.students.find(
  { dept: "MCA" },                             // filter
  { name: 1, marks: 1, _id: 0 }               // projection (1=include, 0=exclude)
)
db.students.find().sort({ marks: -1 })         // sort descending
db.students.find().limit(5)                    // top 5
db.students.findOne({ name: "Kishor" })        // single document

// UPDATE
db.students.updateOne(
  { name: "Kishor" },
  { $set: { marks: 90 } }                      // $set: update field
)
db.students.updateMany(
  { dept: "MCA" },
  { $inc: { marks: 5 } }                       // $inc: increment
)
// Update operators: $set, $inc, $dec, $push (add to array), $pull (remove from array), $unset (remove field)

// DELETE
db.students.deleteOne({ name: "Kishor" })
db.students.deleteMany({ marks: { $lt: 40 } }) // delete failing students

// Common Query Operators:
// $eq, $ne, $gt, $gte, $lt, $lte
// $in: [val1, val2]  → matches any of these
// $nin: [...]        → not in list
// $and, $or, $not
// $exists: true      → field exists
```

### Aggregation Pipeline:
```javascript
// Pipeline: documents flow through stages, each transforms the data
db.students.aggregate([
  { $match: { dept: "MCA" } },              // Stage 1: filter (like WHERE)
  { $group: {
      _id: "$dept",
      avgMarks: { $avg: "$marks" },          // Stage 2: group + aggregate
      count:    { $sum: 1 }
  }},
  { $sort: { avgMarks: -1 } },              // Stage 3: sort
  { $limit: 5 }                             // Stage 4: limit
])

// Aggregation operators: $sum, $avg, $min, $max, $count, $push, $first, $last

// $lookup — like SQL JOIN
db.orders.aggregate([
  { $lookup: {
      from: "products",         // join with products collection
      localField: "product_id",
      foreignField: "_id",
      as: "product_info"        // result array field
  }}
])
```

### Indexing in MongoDB:
```javascript
db.students.createIndex({ name: 1 })          // ascending index
db.students.createIndex({ marks: -1 })        // descending
db.students.createIndex({ dept: 1, marks: -1 }) // compound
db.students.createIndex({ name: "text" })     // text search index
db.students.createIndex({ location: "2dsphere" }) // geospatial

db.students.getIndexes()
db.students.dropIndex("name_1")
```

---

## 5.5 NewSQL

Combines ACID guarantees of SQL with the scalability of NoSQL.
Examples: **Google Spanner**, **CockroachDB**, **TiDB**, **VoltDB**
- Globally distributed, strongly consistent
- Use Paxos/Raft for consensus
- SQL interface but horizontally scalable

---

## 5.6 Cloud Databases

| Service | Provider | Type |
|---------|----------|------|
| **AWS RDS** | Amazon | Managed relational (MySQL, PostgreSQL, Oracle) |
| **Azure SQL** | Microsoft | Managed SQL Server |
| **Google Cloud Spanner** | Google | NewSQL — global, strongly consistent |
| **AWS DynamoDB** | Amazon | Key-value + document NoSQL |
| **Azure Cosmos DB** | Microsoft | Multi-model NoSQL |
| **MongoDB Atlas** | MongoDB | Managed MongoDB |

**Managed DB advantages:** Automated backups, patching, scaling, high availability — no DBA needed.

---

## 5.7 Data Warehousing

### OLTP vs OLAP:
| Feature | OLTP | OLAP |
|---------|------|------|
| Purpose | Day-to-day transactions | Analytics & reporting |
| Operations | INSERT/UPDATE/DELETE | Mostly SELECT (read-heavy) |
| Data | Current, normalized | Historical, denormalized |
| Query | Simple, fast | Complex, long-running |
| Example | Banking system | Sales analytics dashboard |

### Star Schema:
```
              [Date Dim]
                  |
[Product Dim] — [Fact Table: Sales] — [Customer Dim]
                  |
              [Store Dim]

Fact table = measures (sales_amount, qty, revenue)
Dimension tables = context (who, what, when, where)
```

### Snowflake Schema:
Like star schema but dimension tables are **further normalized**:
```
[Product Dim] → [Category Dim] → [Department Dim]
```
- More normalized than star → less data redundancy
- More joins required → slower queries

### ETL (Extract, Transform, Load):
```
Source Systems → Extract → Transform (clean, aggregate) → Load → Data Warehouse
                                ↑
                        (standardize formats,
                         handle NULLs,
                         aggregate, derive new columns)
```

---

### Questions — Unit 5

**Q1.** Explain the CAP theorem. For each pair (CA, CP, AP), name a real database system and explain what trade-off it makes during a network partition.

**Q2.** Write MongoDB queries for a `products` collection (fields: name, category, price, stock):
- Find all products in category "Electronics" with price between 1000 and 5000
- Increase price by 10% for all products where stock < 10
- Find average price per category, sorted highest to lowest

**Q3.** Write a MongoDB aggregation pipeline that:
- Joins `orders` collection with `customers` collection on `customer_id`
- Groups by customer name
- Finds total order value per customer
- Shows only customers with total > 10000

**Q4.** Compare the 4 types of NoSQL databases. For each, give one specific scenario where it's the BEST choice and explain why.

**Q5.** What is Star Schema vs Snowflake Schema in a data warehouse? Draw both for a retail store analytics system. When would you prefer star over snowflake?

**Q6.** What is ETL? Describe each phase for loading daily sales data from a POS system into a data warehouse. What challenges arise in the Transform phase?

---

## Master Quick Reference — ADBMS

### SQL Cheatsheet:
```sql
-- Subquery patterns
-- Correlated: references outer query, runs per row → slower
-- Non-correlated: independent, runs once → faster
-- EXISTS: returns bool, stops at first match → faster than IN for large sets

-- Isolation levels (least → most strict):
-- READ UNCOMMITTED → allows dirty reads
-- READ COMMITTED   → prevents dirty reads
-- REPEATABLE READ  → prevents dirty + non-repeatable reads
-- SERIALIZABLE     → prevents all concurrency issues

-- Index tips:
-- Index columns in WHERE, JOIN ON, ORDER BY
-- Avoid functions on indexed columns: WHERE UPPER(name)='X' won't use index
-- Composite index: leftmost prefix rule
```

### Transaction Isolation vs Concurrency Problems:
| Isolation Level | Dirty Read | Non-Repeatable | Phantom |
|-----------------|-----------|----------------|---------|
| READ UNCOMMITTED | Possible | Possible | Possible |
| READ COMMITTED | Prevented | Possible | Possible |
| REPEATABLE READ | Prevented | Prevented | Possible |
| SERIALIZABLE | Prevented | Prevented | Prevented |

### NoSQL Decision Guide:
```
Need flexible schema + nested data?        → Document (MongoDB)
Need ultra-fast simple get/set + caching?  → Key-Value (Redis)
Need massive write throughput + time data? → Column-Family (Cassandra)
Need relationship traversal?               → Graph (Neo4j)
Need ACID + horizontal scale?              → NewSQL (Spanner)
```

### Recovery Techniques:
| Technique | How | Recovery Speed |
|-----------|-----|----------------|
| Log-based (REDO/UNDO) | WAL, replay log | Medium |
| Checkpoint | Periodic flush + log marker | Fast (fewer logs to process) |
| Shadow Paging | Dual page tables | Simple but high overhead |
| ARIES | Analysis + Redo + Undo | Most complete, used in practice |
