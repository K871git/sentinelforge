# FCC510MJ — Fundamentals of Cloud Computing | Part 2
> Unit 4: Cloud Security & Governance | Unit 5: Cloud Services & Deployment Patterns
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 4 — Cloud Security and Governance

## 4.1 Shared Responsibility Model — Most Exam-Asked Topic

**Core idea:** Security in the cloud is split between the Cloud Provider and You (the customer).

```
"Security OF the cloud"  ←  Provider's job
"Security IN the cloud"  ←  Customer's job
```

```
IaaS (e.g., EC2):
  Customer:  OS patching, app security, data encryption, network config, IAM
  Provider:  Physical hardware, data center, hypervisor, network infrastructure

PaaS (e.g., App Engine):
  Customer:  App code, data, user access management
  Provider:  OS, middleware, runtime, infrastructure + above

SaaS (e.g., Gmail):
  Customer:  Who has accounts, what data you put in
  Provider:  Everything else — app, OS, infrastructure, all of it
```

**Practical rule:** The more "as a service" you use, the LESS you manage, but the LESS control you have.

---

## 4.2 Cloud Threat Landscape

| Threat | Description | Mitigation |
|--------|-------------|-----------|
| **Account hijacking** | Stolen credentials give attacker full control | MFA, strong passwords, monitor login activity |
| **Insecure APIs** | Public APIs exposed without authentication | API keys, OAuth, rate limiting, WAF |
| **Data breaches** | Misconfigured S3 buckets, exposed DBs | Encryption, access policies, least privilege |
| **Insider threats** | Malicious or careless employees | Role-based access, audit logs, separation of duties |
| **DDoS attacks** | Flood of traffic overwhelms service | AWS Shield, Cloudflare, rate limiting, CDN |
| **Misconfiguration** | #1 cloud risk — wrong settings expose resources | CSPM tools, automated compliance checks |
| **Supply chain attacks** | Compromised dependencies/third-party services | Software composition analysis, signed packages |

---

## 4.3 IAM Best Practices

**IAM (Identity and Access Management)** = controls who can do what to which resources.

**Principle of Least Privilege:** Grant only the minimum permissions needed to do the job. Nothing more.

```
Bad:  Give developer AdministratorAccess because "it's easier"
Good: Give developer only the specific S3 and Lambda permissions they need
```

**Key IAM Best Practices:**
1. **Never use root account** for daily work — create IAM users
2. **Enable MFA (Multi-Factor Authentication)** on all accounts especially root
3. **Use Roles, not access keys** for EC2/Lambda to access other AWS services
4. **Rotate access keys** regularly (or avoid them — use roles instead)
5. **Use groups** to manage permissions (not individual user policies)
6. **Enable CloudTrail** — log every API call made in your account
7. **Review permissions regularly** — remove unused users/roles

**RBAC (Role-Based Access Control):**
```
Roles: Admin → Full access
       Developer → EC2, S3, Lambda read/write
       Auditor → Read-only on everything
       Finance → Cost Explorer only
```

---

## 4.4 Encryption

### Encryption at Rest:
Data encrypted when stored on disk. Even if physical disk stolen → useless without key.

```
SSE (Server-Side Encryption):
  SSE-S3  → AWS manages keys automatically
  SSE-KMS → You manage keys via AWS KMS
  SSE-C   → You provide and manage the key yourself

S3 example:
  aws s3 cp file.txt s3://my-bucket/ --sse aws:kms
```

### Encryption in Transit:
Data encrypted as it moves over the network.

```
TLS (Transport Layer Security) = HTTPS
  - Certificate from CA (Certificate Authority)
  - All data encrypted between client and server
  - AWS enforces TLS 1.2+ on most services
```

### Key Management:
| Service | What |
|---------|------|
| **KMS (Key Management Service)** | Create, manage, rotate encryption keys. Audit key usage. AWS managed or customer managed |
| **HSM (Hardware Security Module)** | Dedicated hardware for cryptographic operations. FIPS 140-2 compliant. Used in AWS CloudHSM |

**KMS vs CloudHSM:**
- KMS: Shared service, easy, most use cases
- CloudHSM: Dedicated hardware, compliance requirements (financial, government)

---

## 4.5 Network Security

```
VPC (Virtual Private Cloud):
  Your isolated network in the cloud
  
  Internet Gateway ──→ Public Subnet (web servers, load balancers)
                              ↓
                       Private Subnet (databases, app servers)
                              ↓
                       NAT Gateway (private → internet, no inbound)
```

| Security Control | What | Level | Stateful? |
|-----------------|------|-------|-----------|
| **Security Groups** | Virtual firewall for EC2 instances | Instance level | Yes (allow return traffic automatically) |
| **NACLs (Network ACLs)** | Firewall for subnets | Subnet level | No (must explicitly allow return traffic) |
| **WAF (Web Application Firewall)** | Block SQL injection, XSS, bad bots | Application layer (L7) | — |
| **DDoS Protection** | AWS Shield Standard (free) / Advanced (paid) | Network + App | — |

**Security Group vs NACL:**
```
Security Group (SG):         NACL:
  - Instance level             - Subnet level
  - Stateful (auto return)     - Stateless (must allow both ways)
  - Only ALLOW rules           - ALLOW + DENY rules
  - Evaluated all at once      - Evaluated in order (lowest number first)
```

---

## 4.6 Compliance Frameworks

| Framework | Who | What |
|-----------|-----|------|
| **GDPR** | EU-based users' data | Personal data protection, right to delete, data residency, 72-hour breach notification |
| **HIPAA** | US healthcare | Patient health information (PHI) must be encrypted, access logged, minimum necessary |
| **PCI-DSS** | Anyone taking card payments | Credit card data protection, encrypted storage, regular audits |
| **ISO 27001** | General | International information security management standard |
| **SOC 2** | SaaS companies | Security, availability, confidentiality, processing integrity |

**Cloud compliance approach:**
- Use only compliant regions (AWS Frankfurt for GDPR, AWS GovCloud for US gov)
- Enable logging (CloudTrail, Config)
- Encrypt all sensitive data
- Conduct regular audits and penetration tests

---

## 4.7 Cloud Governance

**Cloud Governance** = policies, processes, and guardrails to control cloud usage across an org.

```
AWS Organizations:
  Root Account
  ├── Management Account
  ├── Dev OU (Organizational Unit)
  │   ├── Dev Account 1
  │   └── Dev Account 2
  ├── Prod OU
  │   └── Prod Account
  └── Finance OU

SCP (Service Control Policies):
  Applied to OUs → limit what accounts inside CAN do
  Example: "Prod OU cannot use any region outside ap-south-1"
  Example: "No account can disable CloudTrail"
```

**Cost Governance:**
- **Tagging:** Tag every resource (env=prod, team=backend) → track costs per team
- **Budgets:** Set alerts when spend exceeds threshold
- **Cost Explorer:** Analyze spending trends
- **Reserved Instances / Savings Plans:** Commit to 1-3 years for 30-70% discount

---

### Questions — Unit 4

**Q1.** Explain the Shared Responsibility Model for IaaS, PaaS, and SaaS. For AWS EC2, list 5 things the customer is responsible for and 5 things AWS is responsible for.

**Q2.** What is the difference between Security Groups and NACLs in AWS? A web server in a public subnet should allow HTTP (80) and HTTPS (443) from internet and SSH (22) only from your office IP. Configure both SG and NACL rules.

**Q3.** Explain encryption at rest vs encryption in transit. What is SSE-KMS? When would you use CloudHSM instead of KMS?

**Q4.** A hospital in India is moving patient records to AWS. What compliance requirements apply? List the security controls they must implement. Which AWS region should they choose?

**Q5.** What is MFA? Why is it critical for cloud accounts? Describe what an attacker can do if they steal an AWS root account password but MFA is enabled vs not enabled.

**Q6.** What is a WAF? What attacks does it protect against? How is it different from a Security Group?

---

# UNIT 5 — Cloud Services and Deployment Patterns

## 5.1 Serverless Computing — FaaS

**Serverless** = you write functions, cloud runs them. No servers to manage, provision, or patch. You pay per invocation + execution time.

```
Traditional: Deploy app → VM running 24/7 → pay even when idle
Serverless:  Deploy function → runs ONLY when triggered → pay only for execution
```

**AWS Lambda:**
```
Trigger → Lambda Function → Response

Triggers:
  API Gateway (HTTP request)
  S3 Event (file uploaded)
  DynamoDB Streams (record changed)
  CloudWatch Events (scheduled cron)
  SNS/SQS (message queue)

Characteristics:
  - Stateless (no memory between invocations)
  - Max timeout: 15 minutes
  - Max memory: 10 GB
  - Scales automatically (thousands of parallel invocations)
  - Pay per 1ms of execution (first 1M invocations/month free)
```

**Use cases for Serverless:**
- Image resizing when uploaded to S3
- Sending notification emails
- Processing IoT events
- Scheduled data cleanup tasks
- API backends with unpredictable traffic

**Serverless Limitations:**
- **Cold start** — first invocation after idle period has delay (100ms–2s)
- **Max timeout** — can't run jobs > 15 minutes (Lambda)
- **Stateless** — can't store in-memory state between calls
- **Vendor lock-in** — Lambda code depends on AWS-specific triggers
- **Debugging** — harder to debug than a regular server

---

## 5.2 Microservices Architecture

**Monolith vs Microservices:**
```
Monolith:                    Microservices:
  One big app                  Many small independent services
  Deploy all or nothing        Deploy each service independently
  One team, one codebase       Multiple teams, multiple codebases
  Scale everything together    Scale only what needs scaling
  One DB                       Each service has its own DB

Example: E-Commerce App
Monolith:                    Microservices:
  UserService    ┐             [User Service] → User DB
  OrderService   ├─ All in     [Order Service] → Order DB
  PaymentService ┘  one app    [Payment Service] → Payment DB
  InventoryService             [Inventory Service] → Inventory DB
                               All communicate via APIs
```

### Decomposition Patterns:
- **By business capability:** Service per business function (User, Order, Payment)
- **By subdomain (DDD):** Domain-Driven Design — bounded contexts
- **Strangler Fig:** Gradually replace monolith piece by piece

### Key Microservices Components:

**API Gateway:**
```
Client → API Gateway → routes to → User Service
                                 → Order Service
                                 → Payment Service

API Gateway handles:
  - Routing (which service handles which path)
  - Authentication (verify JWT before passing request)
  - Rate limiting
  - SSL termination
  - Load balancing
AWS API Gateway | Kong | Nginx | Azure API Management
```

**Service Discovery:**
```
Problem: Services run on dynamic IPs (containers come and go)
Solution: Service Registry — services register themselves, others look them up
Consul | Kubernetes DNS | AWS Cloud Map
```

**Service Mesh:**
```
Handles service-to-service communication:
  - Mutual TLS (mTLS) between services
  - Load balancing
  - Retries, circuit breakers
  - Observability (tracing)
Istio | Linkerd | AWS App Mesh
```

---

## 5.3 12-Factor App Methodology

A set of best practices for building cloud-native, scalable, maintainable apps.

| Factor | Rule | Why |
|--------|------|-----|
| **1. Codebase** | One codebase in version control, many deploys | Single source of truth |
| **2. Dependencies** | Explicitly declare and isolate dependencies | No "works on my machine" |
| **3. Config** | Store config in environment variables (not code) | Different config per env without code change |
| **4. Backing services** | Treat DB, cache, queue as attached resources | Swap DB without code change |
| **5. Build/Release/Run** | Strictly separate build, release, run stages | Reproducible deployments |
| **6. Processes** | Execute app as stateless processes | Scale horizontally, any instance handles any request |
| **7. Port binding** | Export services via port binding | App is self-contained |
| **8. Concurrency** | Scale out via process model | Horizontal scaling |
| **9. Disposability** | Fast startup, graceful shutdown | Resilience, easy scaling |
| **10. Dev/Prod parity** | Keep dev, staging, prod as similar as possible | "Works on my machine" prevention |
| **11. Logs** | Treat logs as event streams (stdout) | Centralized logging, no log files |
| **12. Admin processes** | Run admin tasks as one-off processes | Migrations, cleanup scripts |

**Most exam-asked:** Factor 3 (config in env vars), Factor 6 (stateless), Factor 11 (logs as streams).

---

## 5.4 CI/CD Pipelines in Cloud

```
Developer pushes code
       ↓
  [Source Control] (GitHub / CodeCommit)
       ↓
  [CI — Continuous Integration]
       ├── Build (compile, package)
       ├── Unit Tests
       ├── Code Quality (linting, SAST)
       └── Build Docker image
       ↓
  [CD — Continuous Delivery/Deployment]
       ├── Deploy to Staging
       ├── Integration Tests
       ├── Performance Tests
       └── Deploy to Production (auto or manual approval)
```

**Cloud CI/CD Tools:**
| Platform | CI/CD Tool |
|----------|-----------|
| AWS | CodePipeline + CodeBuild + CodeDeploy |
| Azure | Azure DevOps Pipelines |
| GCP | Cloud Build |
| Agnostic | GitHub Actions, GitLab CI, Jenkins |

```yaml
# GitHub Actions example (.github/workflows/deploy.yml)
name: Deploy to AWS
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Build Docker image
        run: docker build -t myapp .
      - name: Deploy to ECS
        run: aws ecs update-service --cluster prod --service myapp
```

**Deployment Strategies:**
| Strategy | How | Downtime | Rollback |
|----------|-----|---------|---------|
| **Rolling** | Replace instances one by one | No | Slow |
| **Blue-Green** | Run two envs, switch traffic | No | Instant |
| **Canary** | Route small % of traffic to new version | No | Easy |
| **Recreate** | Kill all old, start all new | Yes | Fast |

---

## 5.5 Monitoring and Logging

```
Monitoring stack:
  Metrics   → CloudWatch (AWS), Azure Monitor, Stackdriver (GCP)
  Logs      → CloudWatch Logs, ELK Stack (Elasticsearch+Logstash+Kibana)
  Traces    → AWS X-Ray, Jaeger (distributed tracing across microservices)
  Alerts    → SNS notifications, PagerDuty, Slack webhooks
```

**Key Metrics to Monitor:**
- CPU, Memory, Disk utilization
- Network in/out
- Application: response time, error rate, request count
- Business: orders per second, conversion rate

**Log aggregation pattern:**
```
Container/VM logs → CloudWatch Agent → CloudWatch Logs
                                          ↓
                                   Log Insights (query)
                                   Metric Filters (alarm)
                                   Export to S3 (long-term)
```

---

## 5.6 Cloud Cost Optimization

**Cloud cost = #1 pain point in organizations using cloud.**

### EC2 Pricing Models:
| Model | Discount | Use When |
|-------|---------|---------|
| **On-Demand** | 0% (baseline) | Dev/test, unpredictable workloads |
| **Reserved Instances** | 30-60% | Steady, predictable 1-3 year workloads (prod DB) |
| **Spot Instances** | 60-90% | Fault-tolerant, interruptible (batch jobs, ML training) |
| **Savings Plans** | 20-66% | Flexible commitment (compute or EC2 specific) |

**Cost Optimization Strategies:**
1. **Rightsizing** — Don't run a c5.4xlarge when c5.large is enough
2. **Turn off idle resources** — dev envs on nights/weekends
3. **Use Spot for batch** — ML training, data processing jobs
4. **Reserved for prod** — 1-year RI for predictable baseline
5. **S3 lifecycle policies** — auto-move old objects to cheaper storage class
6. **Delete unused snapshots, EIPs, old AMIs**

---

## 5.7 SLA, RTO and RPO — Disaster Recovery

**SLA (Service Level Agreement):**
```
Availability = (uptime / total time) × 100%

99%    = 87.6 hours downtime/year
99.9%  = 8.76 hours downtime/year  (most typical)
99.99% = 52.6 minutes downtime/year
99.999%= 5.26 minutes downtime/year ("five nines")
```

### DR Metrics:
| Metric | Full Name | Meaning |
|--------|-----------|---------|
| **RTO** | Recovery Time Objective | Max acceptable time to restore service after disaster ("back up in 4 hours") |
| **RPO** | Recovery Point Objective | Max acceptable data loss ("can lose at most 1 hour of data") |

```
Disaster occurs at 2:00 PM
RPO = 1 hour → last backup at 1:00 PM → lose 1 hour of transactions
RTO = 4 hours → system must be running by 6:00 PM
```

### DR Strategies (cost vs recovery time):
```
Backup & Restore         → Highest RTO/RPO, Lowest cost
Pilot Light              → Core infra always on, scale up on disaster
Warm Standby             → Scaled-down prod replica always running
Multi-site Active-Active → Full prod in 2+ regions, instant failover, highest cost
```

```
Recovery Time (RTO): Fast ←─────────────────────── Slow
                   Active-Active | Warm Standby | Pilot | Backup
Cost:              High ←────────────────────────── Low
```

---

### Questions — Unit 5

**Q1.** What is serverless computing? List 3 use cases where AWS Lambda is ideal and 3 limitations. What is a cold start and how can it be minimized?

**Q2.** Compare Monolith vs Microservices architecture across: deployment, scaling, team structure, database, failure isolation. For a team of 5 building an MVP, which would you recommend?

**Q3.** What is an API Gateway in microservices? Draw a simple architecture showing how 3 microservices (User, Order, Payment) communicate through an API Gateway. What other responsibilities does the API Gateway handle?

**Q4.** Explain any 5 of the 12 factors of cloud-native apps. For Factor 3 (Config), give a code example showing the wrong way and the right way.

**Q5.** What is the difference between Blue-Green and Canary deployment? A team is releasing a major change to their payment service. Which strategy is safer and why?

**Q6.** A company has RTO = 1 hour and RPO = 15 minutes for their banking app. Which DR strategy should they implement? What AWS services would you use?

**Q7.** Explain On-Demand, Reserved, and Spot instances. A data science team runs ML training jobs (8 hours each, can restart if interrupted). Which pricing model and why? What is the maximum discount they can get?

---

## Master Quick Reference — Cloud Computing

### NIST 5 Characteristics (Memory trick: **O-B-R-R-M**):
```
On-demand self-service
Broad network access
Resource pooling
Rapid elasticity
Measured service
```

### Service Model Responsibility:
```
         App | Data | Runtime | OS | Infra
IaaS:    You | You  |  You    |You |Provider
PaaS:    You | You  |Provider |Prv |Provider
SaaS:    You |  -   |Provider |Prv |Provider
```

### Deployment Models:
```
Public  → AWS/Azure/GCP, shared, cheapest, least control
Private → Your DC, dedicated, expensive, most control
Hybrid  → Mix (sensitive data on-prem, burst to cloud)
Community → Shared by org group (govt cloud)
```

### Docker Key Commands:
```
docker build -t myapp .          # build image from Dockerfile
docker run -p 8080:80 myapp      # run container
docker ps                        # list running containers
docker stop <id>                 # stop container
docker push myrepo/myapp         # push to registry
docker-compose up -d             # start multi-container app
```

### Security Checklist:
```
✓ Enable MFA on root + all admin accounts
✓ Use IAM Roles (not access keys) for services
✓ Encrypt all S3 buckets at rest (SSE-KMS)
✓ Enable CloudTrail (audit log of every API call)
✓ Enable VPC Flow Logs
✓ Restrict Security Groups (no 0.0.0.0/0 for SSH)
✓ Enable AWS Config (compliance monitoring)
✓ Set billing alerts
```

### Cost Model Selection:
```
Unpredictable / Dev → On-Demand
Steady 24/7 prod    → Reserved Instances (1 year = ~40% off)
Batch / Fault tolerant → Spot (up to 90% off, can be interrupted)
Mixed workloads      → Savings Plans
```

### Disaster Recovery RTO/RPO:
```
Best (fastest, expensive):   Multi-site Active-Active
                              Warm Standby
                              Pilot Light
Worst (slowest, cheapest):   Backup & Restore
```
