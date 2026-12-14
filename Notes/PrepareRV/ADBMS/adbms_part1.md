# ADB503MJ — Advanced DBMS | Part 1
> Unit 1: Relational Model & Advanced SQL | Unit 2: PL/SQL & Database Security
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 1 — Relational Model and Advanced SQL

## 1.1 Relational Algebra — The Math Behind SQL

Relational algebra = formal language to query relational data. SQL is built on top of it.

### Core Operators:

**Selection σ (sigma)** — filter ROWS (like WHERE in SQL)
```
σ_condition(Relation)
σ_salary > 50000(Employee)   → rows where salary > 50000
```

**Projection π (pi)** — pick COLUMNS (like SELECT in SQL)
```
π_name, salary(Employee)     → only name and salary columns
```

**Rename ρ (rho)** — rename relation or attributes
```
ρ_Emp(Employee)              → rename Employee to Emp
```

**Union ∪, Intersection ∩, Difference −** — set operations (relations must be union-compatible)
```
R ∪ S   → all rows from R and S (no duplicates)
R ∩ S   → rows in both R and S
R − S   → rows in R but not in S
```

**Cartesian Product ×** — combine every row of R with every row of S
```
R × S   → |R| × |S| rows
```

### Join Types (Most Important):

```
Natural Join ⋈         → join on common attribute, no duplicate columns
                          σ_condition(R × S) + project common col once

Inner Join             → only matching rows from both tables

Left Outer Join ⟕      → all rows from LEFT + matching from right (NULL for no match)
Right Outer Join ⟖     → all rows from RIGHT + matching from left
Full Outer Join ⟗      → all rows from both, NULL where no match

Semi Join ⋉            → rows from R that have a match in S (only R columns)
Division ÷             → "for all" queries — find items related to ALL in another set
                          R ÷ S = tuples in R that match every tuple in S
```

**Division example:**
```
Students(sid, cid): who has taken courses?
Courses(cid): {C1, C2}
Students ÷ Courses → students who took ALL courses (C1 AND C2)
```

---

## 1.2 Relational Calculus

Declarative — describes WHAT, not HOW.

**Tuple Relational Calculus (TRC):**
```
{t | P(t)}   → set of tuples t where predicate P holds
{t | t ∈ Employee ∧ t.salary > 50000}   → like SELECT * WHERE salary > 50000
```

**Domain Relational Calculus (DRC):**
```
{<x1,x2,...> | P(x1,x2,...)}   → uses domain variables (column values)
{<n,s> | <n,s> ∈ Employee ∧ s > 50000}
```

Both are equivalent in power to relational algebra (Codd's theorem).

---

## 1.3 Normalization — Quick Recap

| Normal Form | Condition |
|-------------|-----------|
| 1NF | Atomic values, no repeating groups |
| 2NF | 1NF + no partial dependency (non-key attr depends on WHOLE PK) |
| 3NF | 2NF + no transitive dependency (non-key → non-key) |
| BCNF | Every determinant is a candidate key |

**Functional Dependency (FD):** X → Y means knowing X determines Y.
**Decompose** tables to remove anomalies: insertion, deletion, update anomalies.

---

## 1.4 SQL DDL — Structure Commands

```sql
-- CREATE TABLE
CREATE TABLE Employee (
    emp_id    INT PRIMARY KEY,
    name      VARCHAR(100) NOT NULL,
    dept_id   INT,
    salary    DECIMAL(10,2) DEFAULT 0,
    hire_date DATE,
    FOREIGN KEY (dept_id) REFERENCES Department(dept_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- ALTER TABLE
ALTER TABLE Employee ADD COLUMN email VARCHAR(100);
ALTER TABLE Employee MODIFY COLUMN salary DECIMAL(12,2);
ALTER TABLE Employee DROP COLUMN email;
ALTER TABLE Employee RENAME COLUMN name TO full_name;

-- DROP vs TRUNCATE vs DELETE
DROP TABLE Employee;         -- removes table structure + data permanently
TRUNCATE TABLE Employee;     -- removes all data, keeps structure, faster, no WHERE
DELETE FROM Employee;        -- removes rows, can use WHERE, logged, rollback-able

-- CREATE INDEX
CREATE INDEX idx_salary ON Employee(salary);            -- B-tree (default)
CREATE UNIQUE INDEX idx_email ON Employee(email);
CREATE INDEX idx_dept_sal ON Employee(dept_id, salary); -- composite index
```

---

## 1.5 Advanced SQL — DML Queries

```sql
-- Full SELECT syntax (order matters):
SELECT [DISTINCT] columns
FROM   table
[JOIN  other_table ON condition]
[WHERE condition]
[GROUP BY columns]
[HAVING group_condition]
[ORDER BY columns [ASC|DESC]]
[LIMIT n];
```

### Joins in SQL:
```sql
-- INNER JOIN — only matching rows
SELECT e.name, d.dept_name
FROM Employee e
INNER JOIN Department d ON e.dept_id = d.dept_id;

-- LEFT JOIN — all employees, even with no department
SELECT e.name, d.dept_name
FROM Employee e
LEFT JOIN Department d ON e.dept_id = d.dept_id;

-- SELF JOIN — employee and their manager
SELECT e.name AS Employee, m.name AS Manager
FROM Employee e
LEFT JOIN Employee m ON e.manager_id = m.emp_id;

-- CROSS JOIN — all combinations
SELECT e.name, p.project_name
FROM Employee e CROSS JOIN Project p;
```

### Aggregate Functions + GROUP BY + HAVING:
```sql
SELECT dept_id,
       COUNT(*)          AS total_emp,
       AVG(salary)       AS avg_salary,
       MAX(salary)       AS max_sal,
       MIN(salary)       AS min_sal,
       SUM(salary)       AS total_payroll
FROM Employee
WHERE hire_date > '2020-01-01'       -- filters ROWS before grouping
GROUP BY dept_id
HAVING AVG(salary) > 60000           -- filters GROUPS after grouping
ORDER BY avg_salary DESC;

-- WHERE vs HAVING:
-- WHERE  → filters individual rows (before GROUP BY)
-- HAVING → filters groups (after GROUP BY, can use aggregates)
```

### Nested / Subqueries:
```sql
-- Non-correlated subquery (inner runs once)
SELECT name FROM Employee
WHERE salary > (SELECT AVG(salary) FROM Employee);

-- Correlated subquery (inner runs for EACH outer row — slower)
SELECT name, salary
FROM Employee e1
WHERE salary > (
    SELECT AVG(salary)
    FROM Employee e2
    WHERE e2.dept_id = e1.dept_id   -- references outer query
);

-- EXISTS (true if subquery returns any row)
SELECT name FROM Employee e
WHERE EXISTS (
    SELECT 1 FROM Manager m WHERE m.emp_id = e.emp_id
);

-- NOT EXISTS
SELECT name FROM Employee e
WHERE NOT EXISTS (
    SELECT 1 FROM Leaves l WHERE l.emp_id = e.emp_id
);

-- ANY / ALL
SELECT name FROM Employee
WHERE salary > ANY (SELECT salary FROM Manager);  -- greater than at least one
WHERE salary > ALL (SELECT salary FROM Manager);  -- greater than every one
```

---

## 1.6 Views

```sql
-- Virtual View — stored query, not data
CREATE VIEW HighSalaryEmp AS
SELECT emp_id, name, salary
FROM Employee
WHERE salary > 70000;

-- Use view like a table
SELECT * FROM HighSalaryEmp;

-- Updatable view (simple views only — single table, no GROUP BY, no DISTINCT)
UPDATE HighSalaryEmp SET salary = 75000 WHERE emp_id = 5;

-- Materialized View — stores actual data, faster reads, needs refresh
CREATE MATERIALIZED VIEW DeptSummary AS
SELECT dept_id, COUNT(*) as cnt, AVG(salary) as avg_sal
FROM Employee GROUP BY dept_id;

REFRESH MATERIALIZED VIEW DeptSummary;  -- update stored data

-- Drop view
DROP VIEW HighSalaryEmp;
```

| Feature | Virtual View | Materialized View |
|---------|-------------|-------------------|
| Data stored | No | Yes |
| Query speed | Slower (re-runs) | Faster |
| Always up to date | Yes | No (needs refresh) |
| Use case | Simplify queries, security | Reporting, aggregations |

---

## 1.7 Indexes

```sql
-- B-tree index (default) — good for range queries, =, <, >, BETWEEN
CREATE INDEX idx_name ON Employee(name);

-- Bitmap index — good for low-cardinality columns (gender, status)
-- Used in data warehouses (Oracle specific)
CREATE BITMAP INDEX idx_gender ON Employee(gender);

-- Clustered index — data rows physically sorted by index key
-- Primary key is usually clustered (one per table)

-- Composite index — index on multiple columns
CREATE INDEX idx_dept_sal ON Employee(dept_id, salary);
-- Useful for: WHERE dept_id=5 AND salary>50000
-- NOT useful for: WHERE salary>50000 (doesn't use leftmost col)

-- Check if index is used:
EXPLAIN SELECT * FROM Employee WHERE salary > 70000;
```

**When NOT to index:** Small tables, columns with many NULLs, columns rarely queried, columns updated very frequently (index has maintenance cost).

---

### Questions — Unit 1

**Q1.** Write Relational Algebra for:
- All employees in department 10 with salary > 50000
- Names of employees who work in ALL projects (use Division)
- Employees who have no manager (use set difference)

**Q2.** Write SQL for:
- Find the 2nd highest salary in Employee table (without LIMIT)
- Find employees whose salary is above their department's average
- Find departments where more than 5 employees earn above 60000

**Q3.** What is the difference between WHERE and HAVING? Write a query that uses both. Can HAVING be used without GROUP BY?

**Q4.** A table `Orders(order_id, customer_id, product_id, qty)` and `Products(product_id, price)`. Write a correlated subquery to find all orders where qty is above the average qty for that product.

**Q5.** Differentiate: Virtual View vs Materialized View. When would you use each? Can all views be updated?

**Q6.** Explain B-tree vs Bitmap index. For a column `gender` with values M/F, which index type is better and why? What is a composite index and what is the leftmost prefix rule?

**Q7.** What is the difference between DROP, DELETE, and TRUNCATE? In which case can you rollback?

---

# UNIT 2 — PL/SQL and Database Security

## 2.1 PL/SQL Block Structure

PL/SQL = Procedural Language extension to SQL. Allows loops, conditions, exception handling inside the DB.

```sql
-- Basic Block Structure
DECLARE
    -- variable declarations (optional)
    v_name    VARCHAR2(100);
    v_salary  NUMBER := 0;
    v_count   NUMBER DEFAULT 0;
    c_rate    CONSTANT NUMBER := 0.1;   -- constant

BEGIN
    -- executable statements (required)
    SELECT name, salary INTO v_name, v_salary
    FROM Employee WHERE emp_id = 101;

    IF v_salary > 50000 THEN
        v_salary := v_salary * (1 + c_rate);
    ELSIF v_salary > 30000 THEN
        v_salary := v_salary * 1.05;
    ELSE
        v_salary := v_salary * 1.02;
    END IF;

    UPDATE Employee SET salary = v_salary WHERE emp_id = 101;
    DBMS_OUTPUT.PUT_LINE('Updated: ' || v_name);

EXCEPTION
    -- exception handling (optional)
    WHEN NO_DATA_FOUND THEN
        DBMS_OUTPUT.PUT_LINE('Employee not found');
    WHEN TOO_MANY_ROWS THEN
        DBMS_OUTPUT.PUT_LINE('Multiple rows returned');
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error: ' || SQLERRM);
END;
/
```

### Loops in PL/SQL:
```sql
-- Basic loop
LOOP
    EXIT WHEN counter > 10;
    counter := counter + 1;
END LOOP;

-- WHILE loop
WHILE counter <= 10 LOOP
    counter := counter + 1;
END LOOP;

-- FOR loop
FOR i IN 1..10 LOOP
    DBMS_OUTPUT.PUT_LINE(i);
END LOOP;

-- Reverse FOR
FOR i IN REVERSE 10..1 LOOP
    DBMS_OUTPUT.PUT_LINE(i);
END LOOP;
```

---

## 2.2 Cursors

**Cursor** = pointer to the result set of a SELECT query. Needed when query returns multiple rows.

```sql
-- Implicit Cursor (automatically created for DML + single-row SELECT)
BEGIN
    UPDATE Employee SET salary = salary * 1.1 WHERE dept_id = 10;
    DBMS_OUTPUT.PUT_LINE('Rows updated: ' || SQL%ROWCOUNT);
    -- SQL%FOUND, SQL%NOTFOUND, SQL%ROWCOUNT are implicit cursor attributes
END;

-- Explicit Cursor (manual, for multi-row SELECT)
DECLARE
    CURSOR emp_cur IS
        SELECT emp_id, name, salary FROM Employee WHERE dept_id = 10;

    v_emp  emp_cur%ROWTYPE;   -- %ROWTYPE: record matching cursor row structure
BEGIN
    OPEN emp_cur;
    LOOP
        FETCH emp_cur INTO v_emp;
        EXIT WHEN emp_cur%NOTFOUND;
        DBMS_OUTPUT.PUT_LINE(v_emp.name || ': ' || v_emp.salary);
    END LOOP;
    CLOSE emp_cur;
END;

-- Cursor FOR loop (cleaner — auto open/fetch/close)
BEGIN
    FOR rec IN (SELECT name, salary FROM Employee WHERE dept_id = 10) LOOP
        DBMS_OUTPUT.PUT_LINE(rec.name || ': ' || rec.salary);
    END LOOP;
END;
```

**%TYPE** — variable matches datatype of a column:
```sql
v_salary  Employee.salary%TYPE;   -- same type as Employee.salary column
```

**%ROWTYPE** — record matching all columns of a table/cursor:
```sql
v_emp  Employee%ROWTYPE;          -- fields: v_emp.emp_id, v_emp.name, etc.
```

---

## 2.3 Stored Procedures and Functions

```sql
-- Stored Procedure — does not return value directly
CREATE OR REPLACE PROCEDURE give_raise(
    p_emp_id  IN  Employee.emp_id%TYPE,
    p_percent IN  NUMBER,
    p_new_sal OUT Employee.salary%TYPE    -- OUT parameter
)
AS
    v_salary Employee.salary%TYPE;
BEGIN
    SELECT salary INTO v_salary FROM Employee WHERE emp_id = p_emp_id;
    p_new_sal := v_salary * (1 + p_percent/100);
    UPDATE Employee SET salary = p_new_sal WHERE emp_id = p_emp_id;
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20001, 'Employee not found');
END give_raise;
/

-- Execute procedure
DECLARE
    v_new_sal NUMBER;
BEGIN
    give_raise(101, 10, v_new_sal);
    DBMS_OUTPUT.PUT_LINE('New salary: ' || v_new_sal);
END;

-- Function — MUST return a value, can be used in SQL
CREATE OR REPLACE FUNCTION get_annual_salary(p_emp_id IN NUMBER)
RETURN NUMBER
AS
    v_sal NUMBER;
BEGIN
    SELECT salary * 12 INTO v_sal FROM Employee WHERE emp_id = p_emp_id;
    RETURN v_sal;
END;

-- Use in SQL query
SELECT name, get_annual_salary(emp_id) AS annual_sal FROM Employee;
```

**IN / OUT / IN OUT parameters:**
| Mode | Direction | Can read? | Can write? |
|------|-----------|-----------|-----------|
| IN | Caller → Procedure | Yes | No |
| OUT | Procedure → Caller | No | Yes |
| IN OUT | Both ways | Yes | Yes |

---

## 2.4 Triggers

**Trigger** = code that automatically runs BEFORE or AFTER a DML event (INSERT/UPDATE/DELETE) or DDL event.

```sql
-- Row-level trigger (fires for EACH affected row — :NEW and :OLD available)
CREATE OR REPLACE TRIGGER trg_salary_audit
AFTER UPDATE OF salary ON Employee
FOR EACH ROW                            -- row-level
BEGIN
    INSERT INTO Salary_Audit(emp_id, old_sal, new_sal, changed_on)
    VALUES (:OLD.emp_id, :OLD.salary, :NEW.salary, SYSDATE);
END;

-- Statement-level trigger (fires ONCE per DML statement — no :NEW/:OLD)
CREATE OR REPLACE TRIGGER trg_prevent_weekend_insert
BEFORE INSERT ON Employee
BEGIN
    IF TO_CHAR(SYSDATE, 'DY') IN ('SAT', 'SUN') THEN
        RAISE_APPLICATION_ERROR(-20002, 'No inserts on weekends!');
    END IF;
END;

-- INSTEAD OF trigger (on views — allows DML on non-updatable views)
CREATE OR REPLACE TRIGGER trg_instead_insert
INSTEAD OF INSERT ON EmployeeView
FOR EACH ROW
BEGIN
    INSERT INTO Employee(emp_id, name) VALUES (:NEW.emp_id, :NEW.name);
END;

-- DDL trigger (on schema events)
CREATE OR REPLACE TRIGGER trg_ddl_log
AFTER CREATE OR DROP ON SCHEMA
BEGIN
    INSERT INTO DDL_Log VALUES (ORA_SYSEVENT, ORA_DICT_OBJ_NAME, SYSDATE);
END;
```

| Feature | Row-Level | Statement-Level |
|---------|-----------|-----------------|
| Fires | Per row | Once per DML |
| :NEW / :OLD | Available | Not available |
| Use case | Audit, validation per row | Logging, restriction |

---

## 2.5 Packages

Group related procedures, functions, cursors, variables together.

```sql
-- Package Specification (public interface)
CREATE OR REPLACE PACKAGE emp_pkg AS
    PROCEDURE hire(p_name VARCHAR2, p_sal NUMBER);
    FUNCTION  get_sal(p_id NUMBER) RETURN NUMBER;
END emp_pkg;

-- Package Body (implementation)
CREATE OR REPLACE PACKAGE BODY emp_pkg AS
    PROCEDURE hire(p_name VARCHAR2, p_sal NUMBER) IS
    BEGIN
        INSERT INTO Employee(name, salary) VALUES(p_name, p_sal);
    END;

    FUNCTION get_sal(p_id NUMBER) RETURN NUMBER IS
        v_sal NUMBER;
    BEGIN
        SELECT salary INTO v_sal FROM Employee WHERE emp_id = p_id;
        RETURN v_sal;
    END;
END emp_pkg;

-- Usage
EXEC emp_pkg.hire('Kishor', 60000);
SELECT emp_pkg.get_sal(101) FROM DUAL;
```

---

## 2.6 Database Security

```sql
-- Create user
CREATE USER kishor IDENTIFIED BY password123;

-- Grant privileges
GRANT CREATE SESSION TO kishor;              -- allow login
GRANT SELECT, INSERT ON Employee TO kishor;  -- object privilege
GRANT ALL PRIVILEGES ON Employee TO kishor;  -- all on a table

-- Roles (group privileges)
CREATE ROLE manager_role;
GRANT SELECT, UPDATE ON Employee TO manager_role;
GRANT manager_role TO kishor;               -- assign role to user

-- Revoke
REVOKE INSERT ON Employee FROM kishor;
REVOKE manager_role FROM kishor;

-- WITH GRANT OPTION — allows user to pass their privilege to others
GRANT SELECT ON Employee TO kishor WITH GRANT OPTION;

-- Row Level Security (RLS) — users see only their own rows
-- (Oracle calls it Virtual Private Database - VPD)
-- PostgreSQL: Row Security Policies
CREATE POLICY emp_policy ON Employee
    FOR SELECT
    USING (dept_id = current_setting('app.user_dept')::INT);

ALTER TABLE Employee ENABLE ROW LEVEL SECURITY;
```

**System vs Object Privileges:**
- System: `CREATE TABLE`, `CREATE SESSION`, `CREATE USER` — DB-wide
- Object: `SELECT ON table`, `EXECUTE ON procedure` — specific object

---

### Questions — Unit 2

**Q1.** Write a PL/SQL block that:
- Accepts an employee ID
- Checks if salary < 30000, gives 15% raise; between 30000-60000, gives 10%; else 5%
- Handles NO_DATA_FOUND exception

**Q2.** What is a cursor? Write PL/SQL using an explicit cursor to print names and salaries of all employees in department 20, with total count at the end. Use `%ROWTYPE`.

**Q3.** Difference between stored procedure and function. Write a function `calc_tax(salary)` that returns income tax. Can a function have DML inside it?

**Q4.** Write a BEFORE INSERT trigger on `Employee` that:
- Automatically sets `hire_date` to SYSDATE if NULL
- Prevents salary from being set below 10000

**Q5.** What is the difference between row-level and statement-level triggers? Can `:NEW` and `:OLD` be used in statement-level triggers? What is INSTEAD OF trigger used for?

**Q6.** Explain GRANT and REVOKE with examples. What is the difference between `GRANT WITH GRANT OPTION` and normal GRANT? What is Row Level Security?

---

## Quick SQL Reference

```sql
-- Top N records
SELECT * FROM Employee ORDER BY salary DESC LIMIT 5;        -- MySQL/PostgreSQL
SELECT * FROM Employee ORDER BY salary DESC FETCH FIRST 5 ROWS ONLY;  -- Oracle

-- nth highest salary
SELECT DISTINCT salary FROM Employee
ORDER BY salary DESC LIMIT 1 OFFSET (n-1);

-- Duplicate rows
SELECT name, COUNT(*) FROM Employee GROUP BY name HAVING COUNT(*) > 1;

-- Delete duplicates keeping one
DELETE FROM Employee WHERE emp_id NOT IN (
    SELECT MIN(emp_id) FROM Employee GROUP BY name, dept_id
);

-- Running total (Window function)
SELECT name, salary,
       SUM(salary) OVER (ORDER BY emp_id) AS running_total
FROM Employee;

-- RANK vs DENSE_RANK
SELECT name, salary,
       RANK()       OVER (ORDER BY salary DESC) AS rank,
       DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rank
FROM Employee;
-- RANK: 1,2,2,4 (skips 3)   DENSE_RANK: 1,2,2,3 (no skip)
```
