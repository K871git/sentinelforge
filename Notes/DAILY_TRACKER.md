# Daily Study Tracker

Use this alongside PREP_ROADMAP.md.  
Tick boxes as you finish. Move to the next item. Don't skip steps — depth before breadth.

**Session format (each day, 2 slots):**
- **Morning slot** → Project work (Track A) or Revision of previous topic
- **Evening slot** → Interview Q&A (Track B), ordered by priority

---

## PHASE 1 — Project Sprint (Days 1–3)
> Goal: Django AI service working end-to-end.
> Evening slots: use for Node.js fundamentals (highest volume topic).

### Day 1 — Django + MongoDB Foundation

**Morning — Project**
- [ ] Create virtualenv, `django-admin startproject sentinel_ai`
- [ ] Install: `djangorestframework mongoengine djongo celery redis python-decouple`
- [ ] `settings.py`: MongoEngine connect, `.env` setup, CORS headers
- [ ] Write `AiAnalysis` document from `04_mongodb_foundations.md`
- [ ] Run shell: `AiAnalysis.objects.create()` and `AiAnalysis.objects.all()` — confirm MongoDB working

**Evening — Track B: Node.js, top questions**
- [ ] Read: What is Node.js? (V8, libuv, non-blocking) — `nodejs-questions-answers.md` Q1
- [ ] Read: Event loop — phases, microtask queue, process.nextTick — Q2
- [ ] Read: setTimeout vs setImmediate vs process.nextTick — Q3
- [ ] Read: Streams and Buffer — Q4
- [ ] Summarize in your own words: what happens when `fs.readFile()` is called

---

### Day 2 — REST API + Celery

**Morning — Project**
- [ ] DRF serializer for `AiAnalysis` (use `02_databases_rest.md`)
- [ ] `POST /api/analyses/` — create document + dispatch `run_threat_analysis.delay()`
- [ ] `GET /api/analyses/:id/` — poll status, IDOR check: `filter(id=id, requested_by=user_id)`
- [ ] `GET /api/analyses/` — paginated list, user-scoped
- [ ] Celery worker: connect Redis, process job, call OllamaClient, update status

**Evening — Track B: Node.js, continued**
- [ ] Read: Modules — CommonJS vs ESM, require vs import — Q5
- [ ] Read: Middleware in Express — Q6
- [ ] Read: Error handling in Express — Q7
- [ ] Read: `cluster` module and worker threads — Q8
- [ ] Read: Memory leaks in Node.js — Q9

---

### Day 3 — Laravel Integration + Hardening

**Morning — Project**
- [ ] `OllamaClient`: `_parse_json_response()` — strip markdown fences, safe JSON parse
- [ ] Laravel `ThreatController`: `Http::post()` to Django, handle 202, store `task_id`
- [ ] Dashboard stats endpoint: aggregation pipeline (see `05_mongodb_advanced_queries.md`)
- [ ] TTL index on `AiAnalysis.created_at` (auto-delete old records)
- [ ] Test all IDOR scopes — every query has `requested_by=user_id`

**Evening — Track B: Node.js, continued**
- [ ] Read: Promises — states, `.then()` chaining, `.catch()`, `.finally()` — Q10
- [ ] Read: async/await vs Promises — Q11
- [ ] Read: Promise.all vs Promise.allSettled vs Promise.race — Q12
- [ ] Read: `util.promisify` — Q13
- [ ] Read: Node.js security — injection, env secrets, rate limiting — Q14

---

## PHASE 2 — JavaScript Deep Dive (Days 4–7)
> Project: SentinelForge features, bug fixing, code review.
> Morning: review yesterday's interview questions (say answers aloud — no notes).
> Evening: new interview questions.

### Day 4 — JavaScript Core

**Morning — Revision**
- [ ] Say aloud: Event loop phases (no notes)
- [ ] Say aloud: Promise.all vs Promise.race behavior
- [ ] Say aloud: difference between `require()` and `import`

**Evening — Track B: JavaScript Q&A**
- [ ] Read: `var` vs `let` vs `const` — scope, hoisting, TDZ — Q1-Q3
- [ ] Read: Closures — definition, classic loop bug, practical use — Q4
- [ ] Read: `this` keyword — global, method, arrow fn, bind/call/apply — Q5
- [ ] Read: Prototype and prototype chain — Q6
- [ ] Read: Hoisting — variable vs function — Q7

---

### Day 5 — JavaScript Output & Tricky Questions

**Morning — Revision**
- [ ] Say aloud: what is a closure (and give an example)
- [ ] Say aloud: how `this` behaves in arrow functions vs regular functions
- [ ] Write on paper: the classic `var i` loop bug + fix

**Evening — Track B: JavaScript Q&A continued**
- [ ] Read: Event delegation — Q8
- [ ] Read: Debounce vs throttle — Q9
- [ ] Read: Shallow copy vs deep copy (`Object.assign` vs spread vs `structuredClone`) — Q10
- [ ] Read: Generators and iterators — Q11
- [ ] Read: WeakMap vs Map, WeakSet vs Set — Q12
- [ ] Read: `Symbol`, `BigInt` — when and why — Q13

---

### Day 6 — React Core

**Morning — Revision**
- [ ] Say aloud: debounce definition (+ give real use case)
- [ ] Say aloud: shallow vs deep copy — difference with nested objects

**Evening — Track B: React/Next.js Q&A**
- [ ] Read: React vs Next.js (CSR vs SSR vs SSG) — Q1
- [ ] Read: All hooks and their use cases — `useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`, `useContext` — Q2
- [ ] Read: `useCallback` vs `useMemo` — Q3
- [ ] Read: Virtual DOM and reconciliation (diffing algorithm) — Q4
- [ ] Read: React Context vs Redux — when to use each — Q5

---

### Day 7 — React Advanced + Rest Day

**Morning — Revision**
- [ ] Say aloud: Virtual DOM reconciliation process
- [ ] Say aloud: `useCallback` vs `useMemo` — what each memoizes
- [ ] Say aloud: when to reach for Redux over Context

**Evening — Track B: React/Next.js continued**
- [ ] Read: Higher-order components (HOC) — Q6
- [ ] Read: Controlled vs uncontrolled components — Q7
- [ ] Read: React performance optimization (`React.memo`, lazy loading, suspense) — Q8
- [ ] Read: Next.js rendering modes (SSR, SSG, ISR, Server Components) — Q9
- [ ] Read: Next.js App Router vs Pages Router — Q10

---

## PHASE 3 — Security + Auth + Docker (Days 8–12)

### Day 8 — Security Core

**Morning — Revision**
- [ ] Say aloud: difference between SSR and SSG — when to use each
- [ ] Say aloud: what does `React.memo` do and when does it not help

**Evening — Track B: Security & Auth Q&A**
- [ ] Read: JWT — structure (header.payload.signature), how auth works, never put secrets in payload — Q1
- [ ] Read: Securing a Node.js API — HTTPS, input validation, rate limiting, CORS, headers — Q2
- [ ] Read: XSS — what it is, how to prevent (sanitize, CSP, `httpOnly` cookies) — Q3
- [ ] Read: SQL injection — parameterized queries, ORM protection — Q4
- [ ] Read: CORS — what it blocks, `Access-Control-Allow-Origin`, preflight request — Q5

---

### Day 9 — Security Advanced

**Morning — Revision**
- [ ] Say aloud: JWT signing vs encryption — difference
- [ ] Say aloud: CORS preflight flow — what triggers it, what headers are involved

**Evening — Track B: Security & Auth continued**
- [ ] Read: OAuth 2.0 flow — authorization code, implicit, client credentials — Q6
- [ ] Read: Refresh token vs access token — Q7
- [ ] Read: `httpOnly` vs `secure` cookie flags — Q8
- [ ] Read: Rate limiting strategies — Q9
- [ ] Read: Password hashing — bcrypt, salt rounds, why not MD5 — Q10

---

### Day 10 — Docker Core

**Morning — Revision**
- [ ] Say aloud: OAuth authorization code flow — step by step
- [ ] Say aloud: difference between refresh token and access token, why two tokens

**Evening — Track B: Docker/CI/CD/Git Q&A**
- [ ] Read: Docker container vs VM — Q1
- [ ] Read: `Dockerfile` — `FROM`, `RUN`, `COPY`, `CMD` vs `ENTRYPOINT` — Q2
- [ ] Read: docker-compose — multi-container apps, networking, volumes — Q3
- [ ] Read: Docker layers and image caching — Q4
- [ ] Read: Git rebase vs merge — Q5

---

### Day 11 — CI/CD + Git

**Morning — Revision**
- [ ] Say aloud: difference between `CMD` and `ENTRYPOINT` in Dockerfile
- [ ] Say aloud: what does `docker-compose up` do — service startup order

**Evening — Track B: Docker/CI/CD/Git continued**
- [ ] Read: GitHub Actions — workflow, triggers, jobs, steps — Q6
- [ ] Read: git revert vs git reset — Q7
- [ ] Read: git cherry-pick — Q8
- [ ] Read: CI vs CD — difference, what each checks — Q9
- [ ] Read: Zero-downtime deployment strategies (blue-green, rolling, canary) — Q10

---

### Day 12 — Revision Day

**Morning + Evening — Full revision**
- [ ] Go through Security Q&A — answer each question aloud before reading
- [ ] Go through Docker Q&A — same
- [ ] Mark any question you stumbled on — revisit that section
- [ ] Read 2 company L1 files: [Wipro](Studyonly/Companies-Interview/Wipro-L1-Questions.md) + [Kyndryl](Studyonly/Companies-Interview/Kyndryl-L1-Questions.md)

---

## PHASE 4 — AI/LLM + AWS (Days 13–18)
> AI/LLM has 80 questions — highest volume. Split over 4 days.

### Day 13 — AI/LLM Foundations

**Morning — Revision**
- [ ] Say aloud: Generative AI vs Agentic AI
- [ ] Say aloud: RAG — indexing phase + query phase, step by step

**Evening — Track B: AI/LLM Q&A, Part 1**
- [ ] Read: Generative AI vs Agentic AI — Q1
- [ ] Read: How RAG works behind the scenes — Q2
- [ ] Read: Fine-tuning vs prompt engineering — Q3
- [ ] Read: What is an embedding? What is a vector database? — Q4
- [ ] Read: Hallucination — why it happens, how to reduce — Q5
- [ ] Read: Tokens — what they are, how LLMs count them — Q6
- [ ] Read: Temperature and top-p — Q7

---

### Day 14 — AI/LLM Architecture

**Morning — Revision**
- [ ] Say aloud: RAG indexing vs query time — what happens at each
- [ ] Say aloud: difference between fine-tuning and RAG — when to use which

**Evening — Track B: AI/LLM Q&A, Part 2**
- [ ] Read: Transformer architecture — attention mechanism — Q8
- [ ] Read: LangChain — chains, agents, tools, memory — Q9
- [ ] Read: Function calling in LLMs — Q10
- [ ] Read: Prompt engineering techniques — CoT, few-shot, zero-shot — Q11
- [ ] Read: Context window — what happens when exceeded — Q12
- [ ] Read: LLM evaluation — BLEU, ROUGE, human eval — Q13

---

### Day 15 — AI/LLM Practical + Production

**Morning — Revision**
- [ ] Say aloud: how transformer attention works (at a conceptual level)
- [ ] Say aloud: LangChain agent — what it does, how it decides next action

**Evening — Track B: AI/LLM Q&A, Part 3**
- [ ] Read: Semantic search vs keyword search — Q14
- [ ] Read: Chunking strategies for RAG — Q15
- [ ] Read: Re-ranking — what it is and why — Q16
- [ ] Read: Guardrails — preventing harmful outputs — Q17
- [ ] Read: Multi-modal LLMs — Q18
- [ ] Read: Model quantization — Q19
- [ ] Read: Ollama — local model serving — Q20

---

### Day 16 — AI/LLM Company Questions

**Morning — Revision**
- [ ] Say aloud: semantic vs keyword search — what makes embedding-based search better
- [ ] Say aloud: chunking strategy trade-offs (small vs large chunks)

**Evening — Track B: AI/LLM, remaining questions + company files**
- [ ] Read: remaining AI/LLM Q&A questions (Q21 onwards)
- [ ] Read: [Accenture AI-LLM Dec 2025](Studyonly/Online%20Fetched%20Questions/Accenture/AI-LLM/Accenture-AI-LLM-Questions-Dec-2025.md)
- [ ] Read: [Accenture AI-LLM Nov 2025](Studyonly/Online%20Fetched%20Questions/Accenture/AI-LLM/Accenture-AI-LLM-Questions-Nov-2025.md)
- [ ] Read: [ZS AI-LLM](Studyonly/Online%20Fetched%20Questions/ZS/AI-LLM/ZS-AI-LLM-Questions.md)

---

### Day 17 — AWS Core

**Morning — Revision**
- [ ] Say aloud: what is RAG — full flow in 90 seconds
- [ ] Say aloud: fine-tuning vs RAG — give a real scenario for each

**Evening — Track B: AWS Q&A**
- [ ] Read: EC2 vs Lambda vs ECS — Q1
- [ ] Read: S3 — storage classes, lifecycle policies, presigned URLs — Q2
- [ ] Read: RDS vs DynamoDB — Q3
- [ ] Read: VPC — subnets, security groups, NACLs — Q4
- [ ] Read: Load balancer — ALB vs NLB, target groups — Q5
- [ ] Read: IAM — users, roles, policies, principle of least privilege — Q6
- [ ] Read: CloudWatch — logs, metrics, alarms — Q7

---

### Day 18 — AWS Advanced + Architecture

**Morning — Revision**
- [ ] Say aloud: EC2 vs Lambda — when is each the right choice
- [ ] Say aloud: S3 presigned URL — what it is, security use case

**Evening — Track B: AWS continued + Architecture Q&A**
- [ ] Read: SQS vs SNS — pub/sub vs queue, dead-letter queues — Q8
- [ ] Read: API Gateway — Q9
- [ ] Read: CDN (CloudFront) — edge caching, cache invalidation — Q10
- [ ] Read: Architecture/SD Q&A — all 11+ questions
- [ ] Focus: Monolith vs Microservices vs Serverless, MERN architecture, REST vs GraphQL

---

## PHASE 5 — Databases + Laravel + Web (Days 19–22)

### Day 19 — Databases & SQL

**Morning — Revision**
- [ ] Say aloud: SQS vs SNS — which for which use case
- [ ] Say aloud: how CDN edge caching works (request flow with cache hit vs miss)

**Evening — Track B: Databases & SQL Q&A**
- [ ] Read: all 14+ database questions
- [ ] Focus: slow query optimization (EXPLAIN, indexes), N+1 problem, normalization, transactions, ACID
- [ ] Cross-reference: compare MySQL (from project) vs PostgreSQL vs MongoDB — know all three

---

### Day 20 — Laravel + PHP

**Morning — Revision**
- [ ] Say aloud: ACID properties — what each means with real examples
- [ ] Say aloud: how you would add an index to fix a slow query (SQL steps)

**Evening — Track B: Laravel + PHP Q&A**
- [ ] Read: Laravel questions — all 15
- [ ] Read: PHP questions — all 10
- [ ] Focus: Eloquent vs Query Builder, middleware, service container, facades, Sanctum
- [ ] Note: this is the area where your SentinelForge project gives real examples — use them

---

### Day 21 — Web & HTTP + TypeScript

**Morning — Revision**
- [ ] Say aloud: Laravel service container — what problem it solves
- [ ] Say aloud: difference between Eloquent and Query Builder — when to use each

**Evening — Track B: Web/HTTP + TypeScript Q&A**
- [ ] Read: Web/HTTP questions — HTTP methods, idempotency, status codes, HTTPS/TLS, HTTP/2
- [ ] Read: TypeScript questions — types vs interfaces, generics, decorators, enums
- [ ] Read: [Web3Dev TypeScript](Studyonly/Online%20Fetched%20Questions/Web3Dev/TypeScript/Web3Dev-TypeScript-Questions.md)

---

### Day 22 — Python + DSA + Coding

**Morning — Revision**
- [ ] Say aloud: HTTP 200 vs 201 vs 204 vs 400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 500 — know all
- [ ] Say aloud: TypeScript `interface` vs `type` — actual difference with generics example

**Evening — Track B: Python + DSA/Coding Q&A**
- [ ] Read: Python Q&A — all 8 questions
- [ ] Read: DSA/Coding Q&A — all 7 questions
- [ ] Cross-reference: DSA Q&A here vs your deep PrepareRV/DSA files — they should now feel easy
- [ ] Practice: write a binary search, BFS, and one DP problem from memory

---

## PHASE 6 — Company-Specific + Full Review (Days 23–28)

### Day 23 — Company L1 Files

- [ ] Read: [Algoworks L1](Studyonly/Companies-Interview/Algoworks-L1-Questions.md) — Node.js, Promises, Microservices, AWS Lambda, SQL, TS
- [ ] Read: [TCS L1](Studyonly/Companies-Interview/TCS-L1-Questions.md)
- [ ] Read: [Persistent Systems L1](Studyonly/Companies-Interview/Persistent-Systems-L1-Questions.md)

### Day 24 — Company L1 Files Continued

- [ ] Read: [Deloitte L1](Studyonly/Companies-Interview/Deloitte-L1-Questions.md)
- [ ] Read: [Wipro L1](Studyonly/Companies-Interview/Wipro-L1-Questions.md)
- [ ] Read: [Hitachi L1](Studyonly/Companies-Interview/Hitachi-L1-Questions.md)
- [ ] Read: [UST L1](Studyonly/Companies-Interview/UST-L1-Questions.md)

### Day 25 — Online Fetched Questions: Node.js companies

- [ ] [Bajaj Finserv Node.js](Studyonly/Online%20Fetched%20Questions/Bajaj-Finserv/Node.js/Bajaj-Finserv-Node.js-Questions.md)
- [ ] [Technovert Node.js](Studyonly/Online%20Fetched%20Questions/Technovert/Node.js/Technovert-Node.js-Questions.md)
- [ ] [TCS Node.js](Studyonly/Online%20Fetched%20Questions/TCS/Node.js/TCS-Node.js-Questions.md)
- [ ] [One97 Paytm Node.js](Studyonly/Online%20Fetched%20Questions/One97-Paytm/Node.js/One97-Paytm-Node.js-Questions.md)
- [ ] [Web3Dev Node.js](Studyonly/Online%20Fetched%20Questions/Web3Dev/Node.js/Web3Dev-Node.js-Questions.md)

### Day 26 — Online Fetched Questions: React companies

- [ ] [EZ Works React-NextJS](Studyonly/Online%20Fetched%20Questions/EZ-Works/React-NextJS/EZ-Works-React-NextJS-Questions.md) — 19 questions
- [ ] [American Express React-NextJS](Studyonly/Online%20Fetched%20Questions/American-Express/React-NextJS/American-Express-React-NextJS-Questions.md)
- [ ] [AST Consulting React-NextJS](Studyonly/Online%20Fetched%20Questions/AST-Consulting/React-NextJS/AST-Consulting-React-NextJS-Questions.md)
- [ ] [TCS React-NextJS](Studyonly/Online%20Fetched%20Questions/TCS/React-NextJS/TCS-React-NextJS-Questions.md)

### Day 27 — Online Fetched Questions: Docker + Auth

- [ ] [rtCamp Docker](Studyonly/Online%20Fetched%20Questions/rtCamp/Docker-CICD-Git/rtCamp-Docker-CICD-Git-Questions.md) — 5 questions
- [ ] [Inorg Global Docker](Studyonly/Online%20Fetched%20Questions/Inorg-Global/Docker-CICD-Git/Inorg-Global-Docker-CICD-Git-Questions.md)
- [ ] [HashedIn by Deloitte Docker](Studyonly/Online%20Fetched%20Questions/HashedIn-by-Deloitte/Docker-CICD-Git/HashedIn-by-Deloitte-Docker-CICD-Git-Questions.md)
- [ ] [Visa Docker](Studyonly/Online%20Fetched%20Questions/Visa/Docker-CICD-Git/Visa-Docker-CICD-Git-Questions.md)
- [ ] [American Express Auth](Studyonly/Online%20Fetched%20Questions/American-Express/Authentication-JWT/American-Express-Authentication-JWT-Questions.md)

### Day 28 — Final Mock + Gap Check

**Morning — Mock yourself**
- [ ] Pick any 10 questions from any Q&A file — answer aloud with no notes
- [ ] Pick 5 questions from any company L1 file — answer aloud
- [ ] Note every question you got wrong or shaky on

**Evening — Fill gaps**
- [ ] Re-read every section you marked as shaky
- [ ] Open `all-technologies-questions-priority.html` in browser — scan for anything missed
- [ ] Read `ai-llm-ml-youtube-videos.md` for any remaining AI/LLM content
- [ ] Review your SentinelForge project — summarize it as a 2-minute interview story

---

## Progress Summary

| Phase | Days | Track A | Track B | Done? |
|---|---|---|---|---|
| 1 — Project Sprint | 1–3 | Django service end-to-end | Node.js core | [ ] |
| 2 — JavaScript | 4–7 | SentinelForge fixes | JS + React/Next.js | [ ] |
| 3 — Security + Docker | 8–12 | Review project security | Security/Auth + Docker/CI/CD | [ ] |
| 4 — AI/LLM + AWS | 13–18 | — | AI/LLM (80 Q) + AWS | [ ] |
| 5 — Databases + Laravel | 19–22 | — | DB/SQL + Laravel + Web + TS + Python | [ ] |
| 6 — Company-specific | 23–28 | — | Company files + full mock | [ ] |

---

## Rules for Using This File

1. **Tick a box only when you can say the answer out loud from memory** — not just "I read it"
2. **Never skip a day's morning revision** — it is what moves knowledge from short-term to long-term
3. **One phase at a time** — do not jump to Phase 4 AI topics because they sound interesting
4. **When you apply for a role, check the company's file first** — it may be in `Companies-Interview/` or `Online Fetched Questions/`
5. **The project story is your strongest interview asset** — know it cold: what you built, why Django, why MongoDB, how Celery works, what IDOR means
