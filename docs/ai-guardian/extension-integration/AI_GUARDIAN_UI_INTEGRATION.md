# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# UI & CONSOLE INTEGRATION SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-UI-001`  
**Classification:** Enterprise UI/UX Architecture & Console Integration  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target Environment:** Skanda Web Shell (React 19, Tailwind CSS, Lucide Icons, TypeScript 5.8)  
**Status:** PROVISIONAL SPECIFICATION (Subject to Product & UX Approval)  
**Date:** 2026-11-19  

---

## 1. Executive Summary & Shell Integration

This specification details the user experience, information architecture, and screen layouts required to integrate the Browser Extension Fleet and AI-DLP Sensor into the unified Skanda GRC Platform.

### 1.1 Guiding Principles
1. **Privacy-by-Default Presentation:** Employee identities are displayed using deterministic cryptographic pseudonyms (e.g., `User-9a8f`). Deanonymization is strictly gated behind dual-custody authorization and the `EMPLOYEE_MONITORING` activation lock capability.
2. **AGX Terminology Compliance:** In accordance with the AGX Programme Charter, the UI avoids unprovable or absolute marketing claims. The UI uses truthful status indicators: *"Observed"*, *"Evaluated"*, *"Blocked under Rule X"*, and *"Configured"*; never *"100% Secure"*, *"Guaranteed Safe"*, or *"Unconditionally Compliant"*.
3. **Fail-Safe Operational Controls:** Administrative actions that affect enterprise productivity (such as Canary Policy Rollouts and Emergency Remote Kill-Switches) feature multi-step confirmation modals, rollback checkpoints, and immutable audit logging.

---

## 2. Information Architecture & Navigation

### 2.1 Sidebar Placement
The Browser Extension console integrates under the primary **AI Guardian** navigation group:

```text
├── Dashboard
├── Governance & Frameworks
├── Risk Management
├── Zero Trust Network Access (ZTNA)
├── AI Guardian (Enterprise AI Security)
│   ├── AI Assistant Chat
│   ├── AI Security Command Center
│   ├── ├── Overview & Metrics
│   ├── ├── Extension Fleet Management      <-- [NEW: SKANDA-AIG-EXT]
│   ├── ├── DLP Policies & Detection Rules   <-- [NEW: SKANDA-AIG-EXT]
│   ├── ├── Security Event Log              <-- [NEW: SKANDA-AIG-EXT]
│   ├── └── Extension Fleet Settings        <-- [NEW: SKANDA-AIG-EXT]
│   └── Shadow AI Discovery
└── Settings & Administration
```

### 2.2 Skanda Navigator Integration
The extension console registers deep links and natural language intents with the Skanda Navigator:
- *"Show me blocked prompts today"* -> Navigates to `/guardian/events?filter=BLOCKED&range=today`
- *"How many browser extensions are online?"* -> Navigates to `/guardian/fleet?filter=ACTIVE`
- *"Disable extension interception globally"* -> Opens Emergency Kill-Switch confirmation modal.
- *"Add regex rule for internal project code"* -> Navigates to `/guardian/policies/authoring`

---

## 3. Wireframe Specifications

### 3.1 Wireframe 1: Executive AI Security Dashboard (`/guardian/overview`)

**Purpose:** Executive overview displaying aggregate GenAI posture, endpoint fleet health, and data leak prevention metrics without exposing employee PII.

```text
+-------------------------------------------------------------------------------------------------------+
|  SKANDA GRC  |  AI Guardian > Security Overview                                     Tenant: Acme Corp |
+-------------------------------------------------------------------------------------------------------+
|  [ ShieldCheck ]  AI GUARDIAN ENDPOINT SENSOR STATUS: HEALTHY (412 Active Endpoints)                  |
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|  +--------------------+  +--------------------+  +--------------------+  +--------------------+       |
|  | TOTAL PROMPTS      |  | BLOCKED LEAKS      |  | ACTIVE ENDPOINTS   |  | TOP SHADOW AI APP  |       |
|  | 142,890            |  | 38                 |  | 412 / 450          |  | ChatGPT (62%)      |       |
|  | +12% from last week|  | 0 False Positives* |  | 91.5% Adoption     |  | Claude.ai (24%)    |       |
|  +--------------------+  +--------------------+  +--------------------+  +--------------------+       |
|                                                                                                       |
|  +------------------------------------------------+  +---------------------------------------------+  |
|  | LOCAL DETECTION LATENCY & HEALTH               |  | SENSITIVE DATA CATEGORIES DETECTED          |  |
|  |                                                |  |                                             |  |
|  |  Avg Edge Latency: 9.2 ms (WASM)               |  |  [==== 42% ====] API & Secret Keys (16)     |  |
|  |  Server Fallbacks: 14 (0.009%)                 |  |  [=== 28% ===]   Customer PII / SSN (11)    |  |
|  |  Active Policy Version: v2.4.1 (100% Synced)   |  |  [== 18% ==]     Financial Records (7)      |  |
|  |  Tamper Alarms (24h): 0 Detected               |  |  [= 12% =]       Source Code Snippets (4)   |  |
|  +------------------------------------------------+  +---------------------------------------------+  |
|                                                                                                       |
|  +-------------------------------------------------------------------------------------------------+  |
|  | RECENT INTERCEPTION HIGHLIGHTS (Privacy Preserved - Aggregated Findings)                        |  |
|  | TIME (UTC)     | DOMAIN         | RULE MATCHED       | SEVERITY | ACTION    | DETAILS           |  |
|  | 2026-11-19 23:10| chatgpt.com    | AWS_SECRET_KEY     | CRITICAL | BLOCKED   | [View Hash] [Inv] |  |
|  | 2026-11-19 22:45| claude.ai      | GDPR_PASSPORT_NUM  | HIGH     | BLOCKED   | [View Hash] [Inv] |  |
|  | 2026-11-19 21:30| copilot.ms.com | INTERNAL_ROADMAP   | MEDIUM   | WARNED    | [View Hash] [Inv] |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3.2 Wireframe 2: Extension Fleet Management (`/guardian/fleet`)

**Purpose:** Comprehensive endpoint device inventory, enrollment lifecycle, and tamper detection.

```text
+-------------------------------------------------------------------------------------------------------+
|  AI Guardian > Extension Fleet Management               [ + Generate Enrollment Token ] [ Export CSV ]|
+-------------------------------------------------------------------------------------------------------+
|  Filters: [ All Browsers v ] [ Health: All v ] [ Policy: v2.4.1 v ] [ Search Device ID or Hostname ]  |
+-------------------------------------------------------------------------------------------------------+
|  DEVICE ID        | HOSTNAME      | BROWSER    | OS        | AGENT VER | POLICY  | HEARTBEAT | STATUS |
+-------------------+---------------+------------+-----------+-----------+---------+-----------+--------+
|  dev_7c9e-6679... | ACME-WKS-890  | Chrome 131 | Win 11    | 1.0.0     | v2.4.1  | 12s ago   | ACTIVE |
|  dev_3a1b-4412... | MAC-ENG-042   | Edge 130   | macOS 15  | 1.0.0     | v2.4.1  | 45s ago   | ACTIVE |
|  dev_9f8e-1102... | ACME-FIN-019  | Chrome 131 | Win 11    | 0.9.8 (Old| v2.3.0  | 4m ago    | STALE  |
|  dev_00ab-9912... | ACME-REM-771  | Brave 1.70 | Linux     | 1.0.0     | v2.4.1  | 2h ago    | TAMPER!|
+-------------------------------------------------------------------------------------------------------+
|  Showing 1 - 4 of 412 devices                                           < Previous [ 1 ] 2 3 ... Next >|
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|  MODAL: [ Generate Enterprise Enrollment Token ]                                                      |
|  +-------------------------------------------------------------------------------------------------+  |
|  | 1. Expiration: [ 24 Hours v ]  2. Target Platform: [ Windows GPO / Intune Registry Package v ]      |
|  |                                                                                                 |  |
|  | Enrollment Token:  eyJh...[ 88 chars ]...k892  [ Copy Token ]                                    |  |
|  | Deploy via Windows Registry:                                                                    |  |
|  | HKLM\Software\Policies\Google\Chrome\3rdparty\extensions\<id>\policy\EnrollmentToken            |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3.3 Wireframe 3: Policy Authoring & Staged Rollout (`/guardian/policies`)

**Purpose:** Manage regex & keyword DLP rules, package compiler, and staged canary rollout percentages.

```text
+-------------------------------------------------------------------------------------------------------+
|  AI Guardian > DLP Policies & Detection Rules                             [ + New Rule ] [ Compile Pkg ]
+-------------------------------------------------------------------------------------------------------+
|  Active Package: v2.4.1 | SHA-256: 4a5b6c7... | Signed: YES | Rollout Stage: 100% Enforced            |
+-------------------------------------------------------------------------------------------------------+
|  RULE ID           | CATEGORY       | PATTERN / MATCHER        | SEVERITY | ACTION    | STATE         |
+--------------------+----------------+--------------------------+----------+-----------+---------------+
|  RULE_AWS_KEY      | API Credentials| /(AKIA[0-9A-Z]{16})/     | CRITICAL | BLOCK     | ENABLED       |
|  RULE_US_SSN       | Customer PII   | /\b\d{3}-\d{2}-\d{4}\b/  | HIGH     | BLOCK     | ENABLED       |
|  RULE_OPENAI_KEY   | API Credentials| /sk-[a-zA-Z0-9]{48}/     | CRITICAL | BLOCK     | ENABLED       |
|  RULE_ROADMAP_PROJ | Intellectual P.| /(Skanda|Hyperion|Titan)/| MEDIUM   | WARN_ONLY | ENABLED       |
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|  STAGED ROLLOUT CONTROLLER (Canary Release for v2.5.0-rc1)                                            |
|  +-------------------------------------------------------------------------------------------------+  |
|  | Canary Target: [ 10% Fleet (41 Endpoints) ]                                                     |  |
|  | [=========== 10% =============================================================] 100%             |  |
|  | Canary Metrics: 1,420 Prompts Evaluated | 0 False Positives Reported | Crash Rate: 0.00%        |  |
|  | [ Promote to 50% ]  [ Promote to 100% Production ]  [ Rollback Canary to v2.4.1 ]               |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3.4 Wireframe 4: Security Event Monitor (`/guardian/events`)

**Purpose:** Detailed event log for security analysts with pseudonymized identifiers and evidence hash inspect.

```text
+-------------------------------------------------------------------------------------------------------+
|  AI Guardian > Security Event Monitor                                               [ Auto-Refresh ON ]
+-------------------------------------------------------------------------------------------------------+
|  Filters: [ Severity: High & Critical v ] [ Action: Blocked v ] [ Time: Last 24 Hours v ]             |
+-------------------------------------------------------------------------------------------------------+
|  TIMESTAMP (UTC)    | SEVERITY | DOMAIN      | RULE TRIGGERED | EMPLOYEE (PSEUDO) | EVIDENCE HASH     |
+---------------------+----------+-------------+----------------+-------------------+-------------------+
|  2026-11-19 23:14:30| CRITICAL | chatgpt.com | RULE_AWS_KEY   | emp_pseudonym_9a8f| sha256-e3b0c44... |
|  2026-11-19 22:45:12| HIGH     | claude.ai   | RULE_US_SSN    | emp_pseudonym_110b| sha256-99a8b1c... |
|  2026-11-19 20:11:05| HIGH     | chatgpt.com | RULE_OPENAI_KEY| emp_pseudonym_44a1| sha256-88c7d6e... |
+---------------------+----------+-------------+----------------+-------------------+-------------------+
|                                                                                                       |
|  DRAWER: [ Event Detail: evt_99c8b7a6-11e2-45d6 ]                                                     |
|  +-------------------------------------------------------------------------------------------------+  |
|  | Device ID: dev_7c9e-6679... | Endpoint: ACME-WKS-890 | Browser: Chrome 131                        |  |
|  | Intercepted Target: https://chatgpt.com/ (Content omitted for privacy)                          |  |
|  | Matched Pattern: AWS Access Key ID (AKIA...) | Character Count: 420                             |  |
|  | Hash Verification: Match verified against client payload.                                       |  |
|  |                                                                                                 |  |
|  | Deanonymization Status: PROTECTED UNDER GDPR/DPDP.                                              |  |
|  | [ Unlock Real Identity (Requires 2-Admin Approval & Reason) ]                                    |  |
|  | [ Create GRC Incident ]  [ Add Domain to Blocklist ]  [ Close Inspection ]                      |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3.5 Wireframe 5: Incident Management Linkage (`/incident/new?source=guardian`)

**Purpose:** Escalates a critical AI-DLP event to a formal Skanda GRC incident case.

```text
+-------------------------------------------------------------------------------------------------------+
|  GRC Incident Response > Create Incident from AI Guardian Detection                                   |
+-------------------------------------------------------------------------------------------------------+
|  Title: [ CRITICAL DLP: Cloud Credential Leak Attempt on chatgpt.com                               ]  |
|  Severity: (•) Critical  ( ) High  ( ) Medium  ( ) Low                                                |
|  Framework Impact: [x] ISO/IEC 27001 (A.8.12)  [x] SOC 2 (CC6.6)  [x] ISO/IEC 42001 (B.7.2)         |
|                                                                                                       |
|  Linked Evidence Package:                                                                             |
|  +-------------------------------------------------------------------------------------------------+  |
|  | Evidence ID: EVD-DLP-20261119-01                                                                |  |
|  | Hash: sha256-e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855                  |  |
|  | Device Context: ACME-WKS-890 (Isolated from Network: NO)                                         |  |
|  | Chain of Custody: Automatically logged to `aig_audit_events` at 2026-11-19T23:14:30.000Z        |  |
|  +-------------------------------------------------------------------------------------------------+  |
|                                                                                                       |
|  Assignee: [ SecOps Incident Team v ]    Due Date: [ 2026-11-20 12:00 UTC ]                           |
|  [ Cancel ]                                                                [ Confirm & Open Incident ]|
+-------------------------------------------------------------------------------------------------------+
```

---

### 3.6 Wireframe 6: Extension Fleet Settings & Remote Kill-Switch (`/guardian/settings`)

**Purpose:** Central control plane settings, heartbeat tuning, domain filters, and emergency kill-switch.

```text
+-------------------------------------------------------------------------------------------------------+
|  AI Guardian > Extension Fleet Settings                                         Tenant: Acme Corp     |
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|  [ DANGER ZONE: EMERGENCY REMOTE KILL-SWITCH ]                                                        |
|  +-------------------------------------------------------------------------------------------------+  |
|  | State: [ ACTIVE (NORMAL ENFORCEMENT) ]                                                          |  |
|  | Disables all client-side interception in every enrolled browser across the tenant.              |  |
|  | Extensions switch to dormant passthrough mode within 60 seconds (or on next HTTP call).         |  |
|  |                                                                                                 |  |
|  | [ !!! ENGAGE EMERGENCY KILL-SWITCH (DISABLE EXTENSIONS) !!! ]                                   |  |
|  +-------------------------------------------------------------------------------------------------+  |
|                                                                                                       |
|  GENERAL FLEET SETTINGS                                                                               |
|  +-------------------------------------------------------------------------------------------------+  |
|  | Heartbeat Interval: [ 60 Seconds v ]       Policy Check Interval: [ 300 Seconds v ]             |  |
|  | Max Offline Event Buffer: [ 500 Events v ] Edge Fallback Timeout: [ 1,500 ms v ]                |  |
|  | Fail-Mode Behavior: (•) Fail Open (Allow Prompt)  ( ) Fail Closed (Block Prompt)                |  |
|  +-------------------------------------------------------------------------------------------------+  |
|                                                                                                       |
|  DOMAIN INTERCEPTION SCOPE                                                                            |
|  +-------------------------------------------------------------------------------------------------+  |
|  | Active Monitored Domains (4):                                                                     |  |
|  | - chatgpt.com [ Intercept & Enforce ]                                           [ Edit ] [ Del ]|  |
|  | - claude.ai [ Intercept & Enforce ]                                             [ Edit ] [ Del ]|  |
|  | - copilot.microsoft.com [ Monitor Only ]                                        [ Edit ] [ Del ]|  |
|  | - perplexity.ai [ Intercept & Enforce ]                                         [ Edit ] [ Del ]|  |
|  | [ + Add Monitored GenAI Domain ]                                                                |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```

---

## 4. Accessibility, Internationalization & Responsive Design

- **WCAG 2.1 AA Compliance:** Color contrast ratio >= 4.5:1 on all text elements and status badges. Focus rings (`ring-2 ring-primary-500`) visible on keyboard tab traversal.
- **i18n Translation Keys:** All user-facing strings are assigned keys in `src/locales/` (e.g., `guardian.fleet.title`, `guardian.killswitch.warning`).
- **Responsive Layout:** Desktop-first (1280px+ optimized for SecOps consoles) with collapsible side panels down to 768px tablet viewports.
