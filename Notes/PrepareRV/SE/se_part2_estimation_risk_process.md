# Software Engineering — Part 2: Estimation, Risk & Process Models
> MCA Sem 1 | SPPU | Papers: Nov-2024, May-2025, May-2026
> Q3 in every paper — COCOMO calculation OR Risk Management. Know both.

---

## Chapter 1 — COCOMO Model (Cost Constructive Model)

### What is COCOMO?

COCOMO is a software cost estimation model by Barry Boehm (1981). It estimates **effort** (in person-months) and **development time** (in months) from the **size** of the software (in KLOC — Kilo Lines of Code).

**Why it matters in exam:** Every single Q3 in all papers has a COCOMO numerical. You WILL get one.

---

### Three COCOMO Modes

| Mode | Description | Team type |
|---|---|---|
| **Organic** | Small, familiar, well-understood projects | Small experienced team, relaxed requirements |
| **Semi-detached** | Medium complexity, mixed team | Average experience, some novel aspects |
| **Embedded** | High complexity, tight constraints | Innovative product, strict requirements |

### Formulas — Memorise These

```
                Effort (E)                 Time (D)
Organic:    E = 2.4 × (KLOC)^1.05    D = 2.5 × E^0.38
Semi-det:   E = 3.0 × (KLOC)^1.12    D = 2.5 × E^0.35
Embedded:   E = 3.6 × (KLOC)^1.20    D = 2.5 × E^0.32

E = Effort in person-months (PM)
D = Development time in months
KLOC = Size in Thousands of Lines of Code
```

---

### Solved: 400 KLOC Organic Model
*(Nov-2024, May-2025 Q3a — 5 marks)*

**Given:** KLOC = 400, Mode = Organic

**Step 1: Calculate Effort**
```
E = 2.4 × (400)^1.05

Compute 400^1.05:
  400^1   = 400
  400^0.05 = e^(0.05 × ln 400) = e^(0.05 × 5.9915) = e^0.2996 = 1.349
  400^1.05 = 400 × 1.349 = 539.6

E = 2.4 × 539.6 = 1295 person-months
```

**Step 2: Calculate Development Time**
```
D = 2.5 × (1295)^0.38

Compute 1295^0.38:
  ln(1295) = 7.166
  0.38 × 7.166 = 2.723
  e^2.723 = 15.23

D = 2.5 × 15.23 = 38.1 months
```

**Result:**
- Effort = **1295 person-months** (≈ 108 person-years)
- Development Time = **38.1 months** (≈ 3.17 years)
- Average team size = 1295 / 38.1 = **34 persons**

---

### Solved: 500 KLOC Embedded Model
*(May-2026 Q3a — 9 marks)*

**Given:** KLOC = 500, Mode = Embedded

**Step 1: Calculate Effort**
```
E = 3.6 × (500)^1.20

Compute 500^1.20:
  ln(500) = 6.2146
  1.20 × 6.2146 = 7.4575
  e^7.4575 = 1726.9

E = 3.6 × 1726.9 = 6216.8 person-months
```

**Step 2: Calculate Development Time**
```
D = 2.5 × (6216.8)^0.32

Compute 6216.8^0.32:
  ln(6216.8) = 8.7355
  0.32 × 8.7355 = 2.7954
  e^2.7954 = 16.38

D = 2.5 × 16.38 = 40.9 months
```

**Result:**
- Effort = **6217 person-months** (≈ 518 person-years)
- Development Time = **40.9 months** (≈ 3.4 years)
- Average team size = 6217 / 40.9 = **152 persons**

**Why is embedded so much higher than organic for slightly more KLOC?**
The exponent 1.20 vs 1.05 — small increase in KLOC gets amplified more. Embedded projects also have the highest baseline constant (3.6 vs 2.4). Embedded projects are typically aerospace, medical devices, OS kernels — any defect is catastrophic so they require far more rigorous work per line of code.

---

### Story Points Estimation
*(May-2026 Q4d — 4 marks)*

Story Points are a relative measure of effort used in Agile (not time, not hours — effort + complexity + uncertainty).

**Techniques:**

**1. Planning Poker**
- Each team member has cards: 1, 2, 3, 5, 8, 13, 21 (Fibonacci)
- Everyone reveals their estimate simultaneously
- Discuss outliers, re-estimate until consensus
- Prevents anchoring bias (one person's number influencing others)

**2. T-Shirt Sizing**
- Assign XS, S, M, L, XL to stories
- Convert to numbers later (XS=1, S=2, M=3, L=5, XL=8)
- Good for early high-level estimation

**3. Dot Voting**
- Team places dots (votes) on complexity levels
- Majority determines the story point

**4. Reference Story**
- Pick one medium story that everyone agrees is a "3"
- Estimate all others relative to it: "this is twice as complex → 5"

**Fibonacci scale (1,2,3,5,8,13,21) — why?**
As stories get larger, uncertainty grows. The gaps between numbers grow proportionally. You can't meaningfully distinguish a "14" from a "15" — but you can distinguish an "8" from a "13".

---

## Chapter 2 — Capability Maturity Model (CMM)

### What is CMM?

CMM is a framework developed by SEI (Software Engineering Institute, Carnegie Mellon) that measures the maturity of a software organization's processes. Five levels from chaotic to optimized.

*(Nov-2024, May-2025 Q3b — 5 marks)*

### The 5 Levels

```
Level 5 — OPTIMIZING
  Focus: Continuous process improvement using quantitative feedback
  Key practices: Defect prevention, technology innovation
  State: Process is being constantly improved based on data
  Example: Organization tracks every defect cause and eliminates root causes

Level 4 — MANAGED (Quantitatively Managed)
  Focus: Quantitative control of processes and products
  Key practices: Quantitative process management, software quality management
  State: Processes measured and controlled using statistics
  Example: Organization knows average defect rate per KLOC and controls it

Level 3 — DEFINED
  Focus: Processes are documented, standardized, and defined for the whole org
  Key practices: Organization-wide process definition, training, peer reviews
  State: Standard process exists, all teams follow it
  Example: Same SDLC used across all projects, documented in company standards

Level 2 — REPEATABLE
  Focus: Basic project management processes established
  Key practices: Requirements management, project planning, configuration management
  State: Successes can be repeated, but process varies by team
  Example: Projects tracked via cost, schedule, functionality — but each team does it differently

Level 1 — INITIAL (Chaotic)
  Focus: No defined processes
  Key practices: None — ad hoc, depends on individual heroics
  State: Unpredictable, poorly controlled, reactive
  Example: Project succeeds because of one brilliant developer, fails when they leave
```

### How to Remember the 5 Levels

**Mnemonic: "I Really Do Manage Optimization"**
1. Initial
2. Repeatable
3. Defined
4. Managed
5. Optimizing

### CMM Level Characteristics Table

| Level | Process | Predictability | People dependency |
|---|---|---|---|
| 1 — Initial | Undefined | Unpredictable | Very high |
| 2 — Repeatable | Planned, tracked | Project-level | High |
| 3 — Defined | Standardized | Organizational | Medium |
| 4 — Managed | Measured, controlled | Low | Low |
| 5 — Optimizing | Continuously improved | Very high | Very low |

---

## Chapter 3 — Risk Management

### What is Risk?

A risk is any uncertain event that could have a negative impact on the project if it occurs. Risk management is the process of identifying, analyzing, and reducing the probability or impact of such events.

*(Nov-2024 Q3 OR; May-2026 Q3b — 9 marks)*

### Risk Management Process — 4 Steps

```
1. Risk Identification   → Find what could go wrong
2. Risk Analysis         → Understand how likely and how bad
3. Risk Prioritization   → Rank risks to focus effort
4. Risk Mitigation       → Plan how to handle each risk
```

---

### Step 1: Risk Identification

**Categories of software project risks:**

| Category | Examples |
|---|---|
| **Technology risk** | New technology chosen, no expertise available; tools prove inadequate |
| **People risk** | Key developer leaves; team lacks required skills |
| **Organizational risk** | Organizational restructuring; priorities change mid-project |
| **Requirements risk** | Requirements are vague or change frequently |
| **Estimation risk** | Cost/time underestimated; scope creep |
| **Tools risk** | Development tools are unreliable or incompatible |
| **Business risk** | Client goes bankrupt; project loses business justification |

---

### Step 2: Risk Analysis

For each identified risk, assess:
- **Probability** — how likely is this to occur? (Low/Medium/High or %)
- **Impact** — if it occurs, how bad is it? (Low/Medium/High)
- **Risk Exposure** = Probability × Impact (prioritization score)

**Risk Matrix:**
```
         Impact →     LOW     MEDIUM    HIGH
Probability ↓
HIGH              MEDIUM    HIGH      CRITICAL
MEDIUM            LOW       MEDIUM    HIGH
LOW               LOW       LOW       MEDIUM
```

---

### Step 3 & 4: Risk Mitigation Strategies

| Strategy | What it means | When to use |
|---|---|---|
| **Avoidance** | Eliminate the risk source — change the plan | Risk probability is high and can be avoided |
| **Reduction** | Take steps to reduce probability or impact | Risk cannot be fully avoided |
| **Transfer** | Shift risk to another party (insurance, outsourcing) | Impact is financial; third party can handle better |
| **Acceptance** | Accept the risk and deal with it if it occurs | Risk probability or impact is low |
| **Contingency** | Prepare a backup plan that activates if risk occurs | High-impact, unavoidable risks |

---

### Solved: Mobile App Cost Overrun — Risk Management
*(Nov-2024 Q3 OR — 10 marks)*

**Scenario:** Software company develops mobile app. Significant cost overruns occur during project.

**Step 1 — Risk Identification:**
1. Budget estimation risk — initial budget was underestimated
2. Scope creep risk — client kept adding features during development
3. Technical risk — team faced unexpected technical complexity (e.g., third-party API failures)
4. Resource risk — senior developers unavailable mid-project
5. Testing risk — bug discovery late in cycle causing expensive rework

**Step 2 — Risk Analysis:**

| Risk | Probability | Impact | Exposure |
|---|---|---|---|
| Budget underestimation | High | High | Critical |
| Scope creep | High | Medium | High |
| Technical complexity | Medium | High | High |
| Resource unavailability | Medium | Medium | Medium |
| Late bug discovery | Low | High | Medium |

**Step 3 — Risk Mitigation Strategies:**

1. **Budget underestimation** → Mitigation: Use detailed bottom-up estimation; add 20% contingency buffer; monthly cost tracking against budget
2. **Scope creep** → Mitigation: Formal change control process — every new feature requires written approval and budget impact analysis before acceptance
3. **Technical complexity** → Mitigation: Proof-of-concept sprint before main development; identify and test risky integrations first
4. **Resource unavailability** → Mitigation: Cross-train team members on critical skills; maintain backup resource list; document all design decisions
5. **Late bug discovery** → Mitigation: Continuous integration with automated tests; testing starts in Sprint 1, not at the end

---

### Solved: KPO License Management System — Risk Management
*(May-2026 Q3b — 9 marks)*

**Scenario:** UK KPO company with 5000+ team members using expensive licensed software. Project manager must ensure on-time, on-budget delivery with satisfied stakeholders.

**Risk Identification:**
- License cost risk — actual license costs exceed budget projections
- Compliance risk — team members use software beyond license terms (e.g., more concurrent users than licensed)
- Vendor risk — software vendor discontinues tool or raises prices
- Adoption risk — 5000 team members resist new workflow
- Security risk — licensed software contains vulnerabilities
- Budget overrun risk — project scope expands beyond original plan

**Risk Analysis:**
| Risk | Probability | Impact |
|---|---|---|
| License cost overrun | High | High |
| Compliance violation | Medium | Critical (legal consequences) |
| Vendor discontinuation | Low | High |
| User adoption resistance | High | Medium |

**Risk Mitigation:**
1. **License cost**: Negotiate enterprise-wide licensing deal; conduct license audit before purchasing
2. **Compliance**: Implement license usage monitoring software; set hard limits on concurrent users
3. **Vendor**: Ensure contract has exit clauses; identify alternative tools
4. **Adoption**: Change management plan — training, champion users, phased rollout
5. **Budget overrun**: Monthly budget review; escalation triggers defined in advance

---

## Chapter 4 — Software Development Life Cycle Models

### Waterfall Model

Sequential phases, no going back. Each phase must complete before the next begins.

```
Requirements → Design → Implementation → Testing → Deployment → Maintenance
```

**Advantages:** Simple, disciplined, easy to manage. Documentation at each stage.
**Disadvantages:** Inflexible — changes are expensive. Customer sees product only at end. Unsuitable for complex, uncertain requirements.

**Use when:** Requirements are clear, stable, and well-understood from the start. Government projects, safety-critical systems.

---

### Iterative / Incremental Model

Build in small cycles. Each iteration delivers a working product increment.

```
Plan → Build → Test → Deliver (repeat for each increment)
```

**Advantage:** Early delivery, customer feedback incorporated early, risk reduced.

---

### Spiral Model

Combines iterative development with systematic risk management. Each spiral = one iteration with risk analysis.

```
Phases in each loop:
1. Determine objectives
2. Identify and resolve risks
3. Development and testing
4. Plan next iteration
```

**Advantage:** Risk-driven, suited for large, complex, high-risk projects.
**Disadvantage:** Complex to manage, expensive.

---

### V-Model (Verification & Validation)

Extension of waterfall — each development phase has a corresponding testing phase.

```
Requirements ←→ Acceptance Testing
System Design ←→ System Testing
Detailed Design ←→ Integration Testing
Coding ←→ Unit Testing
```

**Key concept:** Testing is planned from the start alongside development.

---

## Questions from Past Papers

**Q1.** Suppose a project was estimated to be 400 KLOC. Calculate the effort and development time using the Organic model of COCOMO. [5]

**Q2.** Suppose a project was estimated to be 500 KLOC. Calculate the effort and development time using the Embedded software development model. [9]

**Q3.** Explain Capability Maturity Model (CMM) in detail. [5]

**Q4.** A software development company experiences significant cost overruns on a mobile app project. As a project manager, identify risks and suggest a risk management strategy. [10]

**Q5.** A UK-based KPO company with 5000+ team members uses expensive licensed software. Prepare a risk management process based on: i) Risk identification, ii) Risk Analysis, iii) Risk Mitigation. [9]

**Q6.** Summarize with a suitable example the various techniques for estimating Story Points. [4]

---

## Answers — Concept Revision

**What is the difference between Organic, Semi-detached, and Embedded in COCOMO?**
Organic = small team, familiar problem, relaxed requirements. Semi-detached = medium complexity, mixed team. Embedded = tight constraints, innovative, complex. The key difference is the constants (2.4, 3.0, 3.6) and exponents (1.05, 1.12, 1.20) — higher constants and exponents for embedded reflect that complexity grows non-linearly with size.

**What is the difference between risk reduction and risk avoidance?**
Avoidance = change the plan to eliminate the risk source entirely (e.g., use a proven technology instead of a risky new one). Reduction = keep the plan but add actions to reduce probability or impact (e.g., add automated testing to reduce late-bug-discovery risk). Avoidance is preferred when possible; reduction is used when avoidance would hurt the project.

**Why is CMM Level 1 called "Initial" and not "No Process"?**
Every organization has some process — even if it's chaotic and ad hoc. Level 1 means processes exist but are not documented, not repeatable, and success depends on individual heroics rather than defined process. "Initial" reflects the starting point of process maturity.

**What is the formula for Risk Exposure?**
Risk Exposure = Probability × Impact. This number is used to prioritize which risks to address first — high exposure risks get mitigated first.
