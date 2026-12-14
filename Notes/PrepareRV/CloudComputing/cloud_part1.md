# FCC510MJ — Fundamentals of Cloud Computing | Part 1
> Unit 1: Cloud Concepts | Unit 2: Infrastructure & Virtualization | Unit 3: Major Cloud Platforms
> SPPU MCA Sem 1 | UE: 60 marks | Each unit = 20%

---

# UNIT 1 — Cloud Computing Concepts

## 1.1 Evolution of Computing

```
Mainframe Era      → 1960s: Centralized computing, dumb terminals
Personal Computing → 1980s: Compute power at the desk
Grid Computing     → 1990s: Many machines work together on ONE big task
                     (SETI@home, scientific simulations)
Utility Computing  → 2000s: Pay-per-use compute like electricity
Cloud Computing    → 2006+: On-demand, scalable, internet-delivered IT resources
```

**Grid vs Cloud:**
| Feature | Grid Computing | Cloud Computing |
|---------|---------------|----------------|
| Goal | Solve one huge task | General-purpose IT delivery |
| Resources | Loosely coupled, heterogeneous | Homogeneous, managed pools |
| Users | Researchers, scientists | Everyone |
| Billing | Usually free/grant-based | Pay-as-you-go |

---

## 1.2 NIST Definition & 5 Essential Characteristics

**NIST (National Institute of Standards and Technology)** defines cloud computing as:
> "A model for enabling ubiquitous, convenient, on-demand network access to a shared pool of configurable computing resources that can be rapidly provisioned and released with minimal management effort."

### 5 Essential Characteristics (must memorize all 5):

| Characteristic | Meaning | Real Example |
|---------------|---------|-------------|
| **On-demand self-service** | Provision resources yourself, no human intervention needed | Spin up EC2 instance via console in 2 minutes |
| **Broad network access** | Access from any device over the internet | Access your cloud VM from phone, laptop, anywhere |
| **Resource pooling** | Provider serves multiple customers from shared resources (multi-tenancy) | AWS serves millions of customers on same physical hardware |
| **Rapid elasticity** | Scale up/down quickly (auto-scaling) | App scales from 10 to 10,000 users during sale event |
| **Measured service** | Pay only for what you use (metered billing) | Pay per GB stored, per hour of compute |

---

## 1.3 Cloud Service Models

```
                          More Control ←————————————→ Less Control
User manages:   App+Data+OS+MW+Runtime+VMs  |  App+Data  |  Nothing
                        IaaS                    PaaS          SaaS
```

| Model | Full Name | You Manage | Provider Manages | Examples |
|-------|-----------|-----------|-----------------|---------|
| **IaaS** | Infrastructure as a Service | OS, Middleware, Runtime, App, Data | Hardware, Networking, Virtualization | AWS EC2, Azure VMs, GCP Compute Engine |
| **PaaS** | Platform as a Service | App, Data | Everything else + Runtime, OS | AWS Elastic Beanstalk, Google App Engine, Heroku |
| **SaaS** | Software as a Service | Nothing (just configure & use) | Everything | Gmail, Salesforce, Office 365, Zoom |
| **FaaS** | Function as a Service | Just the function code | Everything + Servers | AWS Lambda, Azure Functions, GCP Cloud Functions |

**Pizza analogy:**
```
Traditional IT = Make at home (you buy everything)
IaaS           = Take and Bake (you cook it)
PaaS           = Delivery (you just eat)
SaaS           = Restaurant (someone else does everything)
FaaS           = Vending machine (one item, pay per use)
```

---

## 1.4 Deployment Models

| Model | Who Uses It | Infrastructure | Example |
|-------|------------|---------------|---------|
| **Public Cloud** | Anyone | Owned by provider, shared | AWS, Azure, GCP |
| **Private Cloud** | One org | Owned by org, dedicated | OpenStack in company DC |
| **Hybrid Cloud** | One org | Mix of public + private | Sensitive data private, burst to public |
| **Community Cloud** | Group of orgs with shared interest | Shared by members | Government cloud, healthcare cloud |

**Hybrid Cloud use-case:**
```
Normal traffic → Private cloud (sensitive customer data stays on-prem)
Traffic spike  → Burst to AWS (extra compute during peak hours)
```

---

## 1.5 Advantages and Challenges

**Advantages:**
- **Cost saving** — no upfront capital expense (CapEx → OpEx)
- **Scalability** — scale on demand, no over-provisioning
- **Availability** — SLAs typically 99.9%+ uptime
- **Speed** — provision in minutes vs weeks
- **Global reach** — deploy in any region worldwide
- **Focus** — dev teams focus on code, not hardware

**Challenges:**
- **Security & privacy** — data on someone else's servers
- **Vendor lock-in** — migrating away is hard and expensive
- **Internet dependency** — no internet = no cloud
- **Compliance** — data residency laws (GDPR, HIPAA)
- **Limited control** — can't access physical hardware

---

## 1.6 TCO Analysis — Cloud vs Traditional IT

**TCO (Total Cost of Ownership)** = all costs over the lifetime of the system.

```
Traditional IT costs:
  CapEx: Servers, networking, data center, cooling, UPS
  OpEx:  Staff, power, maintenance, software licenses, upgrades

Cloud IT costs:
  OpEx only: Pay-per-use compute, storage, bandwidth
  No upfront hardware investment

Cloud saves: Idle capacity (you only pay when used)
Cloud costs more: Long-running predictable workloads (reserved > on-demand)
```

**When cloud is cheaper:** Variable workloads, startups, spiky traffic.
**When on-prem is cheaper:** Steady, predictable, heavily regulated workloads run 24/7.

---

### Questions — Unit 1

**Q1.** State the NIST definition of cloud computing. Explain all 5 essential characteristics with a real-world example for each.

**Q2.** A startup builds a web app. Compare IaaS, PaaS, and SaaS for hosting it. Which would you recommend and why? What is FaaS and how does it differ from PaaS?

**Q3.** A hospital needs to store patient records (must stay in India due to law) but wants to burst to cloud during peak months. Which deployment model is best? Justify with advantages and trade-offs.

**Q4.** What is TCO? A company spends ₹50L/year on on-prem servers. Cloud equivalent costs ₹35L/year but migration costs ₹20L. When does cloud become cost-effective?

**Q5.** What are the main challenges of cloud adoption? Pick 3 and explain how an organization can mitigate each.

---

# UNIT 2 — Cloud Infrastructure and Virtualization

## 2.1 Virtualization — The Core Technology

**Virtualization** = run multiple virtual machines (VMs) on a single physical machine. Each VM thinks it has dedicated hardware.

```
Physical Machine
├── [Hypervisor]
│   ├── VM1: Windows Server (runs IIS)
│   ├── VM2: Ubuntu Linux (runs MySQL)
│   └── VM3: CentOS (runs Python app)
```

**Benefits:**
- Server consolidation (fewer physical machines)
- Isolation (VMs don't interfere with each other)
- Snapshots and cloning (copy a VM in seconds)
- Disaster recovery (move VM to another host)
- Resource efficiency (use 80% capacity vs 15% without)

---

## 2.2 Types of Virtualization

| Type | How | Guest OS change? | Performance |
|------|-----|-----------------|-------------|
| **Full Virtualization** | Hypervisor translates ALL guest OS instructions | No (unmodified OS) | Lower (translation overhead) |
| **Para-virtualization** | Guest OS modified to call hypervisor directly (hypercalls) | Yes (modified OS) | Higher |
| **OS-level (Containers)** | Share host OS kernel, isolated user spaces | No new OS needed | Highest (no OS overhead) |

---

## 2.3 Hypervisors — Type 1 vs Type 2

```
Type 1 (Bare-metal)              Type 2 (Hosted)
  Hardware                         Hardware
     ↓                                ↓
  Hypervisor  ← runs directly      Host OS (Windows/Linux)
     ↓                                ↓
  VMs                             Hypervisor (as an app)
                                       ↓
                                     VMs
```

| Feature | Type 1 | Type 2 |
|---------|--------|--------|
| Runs on | Bare metal (directly on hardware) | On top of Host OS |
| Performance | High | Lower (extra OS layer) |
| Use case | Production data centers | Development, testing, desktop |
| Examples | VMware ESXi, Microsoft Hyper-V, Xen, KVM | VirtualBox, VMware Workstation, Parallels |

---

## 2.4 VM Lifecycle

```
Provisioning → Running → Suspended/Paused → Migration → Decommission
                 ↓                               ↓
            Snapshot                    Live Migration (move running VM)
            (save state)                to another physical host
```

**Live Migration:** Move a VM between physical hosts WITHOUT downtime. VMs memory is copied to destination while still running. Used for maintenance and load balancing.

---

## 2.5 Docker — Containers

**Container** = lightweight, isolated process with its own filesystem, network, and dependencies — but shares the HOST OS kernel.

```
Traditional VM stack:         Container stack:
  App                           App
  OS (full)                     Container Runtime (Docker)
  Hypervisor                    Host OS Kernel
  Hardware                      Hardware

VM size: GBs | Boot time: minutes
Container size: MBs | Start time: seconds
```

### Docker Architecture:
```
Docker Client  ──(API)──→  Docker Daemon (dockerd)
                                  ↓
                     ┌────────────────────────┐
                     │  Docker Host           │
                     │  ┌──────┐  ┌────────┐ │
                     │  │Cont.1│  │Cont. 2 │ │
                     │  └──────┘  └────────┘ │
                     │  Images Cache          │
                     └────────────────────────┘
                                  ↓
                           Docker Registry
                           (Docker Hub / ECR)
```

**Key Docker Concepts:**
| Concept | What |
|---------|------|
| **Image** | Read-only template (like a class). Built from Dockerfile |
| **Container** | Running instance of an image (like an object) |
| **Dockerfile** | Script of instructions to build an image |
| **Docker Hub** | Public registry to store/share images |
| **Docker Compose** | Define and run multi-container apps (YAML file) |

```dockerfile
# Dockerfile example
FROM python:3.11-slim          # base image
WORKDIR /app                   # set working directory
COPY requirements.txt .        # copy file to container
RUN pip install -r requirements.txt   # run command during build
COPY . .                       # copy all source files
EXPOSE 5000                    # document exposed port
CMD ["python", "app.py"]       # command to run when container starts
```

```yaml
# docker-compose.yml — multi-container app
version: '3'
services:
  web:
    build: .
    ports:
      - "5000:5000"
    depends_on:
      - db
  db:
    image: postgres:14
    environment:
      POSTGRES_PASSWORD: secret
```

**Container vs VM:**
| Feature | VM | Container |
|---------|----|-----------| 
| OS | Full OS per VM | Shared host kernel |
| Size | GBs | MBs |
| Startup | Minutes | Seconds |
| Isolation | Strong (hardware-level) | Process-level |
| Use case | Different OSes, strong isolation | Microservices, CI/CD |

---

## 2.6 Kubernetes (K8s) — Container Orchestration

**Problem Docker alone doesn't solve:** What if a container crashes? How do you manage 100 containers across 10 servers?
**Kubernetes** = automated deployment, scaling, and management of containerized applications.

```
Kubernetes Cluster:
  ┌─────────────────────────────────────────┐
  │  Control Plane (Master Node)            │
  │  API Server | Scheduler | etcd | CM     │
  └───────────────────┬─────────────────────┘
                      │
       ┌──────────────┼──────────────┐
       ↓              ↓              ↓
  Worker Node 1  Worker Node 2  Worker Node 3
  ┌──────────┐   ┌──────────┐   ┌──────────┐
  │Pod│ Pod  │   │Pod│ Pod  │   │   Pod    │
  └──────────┘   └──────────┘   └──────────┘
```

**Key Kubernetes Objects:**
| Object | What |
|--------|------|
| **Pod** | Smallest deployable unit. 1 or more containers sharing network+storage |
| **Node** | Physical/virtual machine that runs Pods |
| **Cluster** | Set of Nodes managed by control plane |
| **Deployment** | Manages desired number of Pod replicas, handles updates |
| **Service** | Stable network endpoint to access Pods (load balances across replicas) |
| **Namespace** | Virtual cluster inside a cluster (for isolation) |

**What Kubernetes does automatically:**
- **Self-healing:** Restart crashed containers, replace unhealthy nodes
- **Auto-scaling:** Scale pods up/down based on CPU/memory
- **Rolling updates:** Deploy new version without downtime
- **Load balancing:** Distribute traffic across pods
- **Secret management:** Store passwords, API keys safely

---

## 2.7 Cloud Storage Types

| Type | What | Access | Use Case | AWS Service |
|------|------|--------|---------|------------|
| **Block Storage** | Fixed-size chunks, like a hard drive | Low-latency direct attach to VM | Databases, OS boot volumes | AWS EBS |
| **Object Storage** | Files stored as objects with metadata + unique key | HTTP/S API | Images, videos, backups, static websites | AWS S3 |
| **File Storage** | Shared filesystem, mounted by multiple VMs | NFS/SMB protocol | Shared configs, home directories | AWS EFS |

**Object Storage (S3) is the most important for cloud:**
```
Bucket: my-app-images
  ├── users/avatar/user1.jpg    ← object with key
  ├── products/img/prod1.png
  └── backups/db-2026-12-14.sql

Each object = data + metadata + unique key
Unlimited storage | 99.999999999% (11 9s) durability
```

---

## 2.8 CDN and Edge Computing

**CDN (Content Delivery Network):** Distribute content to servers close to users → lower latency.
```
User in Mumbai → CDN edge server in Mumbai → serves cached content
              (not going all the way to US data center)
AWS CloudFront | Azure CDN | Cloudflare
```

**Edge Computing:** Push computation to the edge (near user/device) instead of cloud data center.
- IoT sensors process data locally
- Self-driving cars can't wait for cloud round-trip
- Reduces latency from 100ms to < 10ms

---

### Questions — Unit 2

**Q1.** Explain full virtualization, para-virtualization, and OS-level virtualization. Which gives best performance and why? Give a hypervisor example for each.

**Q2.** What is the difference between Type 1 and Type 2 hypervisors? For a production e-commerce site, which would you use? For a developer testing on their laptop?

**Q3.** Write a Dockerfile for a Python Flask web app. Explain what each instruction does. What is the difference between `RUN` and `CMD`?

**Q4.** Compare Containers vs VMs across: size, startup time, isolation, OS requirements, and use case. When would you choose containers over VMs?

**Q5.** Explain these Kubernetes concepts: Pod, Deployment, Service. If a Pod crashes, what does Kubernetes do automatically? What is a ReplicaSet?

**Q6.** Differentiate block storage, object storage, and file storage. Which type would you use to store: (a) a database, (b) 10 million images for a photo app, (c) a config file shared by 5 VMs?

---

# UNIT 3 — Major Cloud Platforms

## 3.1 AWS (Amazon Web Services) — Core Services

AWS is the market leader (~32% market share). "If in doubt, AWS is the answer."

### Compute:
```
EC2 (Elastic Compute Cloud) = Virtual Machines
  Instance types:
    t3.micro   → General purpose, cheap (free tier)
    c5.xlarge  → Compute optimized (CPU intensive)
    r5.large   → Memory optimized (in-memory DBs)
    p3.2xlarge → GPU instances (ML/AI workloads)

  AMI (Amazon Machine Image) = OS + software template for launching EC2
  Auto Scaling = automatically add/remove EC2 instances based on demand
```

### Storage:
```
S3 (Simple Storage Service) = Object storage
  - Bucket: container for objects (globally unique name)
  - Versioning: keep history of object changes
  - Storage classes: Standard → IA → Glacier (cost vs access speed)
  - Bucket policies: control who can access what
  - Static website hosting: serve HTML/CSS/JS from S3
```

### Database:
```
RDS (Relational Database Service) = Managed relational DB
  Supports: MySQL, PostgreSQL, Oracle, SQL Server, MariaDB
  Features: Automated backups, Multi-AZ (failover), Read replicas

DynamoDB = Managed NoSQL (key-value + document)
ElastiCache = Managed Redis/Memcached (in-memory caching)
```

### Serverless & Networking:
```
Lambda = Run code without managing servers (FaaS)
  - Triggered by: API calls, S3 events, DynamoDB changes, schedules
  - Pay per invocation + compute time (100ms billing)
  - Max runtime: 15 minutes

VPC (Virtual Private Cloud) = Your own isolated network in AWS
  - Subnets (public/private)
  - Route tables
  - Internet Gateway (for public internet access)
  - NAT Gateway (private subnet → internet, no inbound)

IAM (Identity and Access Management) = Who can do what
  - Users: individual people
  - Groups: collection of users
  - Roles: permissions for AWS services (EC2 accessing S3)
  - Policies: JSON documents defining permissions

CloudWatch = Monitoring, logging, alerts, dashboards
```

---

## 3.2 Microsoft Azure — Core Services

| AWS Equivalent | Azure Service | What |
|---------------|--------------|------|
| EC2 | Virtual Machines | VMs (Windows first-class support) |
| S3 | Azure Blob Storage | Object storage (containers → blobs) |
| RDS | Azure SQL Database | Managed SQL Server |
| Lambda | Azure Functions | Serverless functions |
| Elastic Beanstalk | App Service | Managed web app hosting (PaaS) |
| IAM | Azure Active Directory (Azure AD) | Identity and access management |
| CloudWatch | Azure Monitor | Monitoring and logging |
| CloudFront | Azure CDN | Content delivery |

**Azure strength:** Deep Microsoft integration (Office 365, Windows Server, Active Directory), hybrid cloud (Azure Arc), enterprise contracts.

---

## 3.3 GCP (Google Cloud Platform) — Core Services

| AWS Equivalent | GCP Service | What |
|---------------|------------|------|
| EC2 | Compute Engine | VMs |
| S3 | Cloud Storage | Object storage |
| RDS | Cloud SQL | Managed MySQL/PostgreSQL |
| Redshift | BigQuery | Serverless data warehouse (petabytes, SQL) |
| Lambda | Cloud Functions | Serverless functions |
| EKS | GKE (Google Kubernetes Engine) | Managed Kubernetes (K8s invented by Google) |
| CloudWatch | Cloud Monitoring (Stackdriver) | Monitoring |

**GCP strength:** Big Data + ML (BigQuery, Vertex AI, TensorFlow), Kubernetes (GKE is gold standard), network performance.

---

## 3.4 Platform Comparison

| Feature | AWS | Azure | GCP |
|---------|-----|-------|-----|
| Market share | ~32% | ~23% | ~12% |
| Strength | Broadest service catalog | Microsoft/Enterprise integration | Big Data, ML, Kubernetes |
| Certifications | CCP, SAA-C03 | AZ-900, AZ-104 | ACE, PCA |
| Free tier | 12 months + always free | 12 months + always free | $300 credit 90 days |
| Best for | General, startups | Enterprise, Microsoft shops | Data, ML, Kubernetes |

---

### Questions — Unit 3

**Q1.** A startup wants to host a web app with a database and needs to scale automatically during traffic spikes. Design the AWS architecture using: EC2 (Auto Scaling), RDS, S3, CloudWatch, and VPC. Draw a simple architecture diagram.

**Q2.** What is AWS Lambda? When would you use Lambda instead of EC2? What are its limitations (timeout, memory, state)?

**Q3.** Explain AWS IAM — users, groups, roles, and policies. What is the principle of least privilege? Why should EC2 instances use IAM Roles instead of storing access keys?

**Q4.** Compare AWS S3 storage classes: Standard, Standard-IA, Glacier. For each of these use cases, which class would you use and why?
- Live product images for an e-commerce site
- Monthly financial reports accessed once a quarter
- 7-year compliance archive never accessed

**Q5.** Compare AWS, Azure, and GCP — for each scenario, which platform would you recommend?
- A company fully on Microsoft Office 365 moving to cloud
- A data science team building ML models on terabytes of data
- A startup with no existing cloud commitment

---

## Cloud Services Master Map

```
Category        AWS                Azure               GCP
─────────────────────────────────────────────────────────────
Compute         EC2                Virtual Machines    Compute Engine
Containers      ECS / EKS          AKS                 GKE
Serverless      Lambda             Azure Functions     Cloud Functions
Object Storage  S3                 Blob Storage        Cloud Storage
Block Storage   EBS                Managed Disk        Persistent Disk
File Storage    EFS                Azure Files         Filestore
Rel. Database   RDS / Aurora       Azure SQL           Cloud SQL
NoSQL           DynamoDB           Cosmos DB           Firestore / Bigtable
Data Warehouse  Redshift           Synapse Analytics   BigQuery
Monitoring      CloudWatch         Azure Monitor       Cloud Monitoring
Identity        IAM                Azure AD            Cloud IAM
Networking      VPC                Virtual Network     VPC
CDN             CloudFront         Azure CDN           Cloud CDN
DNS             Route 53           Azure DNS           Cloud DNS
```
