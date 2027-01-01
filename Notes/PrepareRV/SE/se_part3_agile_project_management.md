# Software Engineering — Part 3: Agile, Scrum & Project Management
> MCA Sem 1 | SPPU | Papers: Nov-2024, May-2025, May-2026
> Q4 (User Stories + Agile lifecycle) and Q5 (Scrum/tools/short notes) — both in every paper.

---

## Chapter 1 — Agile Methodology

### What is Agile?

Agile is an iterative, incremental approach to software development where requirements and solutions evolve through collaboration between cross-functional teams and the customer. Work is delivered in short cycles called **iterations** or **sprints**.

**Agile vs Traditional (Waterfall):**

| Point | Waterfall | Agile |
|---|---|---|
| Approach | Sequential phases | Iterative cycles |
| Requirements | Fixed at start | Evolve throughout |
| Customer involvement | Only at start and end | Continuous |
| Delivery | One final product | Working software every sprint |
| Change handling | Expensive, resisted | Welcomed, built-in |
| Documentation | Heavy | Just enough |
| Team size | Large, specialized | Small, cross-functional |

---

### Agile Manifesto
*(Nov-2024 Q5a — short note)*

The Agile Manifesto (2001) is a declaration of 4 values and 12 principles agreed by 17 software practitioners. It defines the philosophy of Agile.

**4 Core Values:**
```
1. Individuals and interactions   over   Processes and tools
2. Working software               over   Comprehensive documentation
3. Customer collaboration         over   Contract negotiation
4. Responding to change           over   Following a plan

The items on the LEFT are valued MORE — but items on the right still have value.
```

**12 Principles (Know at least 5):**
1. Highest priority is customer satisfaction through early and continuous delivery of valuable software
2. Welcome changing requirements, even late in development
3. Deliver working software frequently (weeks, not months)
4. Business people and developers must work together daily
5. Build projects around motivated individuals — give them environment and trust
6. Face-to-face conversation is the most efficient communication
7. Working software is the primary measure of progress
8. Agile processes promote sustainable development — constant pace indefinitely
9. Continuous attention to technical excellence and good design
10. Simplicity — maximize the amount of work NOT done
11. Best architectures emerge from self-organizing teams
12. Team regularly reflects on how to become more effective and adjusts accordingly

---

### Agile Project Life Cycle
*(Nov-2024 Q4b — 5 marks)*

```
                    +------------------+
                    |   Product Backlog |  ← All requirements as user stories (prioritized)
                    +------------------+
                            |
                            ↓ (select top items for sprint)
         +----------------------------------------------+
         |              SPRINT (1-4 weeks)              |
         |                                              |
         |  Sprint Planning → Daily Standups → Sprint  |
         |  Review → Sprint Retrospective               |
         +----------------------------------------------+
                            |
                            ↓
              +---------------------------+
              |  Potentially Shippable    |
              |  Product Increment        |   ← Working software after each sprint
              +---------------------------+
                            |
                     (next sprint starts)
                            ↓
                     [Repeat until done]
                            |
                     +------------+
                     |  Release   |
                     +------------+
```

**Phases explained:**
1. **Product Backlog Creation** — Product Owner writes all user stories and prioritizes them
2. **Sprint Planning** — Team picks top-priority stories from backlog, commits to sprint goal
3. **Sprint Execution** — Team develops, tests, integrates (1-4 week cycle)
4. **Daily Standup** — 15-minute meeting: what I did yesterday, what I do today, any blocker
5. **Sprint Review** — Demo working software to stakeholders, get feedback
6. **Sprint Retrospective** — Team reflects: what went well, what to improve next sprint
7. **Release** — Deploy sprint increment to production (optionally after each sprint)

---

## Chapter 2 — User Stories

### What is a User Story?

A user story is a short, simple description of a feature from the perspective of the person who wants it. It captures WHO wants WHAT and WHY.

**Standard format:**
```
"As a [role/user type],
 I want [feature/goal],
 so that [benefit/reason]."
```

**Acceptance Criteria** (always add these in exam — shows depth):
The conditions that must be true for the story to be considered done.
```
Given [context],
When [action],
Then [expected outcome].
```

**INVEST principles for good user stories:**
- **I** — Independent (can be developed in any order)
- **N** — Negotiable (not a contract, details can change)
- **V** — Valuable (provides value to user or customer)
- **E** — Estimable (team can estimate effort)
- **S** — Small (fits in one sprint)
- **T** — Testable (acceptance criteria can be verified)

---

### User Stories — Kissan (Vegetable & Fruit Delivery App)
*(Nov-2024, May-2025 Q4a — 5 marks)*

**Actors:** Customer, Delivery Partner, Admin

**As a Customer:**
1. "As a customer, I want to browse available vegetables and fruits by category, so that I can find what I need quickly."
2. "As a customer, I want to add items to my cart and choose a delivery time window, so that I receive fresh produce at a convenient time."
3. "As a customer, I want to pay online using UPI, card, or cash on delivery, so that I can complete my order without cash."
4. "As a customer, I want to track my delivery in real time, so that I know when to expect it."
5. "As a customer, I want to receive notifications about order confirmation, dispatch, and delivery, so that I am always informed."

**As a Delivery Partner:**
6. "As a delivery partner, I want to receive my assigned orders with customer address and time slot, so that I can plan my route efficiently."
7. "As a delivery partner, I want to mark an order as delivered with a photo confirmation, so that delivery is verified."

**As an Admin:**
8. "As an admin, I want to add, update, or remove products with current prices and stock levels, so that customers always see accurate availability."
9. "As an admin, I want to view daily order reports, so that I can monitor business performance."

---

### User Stories — Gofast (Ride Sharing App)
*(Nov-2024 Q4 OR a — 5 marks)*

**Actors:** Passenger, Driver, Admin

**As a Passenger:**
1. "As a passenger, I want to enter my pickup and drop location to see available rides and fares, so that I can choose the best option."
2. "As a passenger, I want to share my ride with others going in the same direction, so that I pay less."
3. "As a passenger, I want to track the driver's location in real time, so that I know when to walk to the pickup point."
4. "As a passenger, I want to rate and review the driver after each ride, so that other passengers know about service quality."
5. "As a passenger, I want to view my ride history and receipts, so that I can track my travel expenses."

**As a Driver:**
6. "As a driver, I want to accept or decline ride requests within 30 seconds, so that I have control over my schedule."
7. "As a driver, I want to see the destination before accepting a request, so that I can choose rides on my preferred route."

---

### User Stories — Restaurant Management System
*(May-2026 Q4a — 5 marks)*

**Actors:** Customer, Manager, Admin, Staff

**As a Customer:**
1. "As a customer, I want to browse the menu with photos and prices, so that I can decide what to order."
2. "As a customer, I want to place my order from my table using a QR code, so that I do not need to wait for a waiter."
3. "As a customer, I want to request the bill and pay online, so that I can leave without waiting."

**As a Staff member:**
4. "As a staff member, I want to see new orders on a screen as soon as they are placed, so that I can start preparing them immediately."
5. "As a staff member, I want to mark an order as ready or delivered, so that the customer is notified."

**As a Manager:**
6. "As a manager, I want to view table occupancy and order status in real time, so that I can manage floor operations efficiently."
7. "As a manager, I want to generate daily sales reports, so that I can review revenue and popular dishes."

**As an Admin:**
8. "As an admin, I want to add, edit, or remove menu items with prices, so that the menu is always current."
9. "As an admin, I want to manage staff accounts and their access levels, so that security is maintained."

---

### User Stories — Farming Automation System
*(May-2026 Q4 OR c — 5 marks)*

**Actors:** Farm Owner, Field Worker, System Administrator, Agricultural Supplier

**As a Farm Owner:**
1. "As a farm owner, I want to monitor soil moisture, temperature, and crop health from my phone, so that I can make informed decisions remotely."
2. "As a farm owner, I want to receive alerts when sensor readings go outside safe ranges, so that I can take corrective action."

**As a Field Worker:**
3. "As a field worker, I want to receive daily task assignments on my mobile, so that I know what to do each day."
4. "As a field worker, I want to report completed tasks with photos, so that the farm owner can verify work done."

**As a System Administrator:**
5. "As a system administrator, I want to add and configure sensors for new farm areas, so that monitoring coverage expands as the farm grows."

**As an Agricultural Supplier:**
6. "As a supplier, I want to receive automatic low-stock alerts from farms I supply, so that I can dispatch seeds or fertilizer proactively."

---

## Chapter 3 — Scrum Framework

### Scrum Overview

Scrum is the most widely used Agile framework. It uses fixed-length sprints (1-4 weeks) and has 3 defined roles, 4 ceremonies, and 3 artifacts.

---

### Scrum Roles
*(May-2026 Q5b/d — 4 marks; "Explain Scrum Master, Product Owner, Development Team")*

**1. Product Owner (PO)**
- Represents the customer/business
- Owns and prioritizes the **Product Backlog** (the list of all user stories)
- Defines what gets built and in what order
- Accepts or rejects completed work at Sprint Review
- Single point of authority for product decisions
- Accountability: ROI of the product

**2. Scrum Master (SM)**
- Servant-leader of the team — not a manager
- Facilitates all Scrum ceremonies (planning, standups, review, retrospective)
- Removes blockers ("impediments") that slow the team
- Coaches team on Scrum practices
- Protects team from interruptions and scope creep
- Does NOT assign tasks — team is self-organizing

**3. Development Team**
- Cross-functional: developers, testers, designers — all skills to deliver the product
- Self-organizing: team decides HOW to do the work
- Typically 3-9 people (small enough to communicate, large enough to deliver)
- Collectively accountable — no "that's not my job"
- No sub-teams or hierarchy within the development team

---

### Scrum Ceremonies (Events)

| Ceremony | When | Duration (2-week sprint) | Purpose |
|---|---|---|---|
| Sprint Planning | Start of sprint | 4 hours | Select backlog items, create Sprint Backlog |
| Daily Standup | Every day | 15 minutes | Sync, identify blockers |
| Sprint Review | End of sprint | 2 hours | Demo working product to stakeholders |
| Sprint Retrospective | After Review | 1.5 hours | Improve team process |

---

### Scrum Artifacts

| Artifact | Owner | What it is |
|---|---|---|
| Product Backlog | Product Owner | Prioritized list of all user stories/requirements |
| Sprint Backlog | Development Team | Stories selected for this sprint + tasks |
| Product Increment | Development Team | Working software delivered at end of sprint |

---

### Kanban
*(May-2026 Q5c — 5 marks)*

Kanban is an Agile workflow management method that visualizes work on a board to identify bottlenecks and limit work in progress.

**Kanban Board Structure:**
```
| BACKLOG | TO DO | IN PROGRESS | REVIEW | DONE |
|---------|-------|-------------|--------|------|
| Story 5 |Story 3|   Story 1   |Story 2 | S6,7 |
| Story 8 |Story 4|   Story 9   |        |      |
```

**Core Principles:**
1. **Visualize work** — all work visible on the board
2. **Limit WIP (Work In Progress)** — set a maximum number of items in each column (e.g., max 3 in "In Progress") — forces team to finish before starting new work
3. **Manage flow** — measure how long items take to move across the board
4. **Make process policies explicit** — definition of "Done", entry/exit criteria for each column
5. **Continuous improvement** — regularly review and optimize the board

**Kanban vs Scrum:**

| Point | Scrum | Kanban |
|---|---|---|
| Cadence | Fixed sprints (1-4 weeks) | Continuous flow, no sprints |
| Roles | PO, SM, Dev Team | No prescribed roles |
| Change | No changes mid-sprint | Changes allowed anytime |
| WIP Limit | Implicit (sprint capacity) | Explicit column limits |
| Best for | Teams building features iteratively | Teams with ongoing maintenance work |

---

## Chapter 4 — Project Management

### Project Management Life Cycle
*(May-2026 Q4b — 4 marks)*

```
+------------------+
|  1. INITIATION   |  Define project goal, feasibility study, project charter
+------------------+
         ↓
+------------------+
|  2. PLANNING     |  Scope, schedule (Gantt chart), budget, resource plan, risk plan
+------------------+
         ↓
+------------------+
|  3. EXECUTION    |  Build the product — development, testing, integration
+------------------+
         ↓
+------------------+
|  4. MONITORING   |  Track progress vs plan — cost, schedule, quality (EVM: EAC, SPI, CPI)
|  & CONTROLLING   |  Take corrective action when deviations found
+------------------+
         ↓
+------------------+
|  5. CLOSURE      |  Final delivery, acceptance, lessons learned, team release
+------------------+
```

**Key tools in project management:**
- **Gantt Chart** — bar chart of tasks vs timeline, shows dependencies
- **Critical Path Method (CPM)** — identifies the longest path through the project (any delay on critical path delays project)
- **PERT** — Program Evaluation and Review Technique — uses 3 time estimates (optimistic, pessimistic, most likely)
- **Earned Value Management (EVM)** — tracks cost and schedule performance quantitatively

---

### Microsoft Project as a Project Management Tool
*(May-2026 Q5a — 5 marks)*

Microsoft Project is a project management software that helps in planning, scheduling, resource management, and tracking project progress.

**Key Features:**

**1. Project Planning**
- Create task lists with dependencies (which task must finish before another starts)
- Set project start date and auto-calculates end dates
- Define milestones — zero-duration markers for key deliverables
- Work Breakdown Structure (WBS) — hierarchical decomposition of project into tasks

**2. Scheduling**
- Automatic Gantt chart generation from task list
- Critical path highlighting — tasks that will delay project if delayed
- Baseline saving — save original plan to compare against actual progress
- Automatic schedule recalculation when dates change

**3. Resource Management**
- Assign resources (people, equipment, materials) to tasks
- Resource leveling — automatically shifts tasks to avoid over-allocating one person
- Resource usage view — see who is working on what and when
- Track resource costs automatically

**4. Budget Tracking**
- Set budgets per task and per resource
- Track actual costs vs planned costs
- Earned Value Analysis — SPI (Schedule Performance Index), CPI (Cost Performance Index)
- Automatic alerts when budget thresholds exceeded

**5. Reporting**
- Built-in reports: project summary, resource usage, task status, cost overview
- Exportable to Excel and PDF
- Dashboard view for stakeholders

---

### GitHub in Software Engineering
*(Nov-2024 Q4b OR — 5 marks)*

GitHub is a cloud-based hosting platform for version control using Git. It enables teams to collaborate on code.

**Key Features:**

**1. Version Control (Git)**
- Tracks every change to every file with commit history
- Branching — each feature developed in its own branch, merged when done
- `git commit`, `git push`, `git pull`, `git merge`, `git rebase`

**2. Collaboration**
- **Pull Requests (PR)** — formal request to merge code; others review before merging
- **Code Review** — team members review PR, leave comments, request changes
- **Issues** — bug tracking and feature requests; linked to PRs

**3. CI/CD — GitHub Actions**
- Automated workflows triggered by events (push, PR merge)
- Run tests automatically on every push
- Deploy to production on merge to main
- Example: Push code → run tests → if pass → deploy to server

**4. Project Management**
- GitHub Projects — Kanban board built into GitHub
- Milestones — group issues by release version
- Labels — classify issues by type (bug, enhancement, documentation)

**5. Open Source**
- Fork a repository → make changes → submit PR to original project
- Stars and watches — follow projects
- GitHub Pages — host static websites from repository

**GitHub vs Git:**
- Git = the version control tool (runs on your machine, works offline)
- GitHub = the hosting service for Git repositories + collaboration features built on top

---

### Team Management
*(Nov-2024 Q5b — short note)*

Team management in software engineering is the practice of leading, organizing, and motivating a software development team to achieve project goals.

**Key aspects:**

**1. Team Structure**
- **Chief Programmer Team** — one senior programmer leads, others support (centralized)
- **Democratic/Egoless Team** — everyone equal, decisions by consensus (good for creative work)
- **Agile Self-Organizing Team** — team decides how to work, no hierarchy

**2. Roles and Responsibilities**
- Clear role definition prevents confusion and gaps
- RACI Matrix — Responsible, Accountable, Consulted, Informed — for each task

**3. Communication**
- Daily standups, sprint reviews, retrospectives — structured Agile ceremonies
- Slack/Teams — asynchronous communication
- Conflict resolution — manager facilitates, focuses on facts not people

**4. Motivation (Maslow & Herzberg)**
- **Maslow**: Satisfy basic needs first (salary, job security), then higher needs (growth, recognition)
- **Herzberg**: Hygiene factors (salary, working conditions) prevent dissatisfaction; motivators (achievement, recognition, interesting work) create satisfaction

**5. Productivity factors**
- Clear goals and expectations
- Right tools for the job
- Psychological safety — team members can raise concerns without fear
- Recognition of good work

---

### Agile Tools
*(Nov-2024 Q5c — short note)*

Software tools used in Agile project management:

| Tool | Purpose |
|---|---|
| **Jira** | Most widely used — sprint planning, backlog, Kanban board, bug tracking |
| **Trello** | Simple Kanban board — cards on columns, easy for small teams |
| **GitHub Projects** | Integrated with code repository — issues become backlog items |
| **Azure DevOps** | Microsoft's ALM tool — boards, repos, pipelines, test plans |
| **Confluence** | Documentation wiki — sprint notes, architecture docs, meeting notes |
| **Slack** | Team communication — channels, integrations with Jira/GitHub |
| **MS Teams** | Microsoft alternative to Slack + video meetings |
| **Jenkins/GitHub Actions** | CI/CD pipelines — automated build, test, deploy |
| **SonarQube** | Code quality analysis — technical debt tracking |

**What makes a good Agile tool?**
- Visual boards (Kanban/Scrum board)
- Backlog management with drag-and-drop priority
- Sprint tracking (velocity, burndown chart)
- Integration with code repositories
- Reporting and dashboards

---

## Questions from Past Papers

**Q1.** Write the user stories for Kissan — a vegetable and fruit delivery startup that delivers fresh produce within a time window via mobile app. [5]

**Q2.** Elaborate the Agile project life cycle with a suitable diagram. [5]

**Q3.** Discuss user stories for Gofast — a ride sharing and booking app that also collects feedback and reviews. [5]

**Q4.** Explain GitHub in detail. [5]

**Q5.** Identify and describe user stories for a restaurant management system from the perspectives of Manager, Customer, Admin, and Staff. [5]

**Q6.** Describe with diagram the Project Management Life Cycle. [4]

**Q7.** Identify user stories for a farming automation system from perspectives of Farm Owner, Field Worker, System Administrator, and Agricultural Supplier. [5]

**Q8.** Summarize techniques for estimating Story Points with suitable examples. [4]

**Q9.** Explain key features of Microsoft Project and how it supports planning, scheduling, and resource management. [5]

**Q10.** What are the key roles in a Scrum team? Describe responsibilities of each and how they collaborate. [4]

**Q11.** How can a Kanban board be created and used effectively for project management in Agile? [5]

**Q12.** Explain Scrum Master, Product Owner, and Development Team in detail. [4]

**Q13.** Write short note on: a) Agile Manifesto, b) Team Management, c) Agile Tools, d) SCTN [10 — any 2]

---

## Extra Questions (Added for Deeper Preparation)

These are not from the papers but cover gaps and likely future questions.

**EQ1.** What is the difference between a user story, an epic, and a task in Agile?

**Answer:** An **Epic** is a large body of work that is too big for one sprint — it is broken down into multiple user stories. A **User Story** is a single requirement small enough to complete in one sprint. A **Task** is a technical sub-step of a user story (e.g., "write the API endpoint" is a task of "As a user I want to see my order history"). Hierarchy: Epic → User Stories → Tasks.

---

**EQ2.** What is a Sprint Burndown chart? What does it show and why is it useful?

**Answer:** A Sprint Burndown chart is a graph where:
- X-axis = days of the sprint
- Y-axis = remaining story points (work left)
- Ideal line = straight diagonal from total points on Day 1 to 0 on last day
- Actual line = team's real progress each day

It shows whether the team is on track to complete sprint commitments. If actual line is above ideal, team is behind. Used in daily standup to identify problems early.

---

**EQ3.** What is Definition of Done (DoD) in Agile? Why is it important?

**Answer:** DoD is a shared agreement within the team on what criteria must be met for a user story to be considered complete. Example DoD: code written, unit tests passed, code reviewed, integrated into main branch, tested by QA, documentation updated. Without DoD, "done" means different things to different people — leading to incomplete features shipped to production.

---

**EQ4.** What is Velocity in Scrum? How is it used for planning?

**Answer:** Velocity = the average number of story points the team completes per sprint, measured over 3-5 recent sprints. If a team averages 30 points per sprint and the product backlog has 150 points remaining, they will need approximately 5 sprints to complete the product. Used by Product Owner to forecast release dates and set realistic sprint goals.

---

**EQ5.** What is the difference between Agile and Scrum?

**Answer:** Agile is a philosophy — a set of values and principles for software development. Scrum is a specific framework that implements Agile. Agile tells you WHAT to value (collaboration, working software, responding to change). Scrum tells you HOW to work (sprints, standups, product owner, scrum master, retrospectives). You can be Agile without using Scrum (e.g., Kanban is also Agile). Scrum is always Agile.

---

**EQ6.** What is technical debt and how does Agile deal with it?

**Answer:** Technical debt is the accumulated cost of shortcuts taken during development — code that works but is written poorly, without tests, or without proper design. Like financial debt, it accrues interest: future changes become harder and slower. Agile manages it by: allocating story points for refactoring tasks in each sprint, tracking it in the backlog as tech debt stories, following Definition of Done that includes code quality standards, and running continuous code quality tools like SonarQube.

---

**EQ7.** Compare Scrum and Kanban with a real scenario where each is the better choice.

**Answer:** 
**Scrum is better** for building a new mobile app with a defined feature list — sprints give rhythm, sprint reviews give customer feedback every 2 weeks, velocity helps predict release date.

**Kanban is better** for a support team handling incoming bug reports — work arrives continuously and unpredictably, no natural sprint boundary. WIP limits prevent the team from being overwhelmed. Items flow as capacity allows.

---

**EQ8.** What are the 4 values of the Agile Manifesto? Explain why "working software over comprehensive documentation" does NOT mean "no documentation."

**Answer:** The 4 values: Individuals and interactions over processes and tools; Working software over comprehensive documentation; Customer collaboration over contract negotiation; Responding to change over following a plan. The note "items on the right have value" is critical. "Working software over documentation" means: if you must choose, prioritize working software. But documentation that helps the team, customer, or future maintenance is still valuable. Just-enough documentation — architecture decisions, API contracts, deployment guides — is Agile-compliant. Pages of documentation no one reads is waste.

---

**EQ9.** What is MVP (Minimum Viable Product) and how does it relate to Agile?

**Answer:** MVP is the smallest version of a product that delivers enough value for early customers to use and provide feedback. In Agile, each sprint aims to produce a working product increment — after several sprints, the team has built the MVP. The MVP is then released to real users. Feedback from real usage shapes the next set of user stories. This avoids building a full product that turns out to be wrong — fail fast, learn fast.

---

**EQ10.** What is the difference between a Product Backlog and a Sprint Backlog?

**Answer:** Product Backlog = the master list of all user stories, bugs, and features for the entire product, maintained and prioritized by the Product Owner. It is never "done" — new items are added as long as the product exists. Sprint Backlog = the subset of Product Backlog items the team commits to delivering in the current sprint, plus the tasks needed to complete each story. Created during Sprint Planning. Owned by the Development Team. Frozen during the sprint — no new items added mid-sprint in Scrum.
