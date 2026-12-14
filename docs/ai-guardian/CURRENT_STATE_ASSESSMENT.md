# SKANDA AI GUARDIAN: CURRENT-STATE REASSESSMENT & GROUND TRUTH (v2)
## Phase AIG-DLP-0: Historical Verification, Codebase Inspection & Security Baseline
**Document Reference:** `SKD-AIG-DLP-0-ASSESS-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY & DLP AUDIT  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** CTO, Principal Cybersecurity Architect, Enterprise DLP Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Executive Summary & Verification of Historical References

In accordance with Section 0 and Section 3.1 of the program specification, this assessment verifies the ground truth of the Skanda repository as of **2026-11-18** against historical references and previous phase baselines.

#### 1.1 Verification of Historical Git References
- **Target Tag & Commit:** Verified tag `aig-0` exists in the repository, pointing to commit `e895b6d6f15698849fd0d488afc380dd70552947` (`e895b6d`) on branch `ai-guardian/aig-0`.
- **Active Working Base:** The active branch is `ai-guardian/gate-3b` (incorporating Gate 3b-1/3b-2 tenancy hardening, UCME Phase 1 `UCME-1A` through `UCME-1D-1`, Skanda Intelligence `SI-3A` through `SI-3B-2`, and LIRA `LIRA-1A`).
- **Confirmation:** The historical references cited in the brief (commit `e895b6d`, 12 findings, 24-capability inventory, 14-source catalogue, threat IDs T-01 to T-45) were directly inspected and verified from git history.

#### 1.2 Core Architectural Finding
$$\mathbf{Skanda\ currently\ has\ zero\ real\ AI\ Data\ Loss\ Prevention\ (DLP)\ capability.}$$
$$\mathbf{No\ aig\_\ database\ table\ exists,\ no\ connector\ observes\ employee\ AI\ use,\ and\ no\ content\ inspection\ engine\ exists.}$$
$$\mathbf{Multiple\ legacy\ screens\ and\ background\ jobs\ present\ simulated\ or\ hardcoded\ data\ as\ live\ monitoring.}$$

---

### 2. Reassessment of the Twelve Historical AIG-0 Findings

| Finding ID | Severity | Finding Summary & Historical State | Current State in Code (2026-11-18) | Verdict | Evidence (File & Line) |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **AIG-F01** | **P1 / High** | `TelemetryIngestionPipeline` unconditionally runs every 30s at boot, generating fabricated Microsoft telemetry and PASS results for `tenant-acme`. | Still present in `server.ts:7293` and `server/services/TelemetryIngestionPipeline.ts`. Runs unconditionally; generates synthetic PASS results with fake Entra Graph claims. | **STILL PRESENT** | `server.ts:7293`<br>`TelemetryConnectors.ts:266-300` |
| **AIG-F02** | **P1 / High** | `server/telemetryMonitoringRoutes.ts` derives tenant from query string with fallback to `tenant-acme`. | Legacy monitoring routes still exist on `server/telemetryMonitoringRoutes.ts:462`. Not yet gated by token-only `authenticateTenant`. | **STILL PRESENT** | `server/telemetryMonitoringRoutes.ts:462` |
| **AIG-F03** | **P1 / High** | Client components use `Math.random()` to generate fake `"sha256-"` digests. | Reconfirmed in `AISIAAssessmentWizard.tsx:589` and `ISO42001SoAGenerator.tsx:252`. | **STILL PRESENT** | `AISIAAssessmentWizard.tsx:589`<br>`ISO42001SoAGenerator.tsx:252` |
| **AIG-F04** | **P2 / Med** | Demo fixtures and demo mode switchable in any tenant via `?demo=1` or localStorage. | Demo flag switch still present in `Sidebar.tsx:120` and `OnboardingWizard.tsx:71-74`. Allows users in non-demo tenants to toggle demo tools. | **STILL PRESENT** | `Sidebar.tsx:120` |
| **AIG-F05** | **P2 / Med** | ISO 42001 client service stores compliance state in browser `localStorage`. | State stored in browser localStorage with `INITIAL_*` seeds. No server system of record. | **STILL PRESENT** | `src/services/iso42001Service.ts:150-160` |
| **AIG-F06** | **P2 / Med** | Live guardrail badges and pulsing beacons displayed over static or simulated data. | Reconfirmed on `FEATGenAIRiskSentinel.tsx:274`, `ISO42001EnterpriseHub.tsx:186`, and `AIExecutiveBriefingView.tsx:221`. | **STILL PRESENT** | `FEATGenAIRiskSentinel.tsx:274` |
| **AIG-F07** | **P1 / High** | Planned `aig_control_mappings` duplicates platform control mapping engine. | Resolved architecturally in UCME Phase 1 (`server/services/controlMapping/`). AI Guardian mappings will 100% reuse `cm_requirement_mappings`. | **RESOLVED IN DESIGN** | `docs/ucme/phase1/` |
| **AIG-F08** | **P1 / High** | Data model missing truth dimensions, Monitoring Charters, vendor records, idempotency keys. | Resolved in target architecture design (see `AI_DLP_ARCHITECTURE.md`). Awaiting schema implementation in AIG-DLP-1. | **RESOLVED IN DESIGN** | `docs/ai-guardian/` |
| **AIG-F09** | **P0 / Crit** | Database tenant isolation: runtime role owns all tables; SQLite has no RLS; PostgreSQL RLS not live in workspace. | PostgreSQL migrations 002/009/013/014/015/016 declare RLS with FORCE, but no live PostgreSQL instance is running in workspace. SQLite uses application-level filtering. | **STILL PRESENT (BLOCKED)** | `server/db/sqliteManager.ts`<br>`016_ucme.sql:150-164` |
| **AIG-F10** | **P0 / Crit** | Master containment not live on production branch. | Gate 3b-1 and Gate 3b-2 established router-level authentication and tenant guards on AI routes, but legacy `/api/persistence/*` JSON blob remains. | **PARTIALLY RESOLVED** | `server/middleware/aiAccess.ts`<br>`server.ts:335` |
| **AIG-F11** | **P1 / High** | No secret store; `EnterpriseSecretsManager.ts` derives key from hardcoded literal. | Master key literal `skanda-hsm-master-kms-cmk-2026` still present. Platform decision D9 (KMS provider) remains unresolved. | **STILL PRESENT (BLOCKED)** | `EnterpriseSecretsManager.ts:58,105` |
| **AIG-F12** | **P2 / Med** | Legacy mapping engine defaults to `tenant-acme-corp` and seeds 15 "VERIFIED" crosswalks. | Quarantined. UCME-1C mapping engine built. Legacy route still present in `server/crossFrameworkComplianceRoutes.ts`. | **PARTIALLY RESOLVED** | `CrossFrameworkComplianceEngine.ts` |

---

### 3. Reassessment of the 24-Capability Inventory

In accordance with Section 3.1, all 24 AI-related components were inspected:
- **Partially Implemented (11 items):** `F-01` GenAI Sentinel, `F-02` ISO 42001 Hub, `F-03` AI-SIA Wizard, `F-04` SoA Generator, `F-05` AI Supplier Due Diligence, `F-06` ISO 42001 Modules, `F-07` AI Executive Briefing, `F-09` AI Risk Intelligence Copilot, `A-01` AI Risk Routes, `A-02` AI-SIA Routes, `A-03` ISO 42001 Telemetry API. All carry simulated data or client-side storage.
- **Not Implemented (6 items):** `A-04` ISO 42001 Red-Team (returns honest `NOT_EXECUTED`), `A-06` Telemetry Monitoring Routes (simulated in-memory), `A-07` TelemetryIngestionPipeline (simulated background job), `A-10` ZTNA Provider Adapters (returns honest `501 PROVIDER_NOT_IMPLEMENTED`), `A-13` Integration Fabric, `A-14` AI Guardian `aig_*` Tables (zero tables created in database).
- **Implemented, Not Fully Verified (4 items):** `F-08` AI Copilot & Gemini Chatbot (real model calls, but direct egress bypasses AI Gateway), `F-10` ZTNA Command Center, `A-05` SKANDA AI Gateway Routes, `A-08` Live Monitoring Pipeline (raw payload preservation risks).
- **Implemented and Verified (2 items):** `A-09` ZTNA Security Event Pipeline (HMAC verified), `A-11` Durable Audit Ledger (`platform_audit_ledger` SHA-256 hash chaining verified).
- **Implemented, Not Verified Against Live Source (1 item):** `A-12` GitHubMonitoringConnector.

#### Summary Finding
**16 of the 24 capabilities carry mock or hardcoded data or claim live monitoring without real telemetry.** No real AI DLP detection engine or shadow AI integration currently exists.

---

### 4. Integration Catalogue Baseline (14 Sources)

Re-verified the 14-source integration catalogue established in AIG-0:
- **Tier 1 (Core Identity, CASB & Endpoint):**
  - `I-01`: Microsoft Entra ID Sign-In & Audit Logs (Graph API). Verified against vendor documentation.
  - `I-02`: Microsoft Defender for Cloud Apps — Cloud Discovery (Generative AI category). Verified against vendor documentation.
  - `I-03`: Microsoft 365 Copilot Interactions (Office 365 Management Activity API / Purview audit). Verified against vendor documentation.
  - `I-04`: Microsoft Purview DSPM for AI (Activity explorer / Endpoint DLP). Verified against vendor documentation.
- **Tier 2 (Network, Gateway & EDR):**
  - `I-10`: Secure Web Gateway / CASB (Netskope, Zscaler). Unverified against official APIs in AIG-0.
  - `I-11`: Microsoft Defender for Endpoint (MDE Network Protection). Verified against vendor documentation.
  - `I-12`: DNS / Firewall telemetry. Log export only.
- **Tier 3 (AI Provider Compliance):**
  - `I-05`: Microsoft Azure OpenAI Service (Azure Monitor / Diagnostic Settings). Verified against vendor documentation.
  - `I-06`: OpenAI ChatGPT Enterprise (Compliance Platform / Admin API). Verified against vendor documentation.
  - `I-07`: OpenAI API Platform (Organization Audit Logs API). Verified against vendor documentation.
  - `I-08`: Anthropic Claude Enterprise (Compliance API). Verified against vendor documentation.
  - `I-09`: Google Workspace (Admin SDK Reports API `gemini_in_workspace_apps`). Verified against vendor documentation.
- **Tier 4 (ITSM & Ticketing):**
  - `I-13`: Jira / ServiceNow. Simulated connectors in code; unverified for AI Guardian.
- **Internal:**
  - `I-00`: SKANDA Internal AI Gateway (SI-3B). Exists in `server/services/ai/gateway/`; Mode P verified.

---

### 5. Threat Model Status (T-01 through T-45)

Threat IDs T-01 through T-29 were established in Gate 2 (`docs/ai-guardian/04-threat-model.md`). Commit `e895b6d` extended the model with T-30 through T-45, adding:
- `T-30`–`T-34`: Ingestion integrity, webhook spoofing, replay attacks, vendor credential theft.
- `T-35`–`T-38`: Shadow AI discovery evasion (direct API use, DNS over HTTPS, unmanaged mobile devices).
- `T-39`–`T-42`: Sensitive data leakage via telemetry payloads, prompt reconstruction attacks, canary leakage.
- `T-43`–`T-45`: False-positive abuse, denial-of-service via oversized documents, employee privacy rights violations.

All 45 threats are incorporated into the target architecture and defensive controls.
