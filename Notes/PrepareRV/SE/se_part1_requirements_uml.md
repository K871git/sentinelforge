# Software Engineering — Part 1: Requirements Engineering & UML Diagrams
> MCA Sem 1 | SPPU | Papers: Nov-2024, May-2025, May-2026
> Q1 (SRS) and Q2 (UML) appear in EVERY paper — master these first.

---

## Chapter 1 — Software Requirements Specification (SRS)

### What is SRS?

SRS is a formal document that completely describes what a software system must do. It is the contract between the customer and the development team. The IEEE 830 standard is the format this university always asks for.

**Why IEEE format?** Because IEEE 830 is a globally accepted standard that forces you to separate what the system does (functional) from how well it does it (non-functional), and keeps requirements unambiguous.

---

### IEEE SRS Structure — The Template You Must Memorise

```
1. Introduction
   1.1 Purpose
   1.2 Scope
   1.3 Definitions, Acronyms, Abbreviations
   1.4 References
   1.5 Overview

2. Overall Description
   2.1 Product Perspective
   2.2 Product Functions (summary)
   2.3 User Classes and Characteristics
   2.4 Operating Environment
   2.5 Assumptions and Dependencies

3. Specific Requirements
   3.1 Functional Requirements
   3.2 Non-Functional Requirements
       3.2.1 Performance
       3.2.2 Security
       3.2.3 Reliability
       3.2.4 Usability
       3.2.5 Maintainability
   3.3 External Interface Requirements
       3.3.1 User Interfaces
       3.3.2 Hardware Interfaces
       3.3.3 Software Interfaces
       3.3.4 Communication Interfaces

4. Appendix
```

---

### Full SRS Example — Air Traffic Control (ATC) System
*(Nov-2024, May-2025 Q1 — 10 marks)*

**1. Introduction**

**1.1 Purpose**
This SRS describes the requirements for the Air Traffic Control (ATC) System. The system monitors and controls aircraft movement within a defined airspace, provides real-time position updates, and enables communication between controllers and pilots.

**1.2 Scope**
The ATC System will:
- Track real-time positions of all aircraft in the airspace
- Display flight paths on radar screens for controllers
- Enable two-way voice and data communication between controllers and pilots
- Issue alerts for potential collision risks
- Log all communications and aircraft movements

The system will NOT manage ground operations (taxiing, gate assignment) — those are handled by Airport Operations System.

**1.3 Definitions**
- **KLOC** — Thousand Lines of Code
- **ATC** — Air Traffic Control
- **Airspace** — Controlled sky region assigned to this ATC unit
- **IFR** — Instrument Flight Rules

**2. Overall Description**

**2.1 Product Perspective**
The ATC system is a standalone real-time system that integrates with radar hardware, radio communication equipment, and connects to national aviation authorities' flight planning databases.

**2.2 Product Functions**
- Aircraft tracking (real-time radar display)
- Flight path visualization
- Controller-to-pilot communication
- Conflict detection and alert
- Flight log generation

**2.3 User Classes**
| User | Description |
|---|---|
| Air Traffic Controller | Primary user — monitors radar, issues instructions |
| Supervisor | Oversees controller operations, handles emergencies |
| System Administrator | Manages system configuration and maintenance |
| Pilot | Receives and responds to ATC instructions via radio |

**2.4 Operating Environment**
- OS: Real-time Linux (RTOS)
- Hardware: Radar antenna, secondary surveillance radar, VHF radio
- 24×7 uptime required, zero planned downtime

**3. Specific Requirements**

**3.1 Functional Requirements**
- FR1: System shall display real-time aircraft positions on radar screen, refreshed every 4 seconds
- FR2: System shall show aircraft ID, altitude, speed, and heading for each tracked aircraft
- FR3: System shall allow controller to select an aircraft and view full flight details
- FR4: System shall enable voice communication between controller and specific aircraft
- FR5: System shall detect when two aircraft flight paths will conflict within 5 nautical miles and issue a visual + audio alert
- FR6: System shall allow controller to issue revised instructions (altitude change, heading change, hold pattern)
- FR7: System shall log all communications with timestamp, aircraft ID, and controller ID
- FR8: System shall generate flight logs at end of each shift

**3.2 Non-Functional Requirements**
- **Performance**: Radar refresh ≤ 4 seconds; alert generation ≤ 1 second after conflict detected
- **Reliability**: 99.999% uptime (≈ 5 minutes downtime per year); automatic failover to backup system
- **Security**: Only authenticated controllers can issue instructions; all communications encrypted
- **Usability**: Controller must be able to locate any aircraft within 3 seconds on radar display
- **Safety**: System must never suppress a collision alert even during peak load

**3.3 External Interface Requirements**
- **User Interface**: Full-screen radar display with touch and keyboard controls
- **Hardware Interface**: Connects to primary and secondary surveillance radar via standard ASTERIX protocol
- **Software Interface**: Integrates with National Flight Planning Database (REST API)
- **Communication Interface**: VHF radio system, ACARS (Aircraft Communications Addressing and Reporting System)

---

### SRS Example — LMS (Learning Management System)
*(May-2026 Q1a — 9 marks)*

**1.1 Purpose**
SRS for UG College LMS upgrade — adding examination conduction and result generation features to the existing notes and reference material system.

**2.2 Product Functions**
- Conduct online examinations with timer
- Auto-generate results after examination
- Display result to student, send to administration
- Continue existing note and reference material management

**3.1 Functional Requirements**
- FR1: System shall allow faculty to create online examination with MCQ, short answer, and essay questions
- FR2: System shall display exam to enrolled students at scheduled time
- FR3: System shall auto-evaluate MCQ and short answer questions
- FR4: System shall send completed essay answers to faculty for manual marking
- FR5: System shall compile marks and generate result report per student
- FR6: System shall notify students of results via registered email

**3.2 Non-Functional Requirements**
- **Performance**: System shall support 500 concurrent exam-takers without degradation
- **Security**: Students cannot access exam paper before scheduled start time
- **Availability**: 99.9% uptime during exam windows

---

### SRS Example — TravelGo Bus Reservation System
*(May-2026 Q1b — 9 marks)*

**1.1 Purpose**
SRS for TravelGo online bus reservation platform — enabling passengers to search routes, select seats, book tickets with instant confirmation; administrators to manage schedules, fares, and routes.

**3.1 Functional Requirements**
- FR1: Passenger searches available routes by source, destination, and date
- FR2: System displays available buses with seat map, fare, departure/arrival time
- FR3: Passenger selects seat(s) from interactive seat map
- FR4: System confirms booking and reserves seats in real time (prevents double booking)
- FR5: System generates ticket with QR code and sends to registered email/SMS
- FR6: Administrator adds, edits, or removes bus schedules and routes
- FR7: Administrator updates fares per route per bus

**3.2 Non-Functional Requirements**
- Seat reservation must complete within 3 seconds to prevent double-booking race condition
- System must handle 1000 concurrent booking requests during peak hours

---

## Chapter 2 — UML Diagrams

### 2.1 Use Case Diagram

**What it shows:** WHO uses the system and WHAT they do. It shows actors (users/external systems) and use cases (system features/functions).

**Key elements:**
```
Actor          — stick figure, someone who interacts with the system
Use Case       — oval shape, a function the system performs
Include        — <<include>> dotted arrow: A always includes B when A happens
Extend         — <<extend>> dotted arrow: B optionally extends A (conditional)
Association    — solid line: actor is connected to use case
System Boundary— rectangle: box containing all use cases
```

**Include vs Extend — the one rule to remember:**
- `<<include>>` = always happens (mandatory sub-step). Login always includes Validate Credentials.
- `<<extend>>` = optionally happens (conditional). Make Booking may extend Apply Promo Code.

---

### Use Case Diagram — Leave Management System
*(Nov-2024, May-2025 Q2 — 10 marks; May-2026 Q2a — 9 marks)*

**Actors:** Employee, HOD, Director, Registrar

**Use Cases:**
- Fill Timesheet (Employee)
- Apply for Leave (Employee) — includes Fill Timesheet
- View Leave Status (Employee)
- Review Leave Application (HOD) — includes Notify Employee
- Recommend Leave (HOD)
- Cancel Leave (HOD)
- Sanction Leave (Director)
- Reject Leave (Director)
- Manage Leave Records (Registrar)
- Generate Reports (Registrar)

```
                    +------------------------------------------+
                    |         Leave Management System          |
                    |                                          |
Employee ------- Fill Timesheet                               |
    |                                                          |
    +--------- Apply for Leave <<include>> Fill Timesheet     |
    |                                                          |
    +--------- View Leave Status                              |
                    |                                          |
HOD  ---------- Review Leave Application                      |
    |                                                          |
    +--------- Recommend Leave                                |
    |                                                          |
    +--------- Cancel Leave                                   |
                    |                                          |
Director ------ Sanction Leave                                |
    |                                                          |
    +--------- Reject Leave                                   |
                    |                                          |
Registrar ----- Manage Leave Records                         |
    |                                                          |
    +--------- Generate Reports                               |
                    +------------------------------------------+
```

---

### 2.2 Class Diagram

**What it shows:** The data structure of the system — classes (types of objects), their attributes (data), methods (actions), and relationships between classes.

**Key relationships:**
```
Association    — solid line: A has a B (Employee has Leave)
Aggregation    — hollow diamond: A is made of B (Department has Employees — employees exist independently)
Composition    — filled diamond: A owns B (Order has OrderItems — items can't exist without order)
Inheritance    — hollow triangle arrow: B is a type of A (PermanentEmployee extends Employee)
Dependency     — dashed arrow: A uses B temporarily
Multiplicity   — 1, 0..*, 1..*, 0..1 — how many of each
```

**Class Diagram — Leave Management System:**

```
+------------------+         +--------------------+         +------------------+
|    Employee      |         |   LeaveApplication |         |    HOD           |
+------------------+         +--------------------+         +------------------+
| -emp_id: int     |1    0..*| -app_id: int       |   1  1..| -hod_id: int     |
| -name: String    |---------|  -leave_type: String|--------|  -name: String    |
| -department:Str  |         | -from_date: Date   |         | -department:Str  |
| -role: String    |         | -to_date: Date     |         +------------------+
+------------------+         | -status: String    |         | +reviewLeave()   |
| +fillTimesheet() |         | -reason: String    |         | +recommendLeave()|
| +applyLeave()    |         +--------------------+         | +cancelLeave()   |
| +viewStatus()    |         | +submit()          |         +------------------+
+------------------+         | +getStatus()       |                |
                             +--------------------+                |
                                      |                   +------------------+
                                      |           1..1    |    Director      |
                                      +-------------------|  -dir_id: int    |
                                                          |  -name: String   |
                                                          +------------------+
                                                          | +sanctionLeave() |
                                                          | +rejectLeave()   |
                                                          +------------------+

+------------------+
|    Registrar     |
+------------------+
| -reg_id: int     |
| -name: String    |
+------------------+
| +manageRecords() |
| +generateReport()|
+------------------+
```

---

### 2.3 Activity Diagram

**What it shows:** The flow of activities/steps in a process — like a flowchart but for object-oriented systems. Shows decisions, parallel flows, and swimlanes.

**Key elements:**
```
Filled circle       — start node (initial state)
Circle with ring    — end node (final state)
Rounded rectangle   — activity (action)
Diamond             — decision node (if/else branch)
Thick bar           — fork (split into parallel) or join (merge parallel paths)
Swimlane            — vertical/horizontal lane showing which actor does each activity
```

---

### Activity Diagram — DTE Maharashtra CET Registration
*(Nov-2024, May-2025 Q2 OR — 10 marks)*

```
             [START]
                |
         Register on Website
                |
         Login with Credentials
                |
         Fill Personal, Academic, Category Details
                |
         Upload Documents
                |
         Pay Application Fee
         (Debit / Credit / Net Banking)
                |
           <Payment Successful?>
           /              \
         YES               NO
          |                 |
  Registration         Retry Payment
  Confirmed                 |
          |           (back to Pay step)
  Admit Card Notification
          |
  Download Admit Card
          |
  View Exam Schedule
          |
  Attend Exam
          |
  Result Declared
                |
             [END]
```

---

### Activity Diagram + Sequence Diagram — Training & Placement Cell
*(May-2026 Q2b — 9 marks)*

**Activity Diagram:**
```
[Swimlanes: Student | T&P Cell System | Company]

Student:
  → Register with personal/academic details, skill sets
  → Update profile when needed
  → Search for job openings
  → Apply for relevant positions

Company:
  → Register on platform with job opening details
  → Provide eligibility criteria
  → Search for suitable candidates

T&P Cell System:
  → Store and index all student profiles
  → Store company listings
  → Match students to job criteria
  → Notify students of new matching opportunities
```

**Sequence Diagram — Student Applies for Job:**
```
Student     T&P System    Company DB    Email Service
  |               |              |              |
  |--login()----->|              |              |
  |<--auth_ok-----|              |              |
  |--searchJobs(criteria)------->|              |
  |<--jobList(results)-----------|              |
  |--applyJob(job_id)----------->|              |
  |              |--saveApplication()-->|       |
  |              |<--app_id------------|       |
  |              |--sendConfirmation()-------->|
  |<--confirmationEmail-----------------------|
```

---

### 2.4 How to Identify Which Diagram to Draw

| If question says... | Draw this |
|---|---|
| "Who uses the system, what functions does it have" | Use Case Diagram |
| "Show classes, attributes, relationships" | Class Diagram |
| "Show flow of process, steps, decisions" | Activity Diagram |
| "Show interaction between objects over time, messages" | Sequence Diagram |
| "Show states of an object and transitions" | State Diagram |

---

## Questions from Past Papers

**Q1.** Prepare SRS in IEEE format for the Air Traffic Control (ATC) system that monitors aircraft positions, manages flight paths, and communicates between controllers and pilots. [10]

**Q2.** Draw the use case diagram and class diagram for the ABC College Leave Management System where employees apply for leave to HOD, who recommends to Director for sanction, and Registrar generates reports. [10]

**Q3.** Draw the activity diagram for DTE Maharashtra CET registration process — registration, documents upload, fee payment, admit card download, exam attendance, result declaration. [10]

**Q4.** Write SRS in IEEE format for LMS system that adds online exam and result generation features. [9]

**Q5.** Draw use case and class diagram for a leave management system where employees apply, managers approve or reject, and administrators manage leave policies. [9]

**Q6.** Draw activity diagram and sequence diagram for a Training and Placement Cell system where students register profiles, companies post openings, and the system matches them. [9]

---

## Answers — Concept Revision

**What is the difference between functional and non-functional requirements?**
Functional = what the system does (features, operations). Non-functional = how well it does it (performance, security, reliability, usability). Functional requirements are testable as "does it do X?" Non-functional as "does it do X within Y milliseconds?" Both are in Section 3 of IEEE SRS.

**What is the purpose of the system boundary in a use case diagram?**
It shows the scope of the system — what is inside (system responsibility) vs outside (actors, external systems). Anything touching the boundary from outside is an actor; anything inside is a use case.

**What is the difference between include and extend in use case diagrams?**
Include = mandatory. When use case A runs, B always runs as part of it. Extend = conditional. B may optionally extend A only when a specific condition is met. Example: "Make Payment" includes "Validate Card". "Apply Promo Code" extends "Make Payment" (only when user has a promo code).

**What makes a good SRS?**
- **Complete** — all requirements are stated
- **Consistent** — no contradictions between requirements
- **Unambiguous** — each requirement has exactly one interpretation
- **Verifiable** — each requirement can be tested
- **Traceable** — each requirement can be tracked through design and testing
