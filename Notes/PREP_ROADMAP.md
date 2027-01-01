# Preparation Roadmap — Full Picture

Two separate tracks. They never mix. Complete Track A first, then run Track B in parallel
with any remaining project work.

---

## The Two Tracks

| Track | What it is | Goal |
|---|---|---|
| **A — Project** | SentinelForge Django implementation | Ship the AI microservice, deepen Python/Django/MongoDB |
| **B — Interview** | Studyonly question banks | Answer any question confidently in a real interview |

They live in different folders. They stay there.

---

## Track A — Project: SentinelForge

### Where the study material lives

| File | What it covers | Status |
|---|---|---|
| [Notes/Django/01_foundations.md](Django/01_foundations.md) | Django setup, models, migrations, views, admin, manage.py | Done — read it |
| [Notes/Django/02_databases_rest.md](Django/02_databases_rest.md) | DRF, serializers, APIView levels 1-4, JWT, ViewSet, pagination | Done — read it |
| [Notes/Django/03_ai_dsa_advanced.md](Django/03_ai_dsa_advanced.md) | AI service architecture, OllamaClient, Celery, Laravel integration | Done — read it |
| [Notes/Django/04_mongodb_foundations.md](Django/04_mongodb_foundations.md) | MongoDB vs MySQL vocabulary, MongoEngine, CRUD, indexes, NoSQL security | Done — read it |
| [Notes/Django/05_mongodb_advanced_queries.md](Django/05_mongodb_advanced_queries.md) | Aggregation pipeline, TTL, pagination, IDOR prevention, production view | Done — read it |
| [Notes/Django/06_orm_advanced.md](Django/06_orm_advanced.md) | Q(), F(), annotate(), aggregate(), select_related, N+1 fix | Done — read it |
| [Notes/PrepareRV/Python/python_part1.md](PrepareRV/Python/python_part1.md) | Python syntax, functions, *args/**kwargs, recursion, modules | Done — read it |
| [Notes/PrepareRV/Python/python_part2.md](PrepareRV/Python/python_part2.md) | OOP, inheritance, decorators, generators, file I/O, exceptions, NumPy | Done — read it |
| [Notes/PrepareRV/DSA/dsa_part1.md](PrepareRV/DSA/dsa_part1.md) | Big-O, arrays, stacks, queues, linked lists, recursion | Done — read it |
| [Notes/PrepareRV/DSA/dsa_part2.md](PrepareRV/DSA/dsa_part2.md) | Trees, graphs, sorting, searching, hashing | Done — read it |
| [Notes/PrepareRV/DSA/dsa_dp.md](PrepareRV/DSA/dsa_dp.md) | Dynamic programming — Fibonacci, Knapsack, Coin Change, LCS, LIS | Done — read it |

### Implementation order (the 3-day sprint)

```
Day 1 — Django project setup + MongoDB connection
  ├── virtualenv, django-admin startproject, startapp
  ├── settings.py: MongoEngine connection, .env, CORS
  ├── AiAnalysis document (04_mongodb_foundations.md § CRUD)
  └── Verify: python manage.py shell → AiAnalysis.objects.all() works

Day 2 — REST API + Celery
  ├── DRF serializer for AiAnalysis
  ├── POST /api/analyses/ → create + dispatch Celery task
  ├── GET  /api/analyses/:id/ → status poll (with IDOR scope check)
  ├── GET  /api/analyses/ → paginated list (user-scoped)
  └── Celery worker: run_threat_analysis task → call OllamaClient → update record

Day 3 — Laravel integration + hardening
  ├── Http::post() call from Laravel ThreatController to Django service
  ├── Dashboard stats endpoint (05_mongodb_advanced_queries.md § aggregation)
  ├── TTL index setup for old analyses
  └── All IDOR checks, NoSQL injection guards verified (04_mongodb_foundations.md § Security)
```

### What Track A makes you ready to say in an interview

- "I built a Django microservice called by Laravel via HTTP that uses MongoDB for flexible AI output storage"
- "Used Celery + Redis so the analysis runs async — Laravel gets 202 immediately and polls for status"
- "Applied IDOR prevention by scoping every MongoDB query with `requested_by=request.user.id`"
- "Used Q() and annotate() for the dashboard analytics endpoint"

---

## Track B — Interview Prep

### Priority order (by how many real interviewers asked it)

These are ordered by question volume from the Q&A files — highest volume = study first.
Every file is in `Notes/Studyonly/My Work/Questions-&-Answers/`.

| Priority | Topic | Real questions | File |
|:-:|---|:-:|---|
| 1 | AI / LLM / ML | 80 | [ai-llm-ml-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/ai-llm-ml-questions-answers.md) |
| 2 | Node.js | 52 + 39 revision | [nodejs-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/nodejs-questions-answers.md) |
| 3 | React / Next.js | 37 | [react-nextjs-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/react-nextjs-questions-answers.md) |
| 4 | JavaScript | 32 + 1 | [javascript-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/javascript-questions-answers.md) |
| 5 | Security & Auth | 28 + 4 | [security-auth-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/security-auth-questions-answers.md) |
| 6 | Docker / CI/CD / Git | 25 | [docker-cicd-git-testing-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/docker-cicd-git-testing-questions-answers.md) |
| 7 | AWS | 22 | [aws-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/aws-questions-answers.md) |
| 8 | Databases & SQL | 14 + 4 | [databases-sql-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/databases-sql-questions-answers.md) |
| 9 | Architecture / System Design | 11 + 7 | [architecture-system-design-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/architecture-system-design-questions-answers.md) |
| 10 | Laravel | 15 | [laravel-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/laravel-questions-answers.md) |
| 11 | Web & HTTP | 10 + 1 | [web-http-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/web-http-questions-answers.md) |
| 12 | PHP | 10 | [php-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/php-questions-answers.md) |
| 13 | Python | 8 | [python-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/python-questions-answers.md) |
| 14 | DSA / Coding | 7 | [coding-dsa-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/coding-dsa-questions-answers.md) |
| 15 | TypeScript | 6 | [typescript-questions-answers.md](Studyonly/My%20Work/Questions-%26-Answers/typescript-questions-answers.md) |

### Company-specific raw questions (after finishing the Q&A files)

These contain questions that real candidates reported at specific companies.
Go through them after the main Q&A files — they are raw signal, not full answers.

**High value (most questions):**
- [Accenture AI-LLM](Studyonly/Online%20Fetched%20Questions/Accenture/AI-LLM/) — 30 questions across 2 rounds
- [EZ Works React-NextJS](Studyonly/Online%20Fetched%20Questions/EZ-Works/React-NextJS/) — 19 questions
- [ZS AI-LLM](Studyonly/Online%20Fetched%20Questions/ZS/AI-LLM/) — 11 questions
- [rtCamp Docker-CICD-Git](Studyonly/Online%20Fetched%20Questions/rtCamp/Docker-CICD-Git/) — 5 questions
- [American Express React-NextJS](Studyonly/Online%20Fetched%20Questions/American-Express/React-NextJS/) — 7 questions

**Company L1 files (already curated with answers):**
- [Algoworks](Studyonly/Companies-Interview/Algoworks-L1-Questions.md), [TCS](Studyonly/Companies-Interview/TCS-L1-Questions.md), [Persistent](Studyonly/Companies-Interview/Persistent-Systems-L1-Questions.md), [Wipro](Studyonly/Companies-Interview/Wipro-L1-Questions.md), [Kyndryl](Studyonly/Companies-Interview/Kyndryl-L1-Questions.md)

### What Track B makes you ready to say

- Any Node.js/JS question thrown at you: event loop, promises, closures, prototype chain
- React hooks, lifecycle, Virtual DOM, Context vs Redux, SSR vs CSR
- JWT lifecycle, OAuth, CORS, XSS, SQL injection — all security basics
- Docker compose, CI/CD pipelines, git rebase vs merge
- RAG, vector databases, embeddings, fine-tuning vs prompting, agents (AI/LLM — most asked topic)

---

## The Rule That Keeps Both Tracks Clean

| If you are... | Open... | Never open... |
|---|---|---|
| Implementing Django service | Track A files only | Studyonly files |
| Studying for interviews | Track B files only | Django/PrepareRV files |
| In a Node.js interview | Studyonly Q&A only | SentinelForge notes |
| In a Laravel/Python interview | Both tracks' content is relevant | — |

The overlap point: **AI/LLM** — Track A (you built one) and Track B (most-asked topic) both cover it. That overlap is intentional and is your strongest interview story.

---

## Track A Completion Tells You Are Ready

- [ ] Django service runs locally on port 8001
- [ ] POST /api/analyses/ returns 202 with task_id
- [ ] GET /api/analyses/:id/ returns status + result after Celery processes
- [ ] Laravel can call Django and get results back
- [ ] Dashboard stats endpoint returns per-severity breakdown

## Track B Completion Tells You Are Ready

- [ ] Can answer every question in all 15 Q&A files without opening the file
- [ ] Can answer at least 2 company-specific files from memory
- [ ] Can whiteboard a system design for a URL shortener or rate limiter
- [ ] Can write a working promise chain and explain the output without running it
