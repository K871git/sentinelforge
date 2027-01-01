# Databases & SQL – Interview Questions & Answers

Questions that were really asked in interviews (company rounds, online interview reports, YouTube
interviews).
Ordered by priority: the question asked by the most interviewers comes first.
Answers are for **MySQL** and **PostgreSQL** (with the **pgvector** extension for vector search).

---

##### 1. How do you improve slow query performance? What tools or techniques do you use?

*(Asked 3×: Algoworks, Deloitte, Interview, no company)*

==> Two steps: first **find** the slow query, then **fix** it.

**Find it:**
- **Slow query log** – logs every query slower than a set time.
  - MySQL: `slow_query_log = ON` and `long_query_time = 1` (seconds).
  - PostgreSQL: `log_min_duration_statement = 1000` (milliseconds).
- **`EXPLAIN` / `EXPLAIN ANALYZE`** – shows the plan and the real time (both databases).
- **Top slow queries** – MySQL `performance_schema` (or the `sys` schema), PostgreSQL
  `pg_stat_statements`.

**Fix it:**
- Add the right **index** (columns used in `WHERE`, `JOIN`, `ORDER BY`).
- For **pgvector** similarity search, add an **HNSW** or **IVFFlat** index on the vector column.
- Select only the columns you need – no `SELECT *`.
- **Paginate** big results with `LIMIT`.
- Don't wrap an indexed column in a function: `WHERE YEAR(created_at) = 2024` can't use the
  index; `WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01'` can.
- Fix **N+1 queries** (a query inside a loop) with one `JOIN` or `IN (...)`.
- Very big tables: **partitioning**, **read replicas**.

```sql
-- slow: full table scan (EXPLAIN shows no index used)
SELECT * FROM orders WHERE customer_id = 42;

-- fix: index + only needed columns + limit
CREATE INDEX idx_orders_customer ON orders(customer_id);
SELECT id, total, created_at FROM orders WHERE customer_id = 42 LIMIT 50;
-- EXPLAIN now shows an index lookup on idx_orders_customer
```

In short: measure with the slow log and EXPLAIN, then fix with indexes and leaner queries.

---

##### 2. How do you identify if a query is taking a long time to execute?

*(Asked 1×: Deloitte)*

==> Four quick ways:
- **Slow query log** – records every query slower than a set time (MySQL `long_query_time`,
  PostgreSQL `log_min_duration_statement`).
- **Running queries right now** – shows each query and how long it has been running.
  - MySQL: `SHOW FULL PROCESSLIST;` (the `Time` column is seconds).
  - PostgreSQL: the `pg_stat_activity` view.
- **`EXPLAIN ANALYZE`** – runs the query and shows **actual** time and rows per step.
- **App side** – log how long each query takes.

```sql
-- PostgreSQL: active queries, longest first
SELECT pid, now() - query_start AS duration, query
FROM pg_stat_activity
WHERE state = 'active'
ORDER BY duration DESC;
```

In short: slow query log for history, the process list / `pg_stat_activity` for now,
EXPLAIN ANALYZE for the why.

---

##### 3. A SQL statement performs poorly in production. How do you find the root cause and fix it?

*(Asked 1×: Tech Mahindra (YT))*

==> My step-by-step approach:
1. **Confirm** – find it in the slow query log, MySQL `performance_schema` or PostgreSQL
   `pg_stat_statements`. How slow? How often does it run?
2. **Explain** – run `EXPLAIN ANALYZE`. Red flags: a full table scan (MySQL `type = ALL`,
   PostgreSQL `Seq Scan`), a huge rows estimate, an extra sort or a temporary table.
3. **Check the data** – did the table grow a lot? Are the table statistics stale (refresh with
   MySQL `ANALYZE TABLE orders;` or PostgreSQL `ANALYZE orders;`)? Is the query waiting on
   **locks** from other transactions?
4. **Fix** – add or adjust an index, rewrite the query (no `SELECT *`, no function on an indexed
   column, better `JOIN`), add pagination.
5. **Test** – on staging with production-like data; compare plan and time before/after.
6. **Deploy and monitor** – make sure it stays fast.

In short: confirm → explain → check data and locks → fix → test → monitor.

---

##### 4. What is indexing in a database?

*(Asked 1×: Deloitte)*

==> An **index** is a separate sorted structure that lets the database find rows **without
reading the whole table** – like the index at the back of a book.
- No index → **full table scan** (reads every row).
- With index → jumps almost straight to the matching rows.
- The default index in MySQL (InnoDB) and PostgreSQL is a **B-Tree** (sorted tree), so a lookup
  takes a few steps instead of a scan.
- Main types:
  - **Primary key** – created automatically on the primary key column.
  - **Unique** – also blocks duplicate values.
  - **Secondary** (normal) – on any column you search by.
  - **Composite** – on several columns, e.g. `(name, age)`.
  - **Full-text** – word search in text (MySQL `FULLTEXT`, PostgreSQL `GIN` on a `tsvector`).
  - **Vector** (pgvector) – `HNSW` or `IVFFlat` for fast nearest-neighbour search on embeddings.
- **Cost:** extra disk space and slower `INSERT` / `UPDATE` / `DELETE`, so don't index every column.

```sql
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_name_age ON users(name, age);   -- composite

-- pgvector: index on an embedding column for cosine distance
CREATE INDEX idx_docs_embedding ON documents USING hnsw (embedding vector_cosine_ops);
```

In short: an index trades some write speed and disk for much faster reads.

---

##### 5. A query uses three columns. Do you just add indexes to them, or what is your first step?

*(Asked 1×: Senior Node.js round (YT))*

==> No. My first step is to **run `EXPLAIN`** and understand the query.
1. Check the plan – is an index already used? How many rows are scanned?
2. See **how** each column is used: equality (`=`), range (`>`, `BETWEEN`), or `ORDER BY`, and how
   **selective** it is (many distinct values or few).
3. Usually **one composite index** beats three single-column ones. Order: **equality columns
   first, range column last** (columns after a range column in the index can't be used to
   narrow the search).
4. Check existing indexes to avoid duplicates (MySQL `SHOW INDEX FROM users;`, PostgreSQL
   `\d users`) – every index slows down writes.
5. Run `EXPLAIN` again to confirm the improvement.

```sql
SELECT * FROM users WHERE city = 'Pune' AND status = 'active' AND age > 25;

-- one composite index: equality first, range last
CREATE INDEX idx_city_status_age ON users(city, status, age);
```

In short: EXPLAIN first, then usually one well-ordered composite index.

---

##### 6. id is the primary key but you search by name or age. Will the primary index help?

*(Asked 1×: Senior Node.js round (YT))*

==> **No.** The primary key index is sorted by `id`, so it only helps lookups on `id`.
- `WHERE name = 'Ravi'` → **full table scan** unless `name` has its own index.
- Add a **secondary index** on the column you search (`name`, `age`, or a composite).
```sql
CREATE INDEX idx_users_name ON users(name);
EXPLAIN SELECT * FROM users WHERE name = 'Ravi';
-- before: MySQL type = ALL / PostgreSQL Seq Scan (full table scan)
-- after:  MySQL type = ref, key = idx_users_name / PostgreSQL Index Scan using idx_users_name
```

In short: an index only helps the columns it is built on.

---

##### 7. How do you calculate query cost?

*(Asked 1×: Deloitte)*

==> You don't calculate it by hand – the **query optimizer estimates** it from rows to read,
index use, disk I/O, CPU, joins and sorting. You read the number from `EXPLAIN`:
- **PostgreSQL** – every plan step shows `cost=startup..total`; the top line is the whole query.
- **MySQL** – `EXPLAIN FORMAT=JSON` shows `query_cost`; `EXPLAIN ANALYZE` (MySQL 8.0.18+) shows
  `cost` per step.
- **`EXPLAIN ANALYZE`** → estimated cost plus **actual** time and rows (both databases).
- The cost is a relative number – lower is cheaper. Use it to **compare** two versions of a query.

```sql
EXPLAIN SELECT * FROM orders WHERE customer_id = 42;
-- PostgreSQL: Index Scan using idx_orders_customer on orders (cost=0.29..8.31 rows=1 ...)
-- MySQL (FORMAT=JSON): "query_cost": "0.35"
```

In short: the optimizer gives the cost; EXPLAIN shows it so you can compare queries.

---

##### 8. What is the query execution plan?

*(Asked 1×: Senior Node.js round (YT))*

==> The **execution plan** is the step-by-step route the database picks to run your query: which
table first, which index, how to join, and how many rows it expects.
- See it with `EXPLAIN <query>` (or `EXPLAIN ANALYZE` for real timings).
- What to look for:

```text
+------------------+-------------------------------------+-------------------------------------+
| What             | MySQL                               | PostgreSQL                          |
+==================+=====================================+=====================================+
| Full table scan  | type = ALL (bad)                    | Seq Scan (bad on big tables)        |
+------------------+-------------------------------------+-------------------------------------+
| Index used       | type = ref / range / const,         | Index Scan / Bitmap Index Scan      |
|                  | key = index name                    | using index name                    |
+------------------+-------------------------------------+-------------------------------------+
| Rows             | rows = estimated rows to read       | rows = estimated rows               |
+------------------+-------------------------------------+-------------------------------------+
| Extra work       | Using filesort, Using temporary     | Sort, Hash nodes                    |
+------------------+-------------------------------------+-------------------------------------+
| Best case        | Using index (covering index)        | Index Only Scan                     |
+------------------+-------------------------------------+-------------------------------------+
```

```sql
EXPLAIN SELECT name FROM users WHERE email = 'a@b.com';
-- MySQL:      type = ref, key = idx_users_email, rows = 1
-- PostgreSQL: Index Scan using idx_users_email on users (rows=1)
```

In short: the plan tells you whether the database uses an index or scans everything.

---

##### 9. What is the difference between SQL and NoSQL?

*(Asked 1×: Algoworks)*

==>
```text
+--------------+------------------------------------+------------------------------------+
|              | SQL (MySQL, PostgreSQL)            | NoSQL                              |
+==============+====================================+====================================+
| Data shape   | Tables, rows, fixed schema         | Documents, key-value, graph;       |
|              |                                    | flexible schema                    |
+--------------+------------------------------------+------------------------------------+
| Relations    | JOINs, foreign keys                | Embed data; few or no joins        |
+--------------+------------------------------------+------------------------------------+
| Transactions | Strong ACID                        | Often eventual consistency         |
+--------------+------------------------------------+------------------------------------+
| Query        | SQL language                       | DB-specific API                    |
+--------------+------------------------------------+------------------------------------+
| Scaling      | Mostly vertical; read replicas     | Built for horizontal scaling       |
|              |                                    | (sharding)                         |
+--------------+------------------------------------+------------------------------------+
```

Same data, two shapes:

```sql
-- SQL: two tables + JOIN
SELECT u.name, o.total FROM users u JOIN orders o ON o.user_id = u.id;
```

```js
// NoSQL (document database): one document with orders embedded
{ id: 1, name: 'Ravi', orders: [{ total: 500 }, { total: 250 }] }
```

In short: SQL = structure and consistency; NoSQL = flexibility and easy scale-out.

---

##### 10. How do you do horizontal scaling in a database?

*(Asked 1×: TechM)*

==> Horizontal scaling = add **more database servers** instead of a bigger one.
- **Read replicas** – one **primary** takes writes, **replicas** copy it and serve reads. Good
  when reads ≫ writes. Replicas can lag a little behind.
  - MySQL: replicas copy the primary's **binary log (binlog)**.
  - PostgreSQL: **streaming replication** sends the primary's **WAL** to the replicas.
- **Sharding** – split rows across servers by a **shard key** (e.g. `user_id % 4` decides the
  server). Each shard holds part of the data, so writes scale too. MySQL and PostgreSQL don't
  shard automatically, so the app (or a routing layer) picks the right server.

In short: replicas scale reads, sharding scales reads and writes.

---

##### 11. Delete duplicate records from a table

*(Asked 1×: Interview, no company)*

==> Keep one row per duplicate group (the smallest `id`) and delete the rest.

Sample data:

```text
+----+-------------+
| id | email       |
+====+=============+
| 1  | a@x.com     |
| 2  | b@x.com     |
| 3  | a@x.com     |   <- duplicate, delete
+----+-------------+
```

```sql
-- 1) find duplicates first
SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;
-- a@x.com | 2

-- 2) number the rows in each email group and delete all but the first
DELETE FROM users
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
    FROM users
  ) t
  WHERE rn > 1
);                           -- deletes id 3, keeps id 1
```

This works in **MySQL 8+** and **PostgreSQL**. The extra `SELECT id FROM (...) t` wrapper is
needed in MySQL, because MySQL doesn't let you select directly from the table you are deleting
from.

In short: find with GROUP BY + HAVING, then delete every row except the first in each group.

---

##### 12. Write a stored procedure

*(Asked 1×: Interview, no company)*

==> A **stored procedure** is named SQL code saved **inside the database**. You run it with `CALL`.
It can take **IN**, **OUT** and **INOUT** parameters.

**MySQL:**

```sql
DELIMITER //   -- so the ; inside the body doesn't end the CREATE statement

CREATE PROCEDURE GetOrdersByCustomer(IN p_customer_id INT, OUT p_total DECIMAL(10,2))
BEGIN
  SELECT id, amount, created_at
  FROM orders
  WHERE customer_id = p_customer_id;

  SELECT COALESCE(SUM(amount), 0) INTO p_total
  FROM orders
  WHERE customer_id = p_customer_id;
END //

DELIMITER ;

CALL GetOrdersByCustomer(42, @total);   -- returns the customer's orders
SELECT @total;                          -- e.g. 1250.00
```

**PostgreSQL** (procedures from version 11; the body is written in PL/pgSQL):

```sql
CREATE PROCEDURE get_customer_total(IN p_customer_id INT, INOUT p_total NUMERIC)
LANGUAGE plpgsql
AS $$
BEGIN
  SELECT COALESCE(SUM(amount), 0) INTO p_total
  FROM orders
  WHERE customer_id = p_customer_id;
END;
$$;

CALL get_customer_total(42, NULL);      -- p_total = 1250.00
```

In short: saved, parameterised SQL you run with CALL.

---

##### 13. Why do we use Redis?

*(Asked 1×: EarlyCoder 5-yr Node (YT))*

==> **Redis** is an **in-memory key-value store** – data lives in RAM, so reads/writes take well
under a millisecond.

Common uses:
- **Caching** DB/API results to take load off the main database.
- **Sessions**, refresh tokens, token blacklist (with **TTL** so keys expire on their own).
- **Rate limiting** – counters shared by all app servers (`INCR` + `EXPIRE`).
- **Pub/Sub** and **queues**, **leaderboards** with sorted sets.

```js
const { createClient } = require('redis');
const redis = createClient();
await redis.connect();

async function getUser(id) {
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached);              // cache hit – no DB call

  const user = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  await redis.set(`user:${id}`, JSON.stringify(user), { EX: 3600 }); // expire in 1 hour
  return user;
}
```

In short: Redis = super-fast shared memory for caching, sessions, rate limits and queues.

---

## More questions from revision PDFs (not yet asked in a real interview)

Ordered by topic priority: questions from the most-asked topics come first.

---

##### 14. What is the N+1 query problem and how do you fix it?

*(Not asked in a real interview yet · From: Gaurav Sharma Node.js notes PDF)*

==> You run **1 query** to get a list, then **1 more query for each item**. 100 posts = 101
queries – slow because of all the round trips.
- Very common with ORMs, when related data is loaded inside a loop.

```js
// N+1: 1 query for posts + 1 query per post
const posts = await db.query('SELECT * FROM posts');
for (const p of posts) {
  p.author = await db.query('SELECT * FROM users WHERE id = ?', [p.user_id]);
}
```

Fixes:
1. **Eager loading / JOIN** – load posts and authors in one query with a `JOIN`.
2. **Batch** – collect the ids, run one `WHERE id IN (...)`, then map results back.

```sql
-- what the fix runs instead of 101 queries
SELECT p.*, u.name FROM posts p JOIN users u ON u.id = p.user_id;
```

In short: replace many small queries with one JOIN or one batched IN query.

---

##### 15. What is lazy loading and eager loading? What is the difference?

*(Not asked in a real interview yet)*

==> Both are ways to load **related data**, for example a user's posts.
- **Lazy loading** – related data is loaded **only when you access it**.
- **Eager loading** – related data is loaded **in advance**, together with the main data.

```text
+--------------------------------------+--------------------------------------+
| Lazy Loading                         | Eager Loading                        |
+======================================+======================================+
| Loads related data when accessed     | Loads related data in advance        |
+--------------------------------------+--------------------------------------+
| Data is fetched on demand            | Data is fetched beforehand           |
+--------------------------------------+--------------------------------------+
| Can cause N+1 queries                | Helps prevent N+1 queries            |
+--------------------------------------+--------------------------------------+
| Useful when related data may not     | Useful when related data is          |
| be needed                            | definitely needed                    |
+--------------------------------------+--------------------------------------+
| Example: $user->posts                | Example: User::with('posts')->get()  |
+--------------------------------------+--------------------------------------+
```

```php
// Lazy loading: 1 query for users + 1 query per user for posts (N+1)
$users = User::all();
foreach ($users as $user) {
    echo $user->posts->count();
}

// Eager loading: 2 queries in total, whatever the number of users
$users = User::with('posts')->get();
foreach ($users as $user) {
    echo $user->posts->count();
}
```

**Easy way to remember:**
- **Lazy loading:** "I need the data now, so fetch it now."
- **Eager loading:** "I know I'll need the data, so fetch it beforehand."

**Interview answer:**

"Lazy loading fetches related data only when we access it, whereas eager loading fetches related
data in advance. Lazy loading can cause the N+1 Query problem when used inside loops. In Laravel,
we use with() for eager loading to reduce unnecessary database queries."

---

##### 16. Redis vs in-memory cache; what is the cache-aside pattern and cache invalidation?

*(Not asked in a real interview yet · From: Gaurav Sharma Node.js notes PDF, Ajeet Yadav Node.js revision PDF)*

==> Both keep hot data in RAM so you hit the database less. The difference is **where** that
memory lives.

```text
+-----------------------+------------------------------------+------------------------------------+
| Point                 | In-memory                          | Redis                              |
+=======================+====================================+====================================+
| Where                 | Inside the app process             | Separate server                    |
+-----------------------+------------------------------------+------------------------------------+
| Speed                 | Fastest (no network)               | Very fast (small network hop)      |
+-----------------------+------------------------------------+------------------------------------+
| Shared across servers | No - each instance has its own     | Yes - all instances share it       |
+-----------------------+------------------------------------+------------------------------------+
| Survives restart      | No                                 | Can (RDB / AOF persistence)        |
+-----------------------+------------------------------------+------------------------------------+
| Extras                | None                               | TTL, data structures, pub/sub      |
+-----------------------+------------------------------------+------------------------------------+
```

**Cache-aside** (lazy loading) – the app manages the cache:
1. Read from cache.
2. **Hit** → return it.
3. **Miss** → read from DB, save to cache with a **TTL**, return it.

```js
async function getUser(id) {
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached);                     // hit

  const user = await db.query('SELECT * FROM users WHERE id = ?', [id]); // miss -> DB
  await redis.set(`user:${id}`, JSON.stringify(user), { EX: 300 }); // 5 min TTL
  return user;
}
```

**Cache invalidation** (keep cache in sync with DB):
- **TTL** – stale data expires on its own.
- **Delete on write** – on update/delete, remove the key (`await redis.del('user:1')`) so the next
  read reloads fresh data.

In short: in-memory for one instance, Redis for many; cache-aside = cache → else DB → fill cache;
invalidate with TTL plus delete-on-write.

======================================================================================================================================

## What to study first

```
SQL vs NoSQL                     (know when MySQL / PostgreSQL fit)
   ↓
Indexing                         (the #1 tool for speed; HNSW / IVFFlat for pgvector)
   ↓
Query execution plan & cost      (EXPLAIN shows if indexes are used)
   ↓
Query optimization               (find slow queries and fix them)
   ↓
Writing SQL                      (duplicates, stored procedures)
   ↓
Redis                            (caching in front of the database)
   ↓
Scaling, replication & partitioning
```

Indexing and the execution plan are the foundation: almost every "slow query" answer is "run
EXPLAIN, then fix the index".
Query optimization builds on both. Redis caching and horizontal scaling are the next step when one well-tuned
database is not enough.
