# SEP505MJ — Software Engineering & Project Management | Part 1
> Unit 1: Process Models | Unit 2: Requirements Engineering | Unit 3: Software Design
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 1 — Software Process Models

## 1.1 What is Software Engineering?

**Definition:** Application of systematic, disciplined, quantifiable approach to development, operation, and maintenance of software.

**Key attributes of good software:**
- Maintainability, Dependability, Efficiency, Acceptability

**Challenges:** Rising complexity, changing requirements, delivery pressure, security.

**Software Process Activities (always 4 core):**
1. **Specification** — what the system should do
2. **Development** — produce the system
3. **Validation** — check it does what client wants
4. **Evolution** — change system as requirements change

---

## 1.2 Process Models — Side-by-Side

### Waterfall Model
```
Requirements → Design → Implementation → Testing → Deployment → Maintenance
     ↓             ↓           ↓             ↓          ↓
  (each phase completes before next begins)
```
- **Advantages:** Simple, well-documented, easy to manage
- **Limitations:** No working software till late, rigid (changes are costly), not suitable for complex/unclear requirements
- **Best for:** Well-understood, stable requirements. Government/defense projects.

---

### V-Model (Verification & Validation)
```
Requirements ←————————→ Acceptance Testing
  System Design ←———→ System Testing
    HLD ←———→ Integration Testing
      LLD ←→ Unit Testing
           Coding (bottom)
```
- Each development phase has a corresponding test phase
- **Advantage:** Early test planning, defects found early
- **Limitation:** Rigid like waterfall, no prototyping
- **Best for:** Safety-critical systems (medical, embedded)

---

### Prototype Model
```
Quick Design → Build Prototype → User Evaluation → Refine → Final Product
      ↑___________________________|
```
- Build a working mock quickly, show user, iterate
- **Advantage:** User gets to see and validate early, reduces misunderstanding
- **Limitation:** Prototype may become final product (hacked code), endless iterations
- **Best for:** When requirements are unclear / UI-heavy projects

---

### Incremental Model
```
Requirement → [Increment 1: Core features] → Deliver
           → [Increment 2: More features]  → Deliver
           → [Increment 3: Full features]  → Deliver
```
- System delivered in pieces (increments), each is a working product
- **Advantage:** Early delivery, risk reduced, feedback per increment
- **Limitation:** Requires good upfront planning of all increments
- **Best for:** Large projects where early delivery has business value

---

### Spiral Model (Boehm, 1988)
```
Each loop = one phase:
  1. Determine objectives & constraints
  2. Identify & resolve RISKS
  3. Develop & validate
  4. Plan next iteration
```
- **Risk analysis** is the defining feature — risks identified and mitigated every cycle
- Combines Waterfall (structure) + Prototype (iteration)
- **Advantage:** Risk-driven, flexible, good for large high-risk projects
- **Limitation:** Complex, expensive, requires risk expertise
- **Best for:** Large, mission-critical, high-risk projects

---

## 1.3 Agile — Manifesto & Principles

**4 Values of Agile Manifesto:**
1. **Individuals and interactions** over processes and tools
2. **Working software** over comprehensive documentation
3. **Customer collaboration** over contract negotiation
4. **Responding to change** over following a plan

**12 Principles (key ones for exam):**
- Deliver working software frequently (weeks, not months)
- Welcome changing requirements, even late in development
- Business people and developers work together daily
- Face-to-face conversation is best communication
- Working software is the primary measure of progress
- Simplicity — maximizing work not done — is essential

---

## 1.4 Scrum — Must Know Fully

```
Product Backlog → Sprint Planning → Sprint (1-4 weeks) → Sprint Review → Retrospective
                        ↑_______________________________________________|
```

### Roles:
| Role | Responsibility |
|------|---------------|
| **Product Owner** | Owns product backlog, defines priorities, represents stakeholders |
| **Scrum Master** | Facilitator, removes impediments, ensures Scrum process is followed |
| **Dev Team** | Self-organizing, cross-functional, 3-9 members, delivers increment |

### Artifacts:
| Artifact | Description |
|----------|-------------|
| **Product Backlog** | Ordered list of all features/requirements. Owned by Product Owner |
| **Sprint Backlog** | Subset of product backlog selected for current sprint + plan |
| **Increment** | Sum of all completed backlog items — must be potentially shippable |

### Events:
| Event | Purpose | Duration |
|-------|---------|---------|
| **Sprint** | Fixed time-box to build an increment | 1-4 weeks |
| **Sprint Planning** | Select backlog items + plan the sprint | ≤8 hrs for 4-week sprint |
| **Daily Scrum** | 15-min standup: what did I do, will do, blockers | 15 minutes daily |
| **Sprint Review** | Demo increment to stakeholders, get feedback | ≤4 hrs |
| **Sprint Retrospective** | Inspect process, improve team working | ≤3 hrs |

---

## 1.5 Kanban & XP

**Kanban:**
- Visual board with columns: To Do → In Progress → Done
- **WIP (Work in Progress) limits** per column — prevents overloading
- Continuous flow, no fixed iterations
- Best for: support/maintenance teams, ops

**XP (Extreme Programming) Practices:**
- **Pair programming** — two devs, one keyboard
- **Test-Driven Development (TDD)** — write test first, then code
- **Continuous Integration** — merge and build frequently
- **Refactoring** — continuously improve code structure
- **Small releases** — deliver frequently
- **Collective code ownership** — anyone can change any code

---

## 1.6 CMMI & ISO 9001

**CMMI (Capability Maturity Model Integration) — 5 levels:**
| Level | Name | Description |
|-------|------|-------------|
| 1 | Initial | Chaotic, ad hoc, success depends on heroics |
| 2 | Managed | Projects planned and tracked, reactive |
| 3 | Defined | Processes standardized across org |
| 4 | Quantitatively Managed | Processes measured and controlled |
| 5 | Optimizing | Continuous improvement, innovative |

**ISO 9001:** International standard for Quality Management Systems. Focuses on customer satisfaction, process documentation, continual improvement. Not software-specific.

---

### Questions — Unit 1

**Q1.** Compare Waterfall and Agile. For each scenario below, which model would you choose and why?
- (a) A banking system with fixed government regulations
- (b) A startup building a new mobile app
- (c) A NASA spacecraft control system

**Q2.** Explain the Spiral Model with its 4 quadrants. Why is risk analysis the central theme? Give an example of a risk that would be identified in each quadrant.

**Q3.** A software team is building an e-commerce site. Describe the complete Scrum workflow: roles, all events in order, and what artifacts exist at each stage.

**Q4.** What are the 4 values of the Agile Manifesto? Give a real-world example showing why "responding to change" matters more than "following a plan."

**Q5.** What are CMMI levels? A company delivers software that is usually late and over-budget. What CMMI level are they likely at? What practices would move them to Level 3?

**Q6.** Differentiate: Scrum vs Kanban vs XP — when would you use each?

---

# UNIT 2 — Requirements Engineering

## 2.1 Feasibility Study — 3 Types

Before building anything, check if it's worth building:

| Type | Questions Asked |
|------|----------------|
| **Technical** | Do we have the tech/skills to build it? Can it be done? |
| **Operational** | Will users use it? Does it fit into existing workflow? |
| **Economic** | Is cost < benefit? ROI positive? Can we afford it? |

Output: Feasibility Report → Go/No-Go decision.

---

## 2.2 Requirements Elicitation Techniques

| Technique | How | Best For |
|-----------|-----|---------|
| **Interviews** | 1-on-1 with stakeholders | Deep domain understanding |
| **Questionnaires** | Structured surveys | Large groups, geographically spread |
| **Observation** | Watch users work (ethnography) | Understanding actual workflow |
| **Prototyping** | Build mock, show user | Unclear/UI requirements |
| **JAD Sessions** | Joint Application Development — facilitated workshop with all stakeholders | Fast consensus, complex systems |

---

## 2.3 Functional vs Non-Functional Requirements

| Type | Definition | Example |
|------|-----------|---------|
| **Functional** | What the system DOES — specific behaviors | "User shall be able to log in with email+password" |
| **Non-Functional** | How the system PERFORMS — quality attributes | "System shall respond within 2 seconds for 1000 users" |

**NFR categories (FURPS+):**
- **Performance:** response time, throughput
- **Security:** authentication, encryption
- **Reliability:** uptime, fault tolerance
- **Usability:** ease of use, accessibility
- **Scalability:** handle growing load

---

## 2.4 Use Case Diagram — Key Elements

```
Actor (stick figure) — external entity that interacts with system
Use Case (oval)      — functionality the system provides
System boundary (box)— what's inside vs outside the system

Relationships:
  Association  ———     actor to use case
  Include      «include»  — use case ALWAYS includes another
  Extend       «extend»   — use case SOMETIMES extends another
  Generalization ——▷      — inheritance between actors or use cases
```

**Include vs Extend:**
```
Login «include» Validate Credentials   ← Login ALWAYS validates
Login «extend» Send OTP                ← OTP sent ONLY sometimes (2FA enabled)
```

---

## 2.5 User Stories & Acceptance Criteria

**User Story format:**
> "As a [role], I want [feature] so that [benefit]"

Example: "As a customer, I want to filter products by price so that I can find affordable options."

**Acceptance Criteria:** Conditions that must be true for the story to be "done"
- When I apply price filter ₹0–500, only products in that range appear
- Filter persists when I navigate back
- Out-of-stock items still show but are grayed out

**INVEST** criteria for good user stories: Independent, Negotiable, Valuable, Estimable, Small, Testable

---

## 2.6 SRS — IEEE 830 Format

```
1. Introduction
   1.1 Purpose
   1.2 Scope
   1.3 Definitions, Acronyms
   1.4 References
   1.5 Overview

2. Overall Description
   2.1 Product Perspective
   2.2 Product Functions
   2.3 User Characteristics
   2.4 Constraints

3. Specific Requirements
   3.1 Functional Requirements
   3.2 Non-Functional Requirements
   3.3 External Interface Requirements

4. Appendices
```

**Requirements Traceability Matrix (RTM):** Table linking requirements → design → test cases → code. Ensures nothing is missed.

---

### Questions — Unit 2

**Q1.** You are building a hospital management system. Write 3 functional and 3 non-functional requirements.

**Q2.** Draw a Use Case Diagram for an ATM system. Include: withdraw cash, check balance, deposit, change PIN. Show actors, use cases, include/extend relationships.

**Q3.** What is a Traceability Matrix? Create a small RTM for 3 requirements of a login module.

**Q4.** What is a JAD session? How does it differ from a regular interview for requirements gathering?

**Q5.** Write 3 user stories for an online food ordering app (as customer, as restaurant, as delivery agent). Add acceptance criteria for one of them.

**Q6.** What are the sections of an IEEE 830 SRS document? Why is SRS called a "contract" between client and developer?

---

# UNIT 3 — Software Design

## 3.1 Design Principles

| Principle | Meaning |
|-----------|---------|
| **Modularity** | Divide system into independent modules — each does one job |
| **Abstraction** | Show only essential details, hide complexity |
| **Information Hiding** | Internal details hidden from other modules (encapsulation) |
| **Stepwise Refinement** | Start with high-level design, progressively add detail |

---

## 3.2 Coupling & Cohesion — CRITICAL CONCEPT

**Goal: LOW coupling + HIGH cohesion = Good design**

### Coupling (dependency between modules) — Lower is Better:
| Type | Description | Quality |
|------|-------------|---------|
| **Data coupling** | Modules share simple data via parameters | Best |
| **Stamp coupling** | Share composite data structure | Good |
| **Control coupling** | One module controls flow of another (flag) | Moderate |
| **External coupling** | Both depend on external file/DB/hardware | Bad |
| **Common coupling** | Share global data | Worse |
| **Content coupling** | One module modifies internals of another | Worst |

### Cohesion (how related things within a module are) — Higher is Better:
| Type | Description | Quality |
|------|-------------|---------|
| **Functional** | All elements contribute to one single task | Best |
| **Sequential** | Output of one is input to next | Good |
| **Communicational** | Work on same data | Moderate |
| **Procedural** | Tasks executed in sequence, related by order | Moderate |
| **Temporal** | Tasks grouped because executed at same time (init) | Poor |
| **Logical** | Related only by logic category | Poor |
| **Coincidental** | No relationship at all | Worst |

**Memory trick:** "Data coupling = best coupling, Content coupling = worst coupling"

---

## 3.3 Architectural Patterns

| Pattern | Structure | Use When |
|---------|-----------|---------|
| **MVC** | Model-View-Controller | Web/desktop apps (Django, Spring) |
| **MVP** | Model-View-Presenter | Android, WinForms |
| **Microservices** | Small independent services, communicate via API | Large-scale distributed systems |
| **Layered (N-tier)** | Presentation → Business → Data layers | Enterprise applications |
| **Event-Driven** | Components communicate via events/messages | Real-time systems, IoT |

**MVC flow:**
```
User → Controller → updates Model → View reads Model → renders to User
```

---

## 3.4 UML Diagrams — What to Draw in Exam

### Structural Diagrams:
| Diagram | Shows |
|---------|-------|
| **Class** | Classes, attributes, methods, relationships (association, inheritance, composition) |
| **Object** | Instance of class diagram at a specific moment |
| **Component** | Physical components and their interfaces |
| **Deployment** | Hardware nodes and software deployed on them |

### Behavioral Diagrams:
| Diagram | Shows |
|---------|-------|
| **Use Case** | Actors + system functionality |
| **Sequence** | Objects + messages in time order (vertical = time) |
| **Activity** | Workflow/flowchart with decisions, forks, joins |
| **State Machine** | States of an object + transitions on events |

**Sequence diagram notation:**
```
   User          System         Database
    |               |               |
    |—login(u,p)——→|               |
    |               |—validateUser→|
    |               |←user record—|
    |←success/fail—|               |

Lifeline: vertical dashed line
Message:  horizontal arrow with label
Activation: rectangle on lifeline (processing time)
```

---

## 3.5 GoF Design Patterns

### Creational:
| Pattern | Intent | Real Example |
|---------|--------|-------------|
| **Singleton** | Only ONE instance of class exists | Database connection, Logger |
| **Factory Method** | Create objects without specifying exact class | `ShapeFactory.create("circle")` |

### Structural:
| Pattern | Intent | Real Example |
|---------|--------|-------------|
| **Adapter** | Make incompatible interfaces work together | Power plug adapter, legacy API wrapper |
| **Facade** | Simplified interface to complex subsystem | `Compiler.compile()` hides lexer+parser+codegen |

### Behavioral:
| Pattern | Intent | Real Example |
|---------|--------|-------------|
| **Observer** | One-to-many: when one changes, all notified | Event listeners, pub/sub, MVC |
| **Strategy** | Switch algorithm at runtime | Sorting strategy, payment method |

```
Singleton in Java/C++:
class Singleton {
    static Singleton* instance = nullptr;
    Singleton() {}   // private constructor
public:
    static Singleton* getInstance() {
        if(!instance) instance = new Singleton();
        return instance;
    }
};

Observer pattern:
Subject maintains list of Observers
Subject.notify() → calls Observer.update() on all registered observers
```

---

### Questions — Unit 3

**Q1.** A module `processOrder()` does: validate input, calculate tax, send email, update DB, log transaction. What type of cohesion does it have? How would you refactor it?

**Q2.** Explain the difference between MVC and Microservices architecture. For a food delivery app with 10 million users, which architecture is better and why?

**Q3.** Draw a Class Diagram for a Library Management System. Include: Book, Member, Librarian, Loan — with appropriate attributes, methods, and relationships.

**Q4.** Draw a Sequence Diagram for a user logging into a website. Show: Browser, WebServer, AuthService, Database — with all messages.

**Q5.** Explain Observer design pattern with a real-world example. Where is it used in modern software (e.g., React, event systems)?

**Q6.** What is the difference between Include and Extend in Use Case diagrams? Give one example of each from an e-commerce system.

**Q7.** Rank coupling types from best to worst. Give a code-level example of Data coupling and Content coupling.
