# SEP505MJ — Software Engineering & Project Management | Part 2
> Unit 4: Software Testing | Unit 5: Project Management
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 4 — Software Testing

## 4.1 Why Testing?

**Testing objective:** Find defects before software reaches the user.
**Key principle (Dijkstra):** "Testing can show the presence of bugs, never their absence."

**7 Testing Principles:**
1. Testing shows presence of defects (not absence)
2. Exhaustive testing is impossible
3. Early testing saves cost
4. Defect clustering (80% bugs in 20% modules — Pareto)
5. Pesticide paradox — same tests stop finding new bugs, so update tests
6. Testing is context dependent
7. Absence-of-errors fallacy — bug-free software can still fail (wrong requirements)

---

## 4.2 Testing Levels

```
         [Acceptance Testing]    ← Does it meet client needs?
              [System Testing]   ← Does the full system work?
         [Integration Testing]   ← Do modules work together?
    [Unit Testing]               ← Does each module work alone?
```

| Level | Who Tests | What is Tested | Tools |
|-------|-----------|---------------|-------|
| **Unit** | Developer | Individual functions/classes | JUnit, pytest |
| **Integration** | Dev/QA | Interaction between modules | — |
| **System** | QA Team | Full system end-to-end | Selenium |
| **Acceptance (UAT)** | Client/End User | Meets business requirements | — |

### Integration Testing Strategies:
| Strategy | Approach | Needs |
|----------|----------|-------|
| **Top-Down** | Test from top module, use **stubs** for lower modules | Stubs (dummy lower modules) |
| **Bottom-Up** | Test from bottom module, use **drivers** for upper modules | Drivers (dummy callers) |
| **Big Bang** | Integrate all at once, then test | None — but hard to isolate defects |

**Stub:** dummy module replacing a not-yet-ready lower module
**Driver:** dummy module that calls the module being tested

### Acceptance Testing Types:
- **Alpha:** Testing at developer's site by client
- **Beta:** Testing at client's site by end users
- **UAT (User Acceptance Testing):** Client formally validates against requirements

---

## 4.3 Testing Types

| Type | What it checks |
|------|---------------|
| **Functional** | Does it do what spec says? |
| **Performance** | Speed, throughput, response time under load |
| **Usability** | Is it easy to use? |
| **Security** | Vulnerabilities, unauthorized access |
| **Regression** | After a change, did existing features break? |
| **Smoke** | Basic "does it start and not crash?" — sanity check before deep testing |

---

## 4.4 Black-Box Testing Techniques

**Black-box = test without knowing internal code. Only inputs & outputs.**

### Equivalence Partitioning
Divide input into classes where behavior is same. Test one value from each class.

```
Example: Age field, valid range 18–60
Partitions:
  Invalid (too low): age < 18     → test: 10
  Valid:             18 ≤ age ≤ 60 → test: 30
  Invalid (too high): age > 60    → test: 70
```

### Boundary Value Analysis (BVA)
Bugs lurk at boundaries. Test: min, min+1, max-1, max (and min-1, max+1 for invalid).

```
Valid range: 18–60
Test values: 17, 18, 19 ... 59, 60, 61
(focus on the edges, not the middle)
```

### Decision Table
When output depends on combinations of conditions.

```
Conditions:        C1    C2    C3    C4
Logged in?          Y     Y     N     N
Has subscription?   Y     N     Y     N
Action:          Full  Limited Limited Redirect
                Access Access  Access to Login
```

### State Transition Testing
System changes state based on events. Test all valid and invalid transitions.

```
ATM States:
[Idle] —insert card→ [Card Inserted] —enter PIN→ [PIN Verified] —select→ [Dispensing]
[PIN Verified] —wrong PIN (3x)→ [Card Captured]
```

---

## 4.5 White-Box Testing Techniques

**White-box = test knowing the internal code/logic.**

### Statement Coverage
Every statement in code must be executed at least once.

```cpp
void f(int x) {
    if(x > 0)          // statement 1
        cout << "pos";  // statement 2 — only if x>0
    cout << "end";      // statement 3
}
// To cover all statements: test x=5 (covers 1,2,3) and x=-1 (covers 1,3)
```

### Branch Coverage (Decision Coverage)
Every branch (true AND false) of every decision must be executed.

```
if(x > 0) → test x=5 (true branch) AND x=-1 (false branch)
Branch coverage ⊃ Statement coverage (branch coverage is stronger)
```

### Path Testing
Every possible path through the code is tested. Most thorough but most expensive.

---

## 4.6 Cyclomatic Complexity (McCabe)

**Measures number of linearly independent paths in code.**

```
Formula:  V(G) = E - N + 2P
  E = edges in control flow graph
  N = nodes
  P = connected components (usually 1)

Shortcut:  V(G) = number of decision points + 1
           (count: if, while, for, case, &&, ||)
```

```cpp
void check(int a, int b) {       // start = 1 decision point here? No
    if(a > 0) {                   // decision 1
        if(b > 0) {               // decision 2
            cout << "both pos";
        } else {
            cout << "a pos only";
        }
    } else {
        cout << "a neg";
    }
}
// Decisions = 2 → V(G) = 2 + 1 = 3 → 3 independent paths to test
```

**Interpretation:**
- V(G) = 1-10: Simple, low risk
- V(G) = 11-20: Moderate, attention needed
- V(G) > 20: Complex, high risk — refactor

---

## 4.7 Bug Lifecycle

```
New → Assigned → Open → Fixed → Retest → Closed
                    ↓                ↓
                 Deferred         Reopened (if fix doesn't work)
                    ↓
                 Rejected (if not a real bug)
```

**Bug Report contains:** Bug ID, Title, Steps to Reproduce, Expected Result, Actual Result, Severity, Priority, Environment, Screenshots.

**Severity vs Priority:**
- **Severity:** Technical impact (Critical > Major > Minor > Trivial)
- **Priority:** Business urgency (High > Medium > Low)
- Logo misaligned = Low severity but maybe High priority (marketing says so)
- Crash in rarely-used feature = High severity, Low priority

---

### Questions — Unit 4

**Q1.** Apply Equivalence Partitioning and Boundary Value Analysis to this:
> A system accepts marks input between 0 and 100 (integers only).
> List all test cases with expected result for each.

**Q2.** Explain Top-Down vs Bottom-Up integration testing. What are stubs and drivers? Draw a module hierarchy and show which approach uses which.

**Q3.** Calculate cyclomatic complexity of this function and list all independent paths:
```
if A and B:
    do X
elif C:
    do Y
else:
    do Z
```

**Q4.** Create a Decision Table for ATM withdrawal with conditions: account has sufficient balance (Y/N) and card is valid (Y/N). Show all 4 combinations and actions.

**Q5.** What is regression testing? Why is it critical in Agile/Scrum projects where code changes every sprint? How does automation (Selenium/JUnit) help?

**Q6.** Differentiate Black-box vs White-box testing. Which technique would you use to test:
- A login form
- A sorting algorithm implementation
- A payment gateway integration

---

# UNIT 5 — Software Project Management

## 5.1 Planning & Scheduling

**Project Management = Planning + Scheduling + Tracking + Risk + Quality**

### Work Breakdown Structure (WBS)
Hierarchical decomposition of project into manageable tasks.

```
Project: E-Commerce Website
├── 1. Requirements
│   ├── 1.1 Stakeholder interviews
│   └── 1.2 SRS document
├── 2. Design
│   ├── 2.1 UI/UX design
│   └── 2.2 Database design
├── 3. Development
│   ├── 3.1 Frontend
│   └── 3.2 Backend
└── 4. Testing & Deployment
    ├── 4.1 QA testing
    └── 4.2 Production deployment
```

### Gantt Chart
Bar chart showing tasks vs time. Each bar = task duration. Overlapping bars = parallel tasks.
- Simple and visual
- Doesn't show dependencies clearly → use PERT/CPM for that

---

## 5.2 PERT & CPM — Network Diagrams

**CPM (Critical Path Method):** Deterministic task durations. Find the longest path → that's the minimum project duration.

**PERT (Program Evaluation Review Technique):** Probabilistic. 3 time estimates per task:
- **Optimistic (O)** — best case
- **Most Likely (M)** — realistic
- **Pessimistic (P)** — worst case
- **Expected Time = (O + 4M + P) / 6**

### Critical Path — MUST KNOW HOW TO FIND:
```
Example network:
A(3) → C(2) → E(4) → G(1)
A(3) → B(1) → D(5) → G(1)
       B(1) → F(3) → G(1)

Path durations:
A-C-E-G = 3+2+4+1 = 10  ← CRITICAL PATH (longest)
A-B-D-G = 3+1+5+1 = 10  ← also critical!
A-B-F-G = 3+1+3+1 = 8

Critical Path = 10 days (project can't be done in less)
Float/Slack = how much a task can delay without delaying project
  F has float = 10-8 = 2 days
```

**Float (Slack) = LS - ES = LF - EF**
- ES = Earliest Start, EF = Earliest Finish
- LS = Latest Start, LF = Latest Finish
- Critical path tasks have Float = 0

---

## 5.3 Effort Estimation — COCOMO

**COCOMO (Constructive Cost Model) by Barry Boehm**

### Basic COCOMO:
```
Effort    E = a × (KLOC)^b   [person-months]
Duration  D = c × (E)^d      [months]
```

| Project Type | a | b | c | d |
|-------------|---|---|---|---|
| Organic (small, familiar) | 2.4 | 1.05 | 2.5 | 0.38 |
| Semi-detached (medium) | 3.0 | 1.12 | 2.5 | 0.35 |
| Embedded (complex, real-time) | 3.6 | 1.20 | 2.5 | 0.32 |

**Example:**
```
Project: Organic, 32 KLOC
E = 2.4 × (32)^1.05 ≈ 2.4 × 36.7 ≈ 88 person-months
D = 2.5 × (88)^0.38 ≈ 2.5 × 5.6 ≈ 14 months
Team size = E/D = 88/14 ≈ 6 people
```

**Intermediate COCOMO** adds 15 cost drivers (product, hardware, personnel, project factors).
**Detailed COCOMO** applies cost drivers to each phase.

### Function Point Analysis:
Count complexity of:
- External Inputs, External Outputs, External Inquiries
- Internal Logical Files, External Interface Files

Each weighted by complexity (simple/average/complex). Total = Unadjusted FP → apply VAF (Value Adjustment Factor).

---

## 5.4 Risk Management

```
Risk Management Process:
Identify → Analyze → Plan Mitigation → Monitor & Control
```

| Step | Activity |
|------|---------|
| **Identify** | List all possible risks (technical, business, people, requirements) |
| **Analyze** | Assess Probability × Impact for each risk → Risk Exposure |
| **Mitigate** | Avoid / Reduce / Transfer / Accept |
| **Monitor** | Track risks throughout project life |

**Risk Mitigation Strategies:**
- **Avoid:** Change plan to eliminate risk (use proven tech instead of experimental)
- **Reduce:** Reduce probability or impact (prototype to reduce requirements risk)
- **Transfer:** Outsource or insure (buy cloud SLA, liability insurance)
- **Accept:** Acknowledge and handle when it occurs

**Risk = Probability × Impact**

---

## 5.5 Software Quality Assurance (SQA)

**SQA** = planned, systematic activities to ensure software quality throughout development.

### Quality Metrics:
- **Defect Density** = Number of defects / KLOC
- **MTBF (Mean Time Between Failures)** = reliability
- **Test Coverage** = % of code/requirements tested

### Reviews:
| Type | Formality | Who | Purpose |
|------|-----------|-----|---------|
| **Walkthrough** | Informal | Author explains to peers | Early defect detection, education |
| **Inspection (Fagan)** | Formal | Trained inspectors follow checklist | Rigorous defect detection |
| **Formal Review** | Very formal | Management included | Decision making on project |

---

## 5.6 Software Configuration Management (SCM)

**SCM = tracking and controlling changes to software.**

### Git — Key Concepts:
```
Working Directory → (git add) → Staging Area → (git commit) → Local Repo → (git push) → Remote Repo

git init          — create repo
git clone <url>   — copy remote repo
git branch <name> — create branch
git merge <name>  — merge branch
git pull          — fetch + merge from remote
git log           — see commit history
```

### SCM Activities:
| Activity | What |
|----------|------|
| **Version Control** | Track every change, who made it, when (Git) |
| **Change Management** | Formal process to approve/reject changes (CR → review → approve → implement) |
| **Build Management** | Automate compilation, testing, packaging (CI/CD pipelines) |

**Configuration Item (CI):** Any artifact under SCM control — source code, test scripts, docs, executables.

**Baseline:** Formally approved version of CI used as basis for further development.

---

### Questions — Unit 5

**Q1.** A project has these tasks with dependencies:
```
Task  Duration  Depends on
A     4         —
B     3         A
C     6         A
D     2         B
E     5         C
F     1         D,E
```
Draw the network diagram. Find the Critical Path, project duration, and float for each non-critical task.

**Q2.** Estimate effort and duration for a 50 KLOC semi-detached project using basic COCOMO. How many people are needed?

**Q3.** You are managing a project to build a payment gateway. Identify 4 risks (at least 2 technical, 1 business). For each: assess probability+impact and suggest mitigation strategy.

**Q4.** What is WBS? How does it differ from a Gantt chart? Create a small WBS for a "Mobile Banking App" project.

**Q5.** Explain the difference between Walkthrough and Fagan Inspection. Which is more effective and why? In Agile, how are code reviews done differently?

**Q6.** What is SCM? Explain: Version Control, Change Management, Baseline. How does Git support all three?

---

## Master Quick Reference — SE

### Model Selection Guide:
| Scenario | Model |
|----------|-------|
| Fixed requirements, known tech | Waterfall |
| Safety-critical, medical | V-Model |
| Unclear requirements | Prototype |
| Large, high-risk | Spiral |
| Changing requirements, fast delivery | Agile/Scrum |
| Maintenance/support team | Kanban |

### UML Diagram Cheatsheet:
| Diagram | Type | Key Elements |
|---------|------|-------------|
| Class | Structural | Classes, attributes, methods, associations |
| Sequence | Behavioral | Lifelines, messages, activations |
| Use Case | Behavioral | Actors, use cases, include/extend |
| Activity | Behavioral | Actions, decisions, forks/joins |
| State Machine | Behavioral | States, transitions, events |

### Testing Quick Reference:
| Technique | Type | Key Feature |
|-----------|------|------------|
| Equivalence Partitioning | Black-box | Group inputs into classes |
| BVA | Black-box | Test at boundaries |
| Statement Coverage | White-box | Every statement executed |
| Branch Coverage | White-box | Every if-true + if-false |
| Cyclomatic Complexity | Metric | V(G) = decisions + 1 |

### COCOMO at a Glance:
```
Organic:       E = 2.4(KLOC)^1.05
Semi-detached: E = 3.0(KLOC)^1.12
Embedded:      E = 3.6(KLOC)^1.20
Duration:      D = 2.5(E)^d
Team:          E/D
```
