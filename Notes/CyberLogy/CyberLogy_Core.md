# CyberLogy — Core Security: Networking + OS Internals + XDR/EDR + Attacks + Cryptography
**Project:** SentinelForge — Mini XDR/EDR for Small-Scale Business  
**Last updated:** 2026-12-10  
**Standard:** MITRE ATT&CK v19 | TLS 1.3 | NIST SP 800-53

---

> **Read this file when:** You need to understand HOW attacks happen, HOW the OS works internally, HOW XDR/EDR detects them, and HOW to protect the communication channel between your client agent and server.

---

## Table of Contents

1. [The Big Picture — What SentinelForge Does](#1-the-big-picture)
2. [Networking Fundamentals for Security](#2-networking)
3. [OS Internals — How Windows Works](#3-os-internals)
4. [How Attacks Actually Happen](#4-attacks)
5. [MITRE ATT&CK Framework](#5-mitre-attack)
6. [XDR and EDR — Architecture and Detection](#6-xdr-edr)
7. [Windows Event IDs — What to Collect](#7-event-ids)
8. [Cryptography Methods](#8-cryptography)
9. [Securing Your Client Agent](#9-secure-agent)
10. [MVP Improvement Roadmap](#10-mvp-improvements)
11. [Q&A — Interview Ready](#11-qa)

---

## 1. The Big Picture

```
CLASSROOM (40 machines)
─────────────────────────────────────────────────────────
 [PC-01]  [PC-02]  [PC-03]  ... [PC-40]
   │         │         │             │
   └─────────┴─────────┴─────────────┘
                    │
         SentinelForge Client Agent (EXE)
         running on each machine
         - Collects: Process events, Logon events,
                     Network connections, Registry changes
         - Filters:  Local rules (don't send noise)
         - Ships:    HTTPS + mTLS → Server
                    │
─────────────────────────────────────────────────────────
                    │
         SentinelForge Backend (Laravel)
         - Receives logs via API
         - Stores in MySQL (security_events table)
         - Runs detection rules
         - Triggers alerts → Incidents
         - AI Analysis via Ollama
         - Admin Dashboard (React)
─────────────────────────────────────────────────────────

What this product actually IS:
  → A lightweight XDR (Extended Detection and Response)
  → Telemetry from endpoints → centralized analysis → alerts
  → Think: stripped-down CrowdStrike Falcon for small business
```

**Why this product matters:**
- Small businesses can't afford CrowdStrike ($15/endpoint/month × 40 = $600/month)
- They still face the same attacks: ransomware, brute force, lateral movement
- SentinelForge gives them visibility into what's happening on each machine
- Administrator sees everything from one dashboard in real time

---

## 2. Networking Fundamentals for Security

### OSI Model — Where Attacks Live

```
Layer 7 — Application   HTTP, DNS, SMTP, FTP
                         ↑ Phishing, SQL Injection, XSS, API attacks
Layer 6 — Presentation  SSL/TLS, encryption, encoding
                         ↑ SSL stripping, weak cipher attacks
Layer 5 — Session       Session establishment and teardown
                         ↑ Session hijacking, replay attacks
Layer 4 — Transport     TCP, UDP — ports, segments
                         ↑ Port scanning, SYN flood (DoS)
Layer 3 — Network       IP routing, ICMP
                         ↑ IP spoofing, ICMP flood, routing attacks
Layer 2 — Data Link     MAC addresses, ARP, switches
                         ↑ ARP poisoning, MAC flooding, VLAN hopping
Layer 1 — Physical      Cables, signals, NICs
                         ↑ Physical tap, wiretapping
```

**Key rule:** Most malware operates at Layer 7 (application).  
EDR/XDR detects at Layer 7 AND correlates with Layer 3/4 (network traffic).

---

### TCP/IP — What Every Security Person Must Know

```
TCP Three-Way Handshake:
  Client → Server:  SYN      (I want to connect)
  Server → Client:  SYN-ACK  (OK, confirmed)
  Client → Server:  ACK      (Connected)

Why it matters for security:
  - SYN flood: Attacker sends millions of SYNs, never completes ACK
    → Server runs out of connection slots → Denial of Service
  - Port scan: Attacker sends SYN to every port
    → Open port = SYN-ACK response
    → Your IDS sees thousands of SYNs from one IP = port scan alert
```

**Ports you must know as a security engineer:**

| Port | Protocol | Security Significance |
|------|----------|----------------------|
| 22 | SSH | Brute-forced constantly — monitor 4625 equivalent |
| 23 | Telnet | Cleartext — should never be open |
| 25 | SMTP | Email relay — spammers abuse open relay |
| 53 | DNS | DNS tunneling (data exfiltration via DNS queries) |
| 80 | HTTP | Cleartext — MITM possible |
| 443 | HTTPS | Encrypted — but malware uses it too (C2 over HTTPS) |
| 445 | SMB | WannaCry spread via this port — EternalBlue exploit |
| 3389 | RDP | Brute-forced daily — lateral movement vector |
| 1433 | MSSQL | Database attacks |
| 5985 | WinRM | Remote PowerShell — attacker favorite for lateral movement |

---

### DNS — Why It's a Security Problem

DNS resolves domain names to IP addresses. It is:
- **Unencrypted by default** — anyone between you and DNS server sees all your queries
- **Trusted blindly** — most firewalls let DNS through
- **Weaponized** for: DNS tunneling, DNS hijacking, DNS cache poisoning

**DNS Tunneling (data exfiltration):**
```
Attacker on compromised machine:
  "I can't send data out on port 80 (blocked by firewall)"
  But DNS on port 53 is ALWAYS open.
  
  Encode stolen data inside DNS queries:
  GET-CREDIT-CARDS.attacker.com → encodes actual data in subdomain label
  
  Attacker's DNS server receives queries and decodes the stolen data.
  
Detection signal for SentinelForge:
  → Unusually long DNS query names (>50 chars subdomain label)
  → High frequency DNS queries to single unknown domain
  → DNS query to domain registered < 7 days ago
```

---

### TLS — How Secure Connections Work

TLS 1.3 (2026 standard) is what your client agent MUST use to send logs to the server.

```
TLS 1.3 Handshake (simplified):

  Client                           Server
    |                                |
    |--→ ClientHello                 |
    |    (supported cipher suites,   |
    |     key_share with X25519)     |
    |                                |
    |←-- ServerHello                 |
    |    (chosen cipher: AES-256-GCM |
    |     server certificate,        |
    |     server key_share)          |
    |                                |
    |--→ ClientFinished             |
    |    (Handshake complete,        |
    |     all data encrypted now)    |
    |                                |
    |==== Encrypted Application Data ====|

Why TLS 1.3 matters for SentinelForge:
  - Your client agent sends SENSITIVE data (security events, process lists)
  - Without TLS: anyone on the network sees everything
  - TLS 1.3: Perfect Forward Secrecy — if key is compromised later,
              past sessions CANNOT be decrypted
  - TLS 1.2 is now deprecated for new systems (NIST 2026)
```

---

## 3. OS Internals — How Windows Works

Understanding this is mandatory — every attack exploits OS internals.

### Kernel Space vs User Space

```
┌──────────────────────────────────────────┐
│          USER SPACE (Ring 3)             │
│  Chrome.exe  Excel.exe  Malware.exe      │
│  Your app runs here                      │
│  Cannot directly access hardware         │
│  Must go through Windows API (syscall)   │
├──────────────────────────────────────────┤
│          KERNEL SPACE (Ring 0)           │
│  ntoskrnl.exe  win32k.sys  Drivers       │
│  Direct hardware access                  │
│  EDR kernel driver runs HERE             │
│  Malware wants to reach here too         │
└──────────────────────────────────────────┘

Attack goal: Escalate from Ring 3 → Ring 0 (Privilege Escalation)
EDR goal: Monitor Ring 3 from Ring 0 (kernel driver watching all processes)
```

---

### Windows Process Architecture

Every program running = a Process.

```
Process:
  - Has its own virtual memory space (4GB on 32-bit, 128TB on 64-bit)
  - Contains one or more Threads (execution units)
  - Has a Process Access Token (determines what it can do)
  - Has an integrity level: Untrusted, Low, Medium, High, System

Access Token decides everything:
  - Process token says: "I am running as USER-01\johndoe with medium integrity"
  - To write to C:\Windows\ you need HIGH integrity (admin)
  - Malware goal: steal a HIGH integrity token → become admin
  
Attack: Token Impersonation
  - Attacker gets foothold as low-priv user
  - Steals token from admin process (LSASS, SYSTEM service)
  - Uses stolen token to impersonate admin
  - Detection: Event ID 4624 with Logon Type 9 (NewCredentials)
```

---

### Windows Memory Layout

```
Virtual Memory per Process:
┌──────────────────────────┐  ← High address
│   Kernel Space (ring 0)  │  NOT accessible by user code
│   (shared across all)    │
├──────────────────────────┤  ← 0x7FFFFFFF (32-bit) / 0x7FFFFFFFFFFF (64-bit)
│   Stack                  │  Local variables, return addresses
│   (grows downward ↓)     │  BUFFER OVERFLOW TARGET
├──────────────────────────┤
│   Heap                   │  Dynamic allocations (malloc/new)
│   (grows upward ↑)       │  HEAP SPRAY TARGET
├──────────────────────────┤
│   BSS / Data             │  Global/static variables
├──────────────────────────┤
│   .text (code)           │  Executable instructions
└──────────────────────────┘  ← Low address (0x00000000)

Buffer Overflow Attack:
  - Write MORE data than buffer can hold
  - Overflow spills into Stack
  - Overwrites Return Address on stack
  - Return Address now points to attacker's shellcode
  - CPU executes attacker code
  
Modern Protections (why this is harder now):
  - ASLR (Address Space Layout Randomization): Stack/heap at random address each run
  - DEP/NX (Data Execution Prevention): Heap/stack marked non-executable
  - Stack Canary: Sentinel value between buffer and return address — if changed → crash
```

---

### Windows Registry — Where Malware Hides

The registry is a database of OS and application configuration settings.

**Persistence registry keys — what malware writes to survive reboot:**

```
HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run
HKEY_LOCAL_MACHINE\Software\Microsoft\Windows\CurrentVersion\Run
HKEY_LOCAL_MACHINE\Software\Microsoft\Windows\CurrentVersion\RunOnce
HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\  ← malware installs fake service

What SentinelForge agent should watch:
  - Any WRITE to Run / RunOnce keys by non-Microsoft processes
  - New service installation (HKLM\SYSTEM\...\Services)
  - Browser extension registry entries (LOLBin abuse)
```

**MITRE ATT&CK reference:** T1547.001 — Boot or Logon Autostart Execution: Registry Run Keys

---

### Windows Event Log — The Gold Mine

Windows automatically logs security events into three main logs:

```
Event Log Channels:
  Security   → Authentication, privilege use, audit policy changes
  System     → Driver loads, service start/stop, kernel events
  Application→ App-specific errors
  Sysmon     → (must install) Enhanced process, network, registry logging
  PowerShell → Script block logging, module loading
```

Your client agent collects from these channels using the Windows Event Log API.

---

## 4. How Attacks Actually Happen

### Cyber Kill Chain (Lockheed Martin)

Every attack follows this 7-step chain. Break any step = attack fails.

```
1. RECONNAISSANCE
   Attacker researches the target
   → LinkedIn scraping (who works there?)
   → DNS recon (what domains?)
   → Port scanning (what services run?)
   → Tools: Shodan, theHarvester, nmap
   
   SentinelForge detection: N/A (happens externally)
   Prevention: Don't expose unnecessary ports, minimize public info

2. WEAPONIZATION
   Attacker creates the attack payload
   → Malicious Word document with macro
   → Trojanized software installer
   → Phishing email with malicious link
   
   SentinelForge detection: N/A (happens on attacker machine)

3. DELIVERY
   Attack payload reaches target machine
   → Phishing email opens in Outlook
   → USB drive plugged in
   → Malicious website downloads drive-by exploit
   
   SentinelForge detection: 
   → Unusual file download by browser process
   → USB/removable media insertion event

4. EXPLOITATION
   Payload executes on target machine
   → User opens infected PDF → Adobe Reader exploited
   → Script runs → code execution begins
   
   SentinelForge detection:
   → Process creation: Adobe Reader spawning cmd.exe (parent-child anomaly)
   → Event ID 4688: New process created with suspicious command line

5. INSTALLATION
   Malware installs persistence mechanism
   → Writes to registry Run key
   → Creates scheduled task
   → Installs as Windows Service
   
   SentinelForge detection:
   → Registry write to Run key (Sysmon Event ID 13)
   → Event ID 4698: Scheduled task created
   → Event ID 7045: New service installed

6. COMMAND AND CONTROL (C2)
   Malware calls home to attacker's server
   → Beacon every 60 seconds over HTTPS
   → DNS tunneling for covert channel
   → Domain Generation Algorithm (DGA) for avoiding blocklists
   
   SentinelForge detection:
   → Unusual outbound connection from non-browser process
   → High-frequency DNS queries to unknown domains
   → Connections to IP reputation blacklists

7. ACTIONS ON OBJECTIVES
   Attacker achieves their goal
   → Ransomware encrypts files (mass file rename events)
   → Data exfiltration (large outbound data transfer)
   → Lateral movement (connecting to other machines via SMB/RDP)
   
   SentinelForge detection:
   → Thousands of file renames in seconds (ransomware signal)
   → Unusual logon to other machines (Event ID 4624 Logon Type 3)
   → Large upload to external IP
```

---

### Common Attack Types — Deep Dive

#### Brute Force
```
Attacker tries thousands of passwords per second.
  - Dictionary attack: tries common passwords wordlist
  - Credential stuffing: tries leaked username:password pairs from other breaches
  
Detection:
  - Event ID 4625 (failed logon) > 5 times in 60 seconds from same IP
  - Same username, many different source IPs → password spray
  
SentinelForge defense:
  - Your login API already has rate limiting: 5 attempts/minute
  - Detection rule: SecurityEvent with event_type=failed_login, count > 5 in 60s → create Incident
```

#### Man in the Middle (MITM)
```
Attacker intercepts traffic between two parties.
  
Classic ARP Poisoning:
  Attacker sends fake ARP replies:
  "Hey everyone, the router (192.168.1.1) is at MY MAC address"
  → All traffic flows through attacker's machine
  
How TLS prevents MITM:
  - Certificate validates SERVER identity
  - Attacker cannot forge certificate (doesn't have private key)
  - Even if attacker intercepts → sees only encrypted bytes
  
Limitation: If attacker can install their own CA root certificate on victim machine
  → they can forge certificates
  → This is why endpoint security matters
```

#### Ransomware
```
Most destructive common attack on small businesses.

Attack flow:
  1. Phishing email → Excel macro → PowerShell download
  2. Cobalt Strike beacon installed (C2 established)
  3. Attacker moves laterally (AD discovery, file server access)
  4. Ransomware dropped on all machines simultaneously
  5. All files encrypted, extension changed to .locked
  6. Ransom note dropped: pay $50,000 in Bitcoin

Indicators of Ransomware (what your agent sees):
  - vssadmin delete shadows (deletes backups) — Event 4688
  - wbadmin delete catalog — also backup deletion
  - Thousands of file renames in <60 seconds
  - Known ransomware process names in process list
  - Encrypted file extensions appearing mass
  
Average ransom paid by small business 2026: $812,000
Average downtime: 21 days
```

#### SQL Injection
```
Attacker injects SQL code into input fields.
  
  Form: Username: admin'--
  Query becomes: SELECT * FROM users WHERE username = 'admin'--' AND password = 'x'
                 (-- comments out the password check)
  Result: Logged in as admin without password.
  
SentinelForge itself must be protected:
  - Laravel uses PDO prepared statements — immune by default
  - Never concatenate user input into queries: DO NOT do DB::select("...WHERE id=$id")
  - Always: User::where('id', $id)->first()   ← parameterized
```

#### Lateral Movement
```
After compromising one machine, attacker moves to others.
  
Techniques:
  - Pass the Hash: steal NTLM hash from memory, authenticate without knowing password
  - Pass the Ticket: steal Kerberos ticket, impersonate user on network
  - SMB to admin shares: net use \\TARGET\C$ /user:DOMAIN\admin
  - WMI execution: wmic /node:TARGET process call create "malware.exe"
  - PsExec: psexec \\TARGET cmd.exe
  
Detection signals:
  - Event ID 4648: Explicit credential use (using creds different from logged-in user)
  - Event ID 4624 Logon Type 3: Network logon from workstation to workstation
  - Event ID 4688: suspicious child process (wmiprvse.exe spawning cmd.exe)
  - Sysmon Event ID 3: Network connection from unexpected process
```

---

## 5. MITRE ATT&CK Framework

**What it is:** A knowledge base of real-world adversary tactics and techniques, observed in actual attacks. Industry standard for security teams.

**Current version (2026):** v19 — 15 Tactics, 227 Techniques, 479 Sub-techniques

### The 15 Tactics (ATT&CK v19)

```
Tactic → "WHY the attacker does it"
Technique → "HOW they do it"

TA0043 — Reconnaissance            Gather info before attack
TA0042 — Resource Development      Build infrastructure (buy domain, rent VPS)
TA0001 — Initial Access             Get foothold on target
TA0002 — Execution                  Run malicious code
TA0003 — Persistence                Survive reboot
TA0004 — Privilege Escalation       Gain higher permissions
TA0005 — Stealth (NEW in v19)       Hide presence from defenders
TA0112 — Defense Impairment (NEW)   Break security tools (kill AV/EDR)
TA0006 — Credential Access          Steal credentials (passwords, hashes)
TA0007 — Discovery                  Learn about the environment
TA0008 — Lateral Movement           Move to other systems
TA0009 — Collection                 Gather data to steal
TA0011 — Command and Control        Talk to attacker infrastructure
TA0010 — Exfiltration               Steal the data out
TA0040 — Impact                     Destroy, encrypt, disrupt
```

### Key Techniques SentinelForge Should Detect

```
T1110  — Brute Force
  → Event ID 4625 count > threshold in time window

T1059.001 — PowerShell
  → Event ID 4104 (PowerShell script block)
  → Encoded command: powershell -enc BASE64STRING

T1547.001 — Registry Run Keys (Persistence)
  → Sysmon Event ID 13 (Registry value set)
  → Key contains Run/RunOnce

T1543.003 — Windows Service (Persistence)
  → Event ID 7045 (New service installed)

T1003.001 — LSASS Memory Dump (Credential Theft)
  → Sysmon Event ID 10: Access to lsass.exe from unexpected process

T1021.001 — RDP (Lateral Movement)
  → Event ID 4624 Logon Type 10 to different machine

T1486  — Data Encrypted for Impact (Ransomware)
  → Mass file rename events in short time window

T1190  — Exploit Public-Facing Application
  → HTTP 500 errors with SQL/command injection patterns in body

T1071.004 — DNS Application Layer Protocol (C2)
  → High-frequency DNS queries, unusually long hostnames
```

---

## 6. XDR and EDR — Architecture and Detection

### EDR (Endpoint Detection and Response)

Monitors a SINGLE endpoint (one machine). Installed as agent on each machine.

```
EDR Components on Each Machine:
┌────────────────────────────────────┐
│  EDR Kernel Driver (Ring 0)        │
│  - Hooks Windows kernel callbacks  │
│  - PsSetCreateProcessNotifyRoutine │
│    (fires on every new process)    │
│  - ObRegisterCallbacks             │
│    (fires on handle open to any    │
│     process — catches LSASS access)│
│  - ETW (Event Tracing for Windows) │
│    provider subscriptions          │
└────────────────┬───────────────────┘
                 │ raw telemetry
┌────────────────▼───────────────────┐
│  EDR User-Mode Service             │
│  - Receives telemetry from driver  │
│  - Applies local detection rules   │
│  - Blocks bad process immediately  │
│  - Ships events to server          │
└────────────────┬───────────────────┘
                 │ HTTPS/mTLS
┌────────────────▼───────────────────┐
│  SentinelForge Backend (server)    │
│  - Stores all events               │
│  - Correlates across 40 machines   │
│  - Triggers incidents              │
│  - AI analysis on suspicious events│
└────────────────────────────────────┘
```

### XDR (Extended Detection and Response)

Extends EDR by adding MORE telemetry sources:

```
EDR → Endpoint only
XDR → Endpoint + Network + Cloud + Identity + Email + SaaS

SentinelForge as mini-XDR:
  Phase 1 (now): Endpoint telemetry only → like EDR
  Phase 2: Add network flow data (router/switch logs) → XDR
  Phase 3: Add cloud logs (AWS CloudTrail, Azure AD) → Full XDR
```

### Detection Approaches — Three Methods

```
1. SIGNATURE-BASED (easiest to build, least effective)
   Compare against known bad hashes/strings
   → "If file hash = known_malware_hash → alert"
   → Problem: attacker changes one byte → new hash → bypasses
   → Good for: catching commodity malware, known ransomware variants

2. BEHAVIOR-BASED (what good EDRs do)
   Watch what programs DO, not what they are
   → "If Word.exe spawns PowerShell → alert (malicious macro)"
   → "If process accesses lsass.exe memory → alert (credential dumping)"
   → Problem: false positives — some legit software does unusual things
   → Good for: catching novel malware, targeted attacks

3. ANOMALY-BASED / AI (future of detection)
   Establish baseline of normal, detect deviations
   → "This user normally logs in at 9 AM from same workstation"
   → "Login at 3 AM from different machine → anomalous → alert"
   → This is UEBA (User and Entity Behavior Analytics)
   → SentinelForge can add this via Ollama/ML in Phase 2
```

### How Your Client Agent Collects Telemetry

```php
// What the client EXE should collect and send to POST /api/security-events:

{
  "event_type":    "process_creation",   // or logon_success, logon_failure, etc.
  "severity":      "medium",
  "source":        "CLASSROOM-PC-07",    // machine hostname
  "ip_address":    "192.168.1.107",
  "action":        "cmd.exe spawned by Excel.exe",
  "raw_data": {                          // full event details as JSON
    "parent_process": "EXCEL.EXE",
    "parent_pid":     2341,
    "child_process":  "cmd.exe",
    "child_pid":      4892,
    "command_line":   "cmd.exe /c powershell -enc SGVsbG8=",
    "event_id":       4688,
    "user":           "CLASSROOM\\student01",
    "machine":        "CLASSROOM-PC-07"
  },
  "occured_at": "2026-11-28T14:32:00Z"
}
```

---

## 7. Windows Event IDs — What to Collect

These are the most critical Event IDs. Your client agent reads these from Windows Event Log.

### Must-Have Event IDs

| Event ID | Channel | What It Logs | Why It Matters |
|----------|---------|-------------|----------------|
| **4624** | Security | Successful logon | Base of lateral movement detection — watch Logon Type 3, 10 |
| **4625** | Security | Failed logon | Brute force, credential stuffing — >5 in 60s = alert |
| **4648** | Security | Explicit credential use | Attacker using stolen creds while different user logged in |
| **4672** | Security | Special privileges assigned to new logon | Admin-level access — alert when unexpected user gets admin |
| **4688** | Security | Process creation | Catch malicious spawning — Excel spawning PowerShell etc. |
| **4698** | Security | Scheduled task created | Persistence mechanism |
| **4702** | Security | Scheduled task modified | Backdoor modification |
| **4720** | Security | User account created | Attacker creating backdoor account |
| **4732** | Security | Account added to privileged group | Privilege escalation — added to Administrators group |
| **4769** | Security | Kerberos service ticket requested | Kerberoasting — SPN enumeration |
| **7045** | System | New service installed | Malware installing as service (persistence) |
| **4657** | Security | Registry value modified | Persistence via Run keys |

### Sysmon Event IDs (Enhanced — Must Install Sysmon)

| Sysmon ID | What It Logs | Why It Matters |
|-----------|-------------|----------------|
| **1** | Process creation (with full command line + hash) | Better than 4688 — includes MD5/SHA256 |
| **3** | Network connection | Catch C2 beaconing, unusual outbound connections |
| **10** | Process access | LSASS credential dumping — catches Mimikatz |
| **11** | File created | Malware dropping payload |
| **12/13** | Registry events | Persistence mechanism writes to Run key |
| **22** | DNS query | DNS tunneling, C2 over DNS |
| **23** | File delete | Ransomware deleting backups, log wipers |

### Logon Types (Event 4624)

```
Logon Type 2  → Interactive (user at keyboard)         Normal
Logon Type 3  → Network (net use, SMB)                 WATCH — lateral movement
Logon Type 4  → Batch (scheduled task ran)             Normal
Logon Type 5  → Service (service started)              Normal
Logon Type 7  → Unlock (screensaver unlock)            Normal
Logon Type 8  → NetworkCleartext (HTTP basic auth)     ALERT — password in cleartext
Logon Type 9  → NewCredentials (RunAs, Pass-the-Hash)  ALERT
Logon Type 10 → RemoteInteractive (RDP)                WATCH — lateral movement
Logon Type 11 → CachedInteractive                      Offline domain logon
```

---

## 8. Cryptography Methods

### Symmetric Encryption — AES-256

Same key to encrypt and decrypt. Fast. Used for encrypting large data.

```
AES-256-GCM (what you should use in 2026):
  - Key size: 256 bits (32 bytes)
  - Mode: GCM (Galois/Counter Mode)
    → GCM gives you BOTH encryption AND authentication
    → If data is tampered → decryption fails → you know
  - IV/Nonce: 12 bytes, MUST be unique per message
  - Auth tag: 16 bytes, verifies integrity

PHP implementation (for encrypting log data before sending):

use Illuminate\Support\Facades\Crypt;

// Laravel's Crypt uses AES-256-CBC with HMAC-SHA256 by default
// For GCM (more secure), use OpenSSL directly:

function encrypt_log(string $data, string $key): string
{
    $nonce = random_bytes(12);           // 96-bit nonce for GCM
    $tag   = '';
    $cipher = openssl_encrypt(
        $data,
        'aes-256-gcm',
        $key,                           // 32-byte key
        OPENSSL_RAW_DATA,
        $nonce,
        $tag,
        '',                             // additional authenticated data
        16                              // tag length
    );
    // Prepend nonce + tag so receiver can decrypt
    return base64_encode($nonce . $tag . $cipher);
}

function decrypt_log(string $encoded, string $key): string
{
    $raw   = base64_decode($encoded);
    $nonce = substr($raw, 0, 12);
    $tag   = substr($raw, 12, 16);
    $cipher = substr($raw, 28);

    return openssl_decrypt(
        $cipher,
        'aes-256-gcm',
        $key,
        OPENSSL_RAW_DATA,
        $nonce,
        $tag
    );
}

Where to use in SentinelForge:
  - Client agent encrypts sensitive log fields before shipping
  - Only the server knows the key
  - Even if someone intercepts HTTPS → still AES encrypted payload
  (Defense in depth — TLS + application-layer encryption)
```

---

### Asymmetric Encryption — RSA and ECC

Different key pair: public key encrypts, private key decrypts.  
Used for key exchange and digital signatures. Slower than AES.

```
RSA-2048:
  - 2048-bit key pair
  - Secure for most uses, but being phased out
  - 2026 recommendation: RSA-3072 or ECC instead

ECC (Elliptic Curve Cryptography):
  - Smaller keys, same security level
  - P-256 (256-bit ECC) = RSA-3072 security
  - X25519 is fastest and most used in TLS 1.3

Where used in SentinelForge:
  - Client agent authentication: each agent has a unique key pair
  - Server has agent's public key registered
  - Agent signs its messages with private key
  - Server verifies signature with stored public key
  - Proof that log came from genuine agent (not fake/spoofed)

PHP digital signature example:
  
$privateKey = openssl_pkey_get_private(file_get_contents('agent.pem'));
openssl_sign($logData, $signature, $privateKey, OPENSSL_ALGO_SHA256);
$signed = base64_encode($signature);

// Server side verification:
$publicKey = openssl_pkey_get_public(file_get_contents('agent_pub.pem'));
$valid = openssl_verify($logData, base64_decode($signed), $publicKey, OPENSSL_ALGO_SHA256);
// $valid === 1 → genuine, $valid === 0 → tampered or wrong agent
```

---

### Hashing — SHA-256 and Password Hashing

One-way function. Same input always produces same output. Cannot be reversed.

```
Cryptographic Hash Properties:
  - Deterministic: same input → same output
  - Avalanche: change 1 bit of input → completely different hash
  - Pre-image resistant: cannot find input from output
  - Collision resistant: cannot find two inputs with same output

SHA-256 (for data integrity):
  hash('sha256', 'hello') = 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824

Use cases in SentinelForge:
  - Hash each security event before sending → server verifies on receipt
  - Hash log files for integrity verification
  - Blockchain integration: each block contains hash of previous block

$eventHash = hash('sha256', json_encode($eventData) . $timestamp);

Password Hashing (bcrypt / Argon2id):
  NEVER store passwords as SHA-256 → too fast → brutable
  Use bcrypt or Argon2id → deliberately slow → brute force impractical

Laravel (already uses bcrypt by default):
  Hash::make('password')       // bcrypt, cost factor 10
  Hash::check('password', $hash) // verify

Argon2id (recommended by NIST 2026, more secure than bcrypt):
  password_hash($password, PASSWORD_ARGON2ID, [
      'memory_cost' => 65536,  // 64MB RAM required per hash
      'time_cost'   => 4,      // 4 iterations
      'threads'     => 1
  ]);

Why Argon2id beats bcrypt:
  - bcrypt: limited to 72 bytes of password
  - Argon2id: memory-hard → GPU attacks impractical (needs 64MB RAM per attempt)
  - GPU cracking: bcrypt = 100k/sec, Argon2id = 10/sec on same hardware
```

---

### Digital Signatures — Proof of Identity

A signature proves:
1. The message came from who it claims to be (authenticity)
2. The message was not modified in transit (integrity)

```
How it works:
  Sender:
    hash = SHA256(message)                       // hash of content
    signature = RSA_sign(hash, private_key)      // encrypt hash with private key
    send: message + signature

  Receiver:
    hash1 = SHA256(received_message)             // hash received content
    hash2 = RSA_verify(signature, public_key)    // decrypt signature
    if hash1 == hash2 → authentic and untampered
    if different     → reject (tampered or wrong sender)

SentinelForge agent auth flow:
  1. Each machine gets a unique private key at install time
  2. Public key registered on server (linked to machine name + expected IP)
  3. Every log batch sent with signature
  4. Server verifies signature before accepting logs
  5. Rogue machine cannot inject fake logs (no private key)
```

---

### HMAC — Message Authentication Code

Faster than RSA for verification. Uses shared secret key.

```
HMAC-SHA256:
  mac = HMAC(secret_key, message)
  
  Sender and receiver both know the secret_key.
  Receiver recomputes HMAC and compares.
  If they match → authentic and untampered.

PHP:
  $mac = hash_hmac('sha256', $logData, $sharedSecret);
  
  // Verification (constant-time comparison to prevent timing attacks):
  if (hash_equals($expectedMac, $mac)) {
      // authentic
  }
  
  // WRONG — vulnerable to timing attack:
  if ($expectedMac === $mac) { }
  // Why: === stops comparing at first mismatch — attacker can time
  // which prefix is correct. hash_equals always takes same time.

Where to use: 
  API tokens for client agent authentication
  HMAC(secret, agentId + timestamp + payload) → prevents replay attacks
```

---

### mTLS — Mutual TLS (Two-Way Authentication)

Normal TLS: client verifies server.  
mTLS: BOTH client AND server verify each other.

```
Normal TLS:
  Client: "Is server who it claims to be?" → checks server cert
  Server: "I'll accept any client"
  
mTLS:
  Client: "Is server who it claims to be?" → checks server cert
  Server: "Who are you?" → checks client cert
  Client: "Here is my certificate + private key proof"
  Server: Verifies client cert against trusted CA list
  
SentinelForge implementation:
  1. Create internal CA (Certificate Authority)
     → openssl genrsa -out ca.key 4096
     → openssl req -new -x509 -days 1825 -key ca.key -out ca.crt
  
  2. For each agent machine at install time:
     → Generate agent key pair
     → Sign agent certificate with your CA
     → Install agent cert + private key on machine
     → Server only accepts connections with certs signed by your CA
  
  3. Fake agent (attacker) has no cert signed by your CA → rejected immediately
  
  Nginx config for mTLS:
  ssl_client_certificate  /path/to/ca.crt;
  ssl_verify_client       on;
```

---

## 9. Securing Your Client Agent

### Agent Authentication Flow (Recommended for SentinelForge MVP)

```
STEP 1: Agent Registration (one-time, at install time)
  - Admin installs agent on machine
  - Agent generates UUID + HMAC token
  - Agent registers with server: POST /api/agents/register
    { "agent_id": "CLASSROOM-PC-07", "token_hash": "sha256(secret)" }
  - Server stores agent record with token_hash + expected_ip + machine_name

STEP 2: Agent sends logs (recurring, every 30 seconds)
  POST /api/security-events/bulk
  Headers:
    Authorization: Bearer <agent_token>
    X-Agent-ID: CLASSROOM-PC-07
    X-Timestamp: 1732793400
    X-HMAC: HMAC-SHA256(agent_secret, agent_id + timestamp + body_hash)
  
  Body: Array of security events

STEP 3: Server validates (before storing any event)
  1. Check agent token exists in DB
  2. Check X-Timestamp is within ±5 minutes (prevents replay attacks)
  3. Verify X-HMAC signature
  4. If all pass → store events
  5. If any fail → 401, log suspicious agent activity
```

---

### Common Client Agent Security Mistakes

```
MISTAKE 1: Hardcoded secret in EXE binary
  → Attacker extracts EXE, finds secret with strings command
  → Fix: Store secret in encrypted Windows Credential Manager
         Use DPAPI (Data Protection API) to encrypt at rest

MISTAKE 2: No replay protection
  → Attacker captures valid request, resends it 1000 times
  → Fix: Include timestamp in HMAC, server rejects stale requests

MISTAKE 3: HTTP instead of HTTPS
  → Anyone on the same network reads all security events
  → Fix: TLS 1.3 mandatory, reject HTTP

MISTAKE 4: Trusting agent ID in body
  → Agent sends { "machine": "SERVER-01" } — but it's actually PC-07
  → Fix: Machine identity comes from cert/token, not from request body

MISTAKE 5: No rate limiting on agent endpoint
  → Rogue script floods server with fake events
  → Fix: Rate limit per agent_id — max 1000 events per minute
```

---

## 10. MVP Improvement Roadmap

### Current State (Phase 1)
- Backend APIs for security events, incidents, investigations, AI analysis
- React dashboard with auth
- Audit logging

### Phase 2 — Make It Real (Weeks 2-3)

```
Priority 1 — Agent Endpoint (most important)
  → POST /api/agent/events/bulk  (batch ingest from client exe)
  → Agent authentication middleware (HMAC token verification)
  → Event normalization (map raw Windows events to your schema)

Priority 2 — Detection Rules Engine
  → Detection rules table: rule_name, condition_json, severity, action
  → Rule: "if event_type=failed_login AND count>5 in 60s from same ip → create incident"
  → Run rules after each event batch ingested
  → This is what turns raw events into actionable incidents

Priority 3 — Real-time Alerting
  → WebSocket push (Laravel Reverb) when new critical incident created
  → Email alert when severity=critical
  → This is what wakes up the administrator at 3 AM

Priority 4 — Timeline / Incident View
  → Show all events linked to an incident on a timeline
  → Correlate events across machines (same IP seen on 5 machines → linked)
```

### Phase 3 — Sellable Product

```
Compliance Reports:
  → Daily/weekly security summary PDF
  → "Event log coverage: 100% of machines reporting"
  → "X threats detected, Y blocked"
  → Small businesses need this for cyber insurance requirements

Multi-tenancy:
  → One SentinelForge server, multiple clients (schools, offices)
  → Each client has own dashboard, sees only their machines
  → This is how you scale the product

Agent Management:
  → Dashboard shows which machines are online/offline
  → Dead agent = machine compromised or agent killed (itself a security signal)
  → Push rule updates to agents remotely

Threat Intelligence Integration:
  → Check IP addresses against AbuseIPDB, VirusTotal
  → If event IP is in known bad list → auto-escalate severity
  → This is free tier available for MVP
```

### Detection Rules — Implementation Blueprint

```php
// Table: detection_rules
// id, name, event_type, condition_json, threshold, window_seconds, 
// severity, action, is_active

// Example rule record:
{
  "name":           "Brute Force Login",
  "event_type":     "failed_login",
  "condition_json": {"field": "ip_address", "group_by": "ip_address"},
  "threshold":      5,
  "window_seconds": 60,
  "severity":       "high",
  "action":         "create_incident",
  "is_active":      true
}

// Rule evaluation after each event batch:
class RuleEngine {
    public function evaluate(SecurityEvent $event): void
    {
        $rules = DetectionRule::where('event_type', $event->event_type)
                              ->where('is_active', true)->get();
        
        foreach ($rules as $rule) {
            $count = SecurityEvent::where('event_type', $event->event_type)
                ->where('ip_address', $event->ip_address)
                ->where('occured_at', '>=', now()->subSeconds($rule->window_seconds))
                ->count();
            
            if ($count >= $rule->threshold) {
                Incident::create([
                    'title'       => "Rule triggered: {$rule->name}",
                    'severity'    => $rule->severity,
                    'detected_at' => now(),
                    'description' => "Threshold: {$count} events in {$rule->window_seconds}s",
                ]);
            }
        }
    }
}
```

---

## 11. Q&A — Interview Ready

**Q: What is the difference between EDR and XDR?**  
A: EDR (Endpoint Detection and Response) monitors a single endpoint — one agent per machine, collects process/logon/file events, detects threats on that machine alone. XDR (Extended Detection and Response) is EDR plus — it correlates telemetry from endpoints, network devices, cloud, identity systems, and email. If an EDR sees a suspicious login on one machine, an XDR can correlate that with a network anomaly AND a phishing email delivered 10 minutes earlier to the same user. SentinelForge starts as EDR (endpoint-only) and grows into XDR as we add network and cloud integrations.

**Q: What is MITRE ATT&CK and how do you use it?**  
A: MITRE ATT&CK is a knowledge base of real adversary tactics and techniques, observed in actual attacks and documented publicly. As of 2026 v19 it has 15 tactics and 227 techniques. I use it to design detection rules — each rule maps to one or more techniques. For example, our brute force detection maps to T1110. This lets security teams measure coverage: "which techniques can we detect?" and find gaps.

**Q: What is the Cyber Kill Chain?**  
A: The Kill Chain is a 7-step model of every cyber attack: Reconnaissance → Weaponization → Delivery → Exploitation → Installation → Command & Control → Actions on Objectives. Breaking any step stops the attack. SentinelForge focuses on steps 4-7 — after the attacker lands on the endpoint, we detect what they do next.

**Q: Explain AES vs RSA.**  
A: AES is symmetric — same key encrypts and decrypts. Very fast, used for large data. RSA is asymmetric — public key encrypts, private key decrypts (or vice versa for signatures). Slower, used for key exchange and signatures. In TLS: RSA or ECC handles the initial key exchange, then AES handles all the actual data encryption for the session.

**Q: What is Perfect Forward Secrecy?**  
A: PFS means each TLS session uses a unique session key, derived fresh for each connection. Even if the server's long-term private key is compromised in the future, an attacker who recorded past traffic CANNOT decrypt it — they don't have the session key, and it no longer exists. TLS 1.3 requires PFS by design (through ephemeral Diffie-Hellman). This is why we mandate TLS 1.3.

**Q: Why does your system use behavior-based detection instead of signature-based?**  
A: Signature-based detection looks for known bad — file hashes, strings. An attacker changes one byte and it's invisible. Behavior-based asks "what is this process DOING?" — Excel spawning PowerShell is suspicious regardless of file hash. 70% of 2026 enterprise breaches use living-off-the-land techniques (LOLBins): they abuse legitimate Windows tools like PowerShell, WMI, certutil, that have no "bad" signature. Behavior detection catches these; signature detection doesn't.

**Q: How do you detect ransomware?**  
A: Primary signals: (1) vssadmin delete shadows — attackers delete backup copies before encrypting, (2) mass file rename events — thousands of files change extension within 60 seconds, (3) known ransomware process names. Secondary: unusual process opening and writing to hundreds of files in rapid succession. SentinelForge rule: if file rename events > 100 in 30 seconds from single process → critical incident + alert.

**Q: What is lateral movement and how do you detect it?**  
A: Lateral movement is when an attacker uses one compromised machine to access other machines on the same network. Classic methods: Pass-the-Hash, RDP, PsExec, WMI execution. Detection: Event ID 4624 with Logon Type 3 (network logon) from workstation to workstation at unusual time. Normal pattern: laptops don't connect to each other via SMB. If CLASSROOM-PC-07 connects to CLASSROOM-PC-12 at 2 AM — that's lateral movement.

**Q: What is SQL injection and how does Laravel prevent it?**  
A: SQL injection is inserting SQL code into user input that gets executed by the database. Example: `' OR '1'='1` in a login form. Laravel uses PDO prepared statements — query structure is compiled first, then user data is inserted as a parameter, never as code. The DB sees it as a string, not SQL. Vulnerable code: `DB::select("SELECT * FROM users WHERE id = $id")`. Safe code: `User::find($id)` or `DB::select('SELECT * FROM users WHERE id = ?', [$id])`.

---

*This document covers: Networking (OSI, TCP, DNS, TLS), OS Internals (kernel, memory, registry, Event Log), Attacks (Kill Chain, MITRE ATT&CK, brute force, ransomware, lateral movement, MITM, SQLi), XDR/EDR architecture, Windows Event IDs, Cryptography (AES-256-GCM, RSA, ECC, SHA-256, Argon2id, HMAC, mTLS, digital signatures), Agent security, MVP improvement roadmap.*
