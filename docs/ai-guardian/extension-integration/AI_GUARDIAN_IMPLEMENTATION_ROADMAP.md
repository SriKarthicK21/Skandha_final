# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# IMPLEMENTATION ROADMAP & PHASED RELEASE PLAN

**Document ID:** `SKANDA-AIG-EXT-ROD-001`  
**Classification:** Engineering Roadmap & Release Management  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target Environment:** Skanda GRC Platform & Browser Extension Sensor  
**Status:** PROVISIONAL ENGINEERING ROADMAP (Subject to Steering Committee Approval)  
**Date:** 2026-11-19  

---

## 1. Operating Rules & Constraints

1. **Dependency-Ordered Execution:** No increment shall begin until all preceding increments have met their formal acceptance criteria and passed verification gates.
2. **Calendar Date Discipline:** In accordance with Section 0.5 of the Governing Directive, this roadmap specifies dependency sequences, technical criteria, and operational gates. No speculative calendar dates are asserted.
3. **Branch-Only Engineering:** Implementation work will execute on designated feature branches; staging and production merges require separate explicit authorization.
4. **Activation Lock Precedence:** All endpoint-facing and administrative features are bound to authoritative capability flags. Capabilities default to `LOCKED` until explicitly enabled by tenant administrators.

---

## 2. Phased Increment Plan Overview

```
+-------------------------------------------------------------------------------------------------+
| INCREMENT 1: EXTENSION SECURITY HARDENING & RUNTIME ISOLATION                                   |
| - Closed Shadow DOM Injection                                                                  |
| - Scoped Host Permissions (Removal of https://*/*)                                             |
| - Manifest V3 Lifecycle Migration (chrome.alarms, chrome.storage.session)                       |
| - WebCrypto Asymmetric Keypair Generation                                                      |
+-------------------------------------------------------------------------------------------------+
                                                |
                                                v
+-------------------------------------------------------------------------------------------------+
| INCREMENT 2: BACKEND SENSOR API & CRYPTOGRAPHIC ENROLLMENT CORE                                |
| - Database Migrations: `aig_endpoint_devices`, `aig_detector_packages`                         |
| - Express 4.21 Routers under `/api/v1/guardian/extension/*`                                     |
| - Ed25519 / WebCrypto Challenge-Response Verification                                          |
| - Device JWT Issuance & `tenantGuard.ts` Multi-Tenant Validation                                |
| - Fail-Closed Capability Gating via `ActivationLockGuard`                                      |
+-------------------------------------------------------------------------------------------------+
                                                |
                                                v
+-------------------------------------------------------------------------------------------------+
| INCREMENT 3: DETECTOR PACKAGE COMPILER & LOCAL RULE ENGINE                                      |
| - AST Compiler & Regex Automata Optimizer in Backend                                            |
| - Signed Package Distribution Pipeline (`.pkg` with Ed25519 Signatures)                         |
| - Client-Side In-Memory WASM / WebWorker Matching Engine                                        |
| - Sub-15ms Latency Verification & Zero-Leakage Privacy Benchmark                                |
+-------------------------------------------------------------------------------------------------+
                                                |
                                                v
+-------------------------------------------------------------------------------------------------+
| INCREMENT 4: PRIVACY-PRESERVING EVENT PIPELINE & AUDIT INTEGRATION                              |
| - Client-Side IndexedDB Persistent Event Queue (FIFO, Max 500 Records)                          |
| - Pseudonymization Engine (HMAC-SHA256 Employee Masking)                                       |
| - Batch Event Ingestion API with `X-Idempotency-Key` Deduplication                             |
| - Immutable Audit Logging to `aig_audit_events`                                                 |
| - Justification Override & Manager Approval Workflow                                            |
+-------------------------------------------------------------------------------------------------+
                                                |
                                                v
+-------------------------------------------------------------------------------------------------+
| INCREMENT 5: ENTERPRISE CONSOLE UI & GRC INCIDENT WORKFLOWS                                     |
| - Skanda Web Shell Navigation Integration (`/guardian/fleet`, `/guardian/policies`, etc.)       |
| - React 19 / Tailwind Management Console (6 Screen Wireframe Implementation)                   |
| - Managed GPO / Intune Registry Configuration Export (`managed_schema.json`)                   |
| - GRC Incident Escalation & Cross-Framework Evidence Linking                                    |
| - Emergency Tenant-Wide Remote Kill-Switch Console                                             |
+-------------------------------------------------------------------------------------------------+
```

---

## 3. Detailed Increment Specifications

### 3.1 Increment 1: Extension Security Hardening & Runtime Isolation

- **Objective:** Eliminate critical architectural vulnerabilities in the browser extension prototype prior to backend connectivity.
- **Key Deliverables:**
  1. Refactor WXT content script injection to use a closed Shadow DOM (`#shadow-root (closed)`) with encapsulated styles.
  2. Scope manifest host permissions from `https://*/*` down to explicitly monitored GenAI domains (`chatgpt.com`, `claude.ai`, `copilot.microsoft.com`, `perplexity.ai`).
  3. Strip bloated file parsing libraries (`pdfjs-dist`, `xlsx`, `mammoth`) from content scripts.
  4. Replace `setInterval` polling with `chrome.alarms` to withstand MV3 service worker dormancy.
  5. Implement client-side key generation using the WebCrypto API (`ECDSA` / `P-256` or `Ed25519`) stored in non-extractable IndexedDB.
- **Entry Criteria:**
  - Prototype source code audited and frozen.
  - Zero static secrets confirmed in codebase.
- **Acceptance Criteria:**
  - Extension loads in Chrome 131+ without permission warnings for all web traffic.
  - Notice dialogs cannot be inspected, modified, or hidden by host page scripts.
  - Service worker successfully wakes from dormancy via `chrome.alarms` to run background tasks.
  - Memory consumption of content script remains under 15MB.
- **Rollback Procedure:** Revert WXT manifest and bundle configuration to baseline tag `proto-v0.1-prehardened`.
- **Required Approvers:** Browser Security Engineer, Lead Extension Developer.

---

### 3.2 Increment 2: Backend Sensor API & Cryptographic Enrollment Core

- **Objective:** Establish the secure multi-tenant backend gateway and cryptographic device enrollment lifecycle in Skanda.
- **Key Deliverables:**
  1. Author database migration (Migration 020) creating `aig_endpoint_devices` and `aig_detector_packages`.
  2. Implement Express routers under `server/routes/aigExtensionRoutes.ts`.
  3. Implement challenge-response verification endpoint (`POST /challenge/verify`) verifying client signatures against enrolled public keys.
  4. Issue short-lived, cryptographically signed Device JWTs carrying tenant context.
  5. Bind all routes to `ActivationLockGuard` enforcing `ENDPOINT_AGENT_DEPLOYMENT`.
  6. Enforce `tenantGuard.ts` on all incoming payloads (zero client-asserted `tenant_id`).
- **Entry Criteria:**
  - Increment 1 completed and verified.
  - Database schema reviewed and approved by Platform Architect.
- **Acceptance Criteria:**
  - Endpoints reject requests lacking verified Device JWTs with HTTP 401.
  - Requests containing mismatched body `tenant_id` return HTTP 403 and write to `aig_audit_events`.
  - Unlicensed tenants receive HTTP 403 `AIG_CAPABILITY_LOCKED`.
  - Challenge-response cryptographic handshake completes in <100ms.
- **Rollback Procedure:** Down-migration script reversing Migration 020; unmount router in `server.ts`.
- **Required Approvers:** Platform Architect, Security Architect, Database Administrator.

---

### 3.3 Increment 3: Detector Package Compiler & Local Rule Engine

- **Objective:** Implement the compiled, signed rule package distribution pipeline and client-side execution engine.
- **Key Deliverables:**
  1. Build backend Package Compiler converting Skanda DLP policies into optimized binary/JSON AST definitions.
  2. Implement package signing using Ed25519 private key.
  3. Implement `GET /policies/manifest` and `GET /policies/bundle/:packageId` with HTTP conditional caching (`ETag`, `If-None-Match`).
  4. Embed package signature verification and regex execution worker in extension background runtime.
  5. Verify sub-15ms client evaluation latency across 500 concurrent pattern rules.
- **Entry Criteria:**
  - Increment 2 completed and verified.
  - DLP rule schema standardized.
- **Acceptance Criteria:**
  - Extension downloads and validates signed package; drops tampered or corrupted bundles.
  - Local rule execution completes with average latency <10ms for standard text inputs (<64KB).
  - Absolute zero network calls made during local rule evaluation (zero data leakage verified via network sniffer).
- **Rollback Procedure:** Revert active package version pointer in `aig_detector_packages` to previous verified hash.
- **Required Approvers:** Security Architect, DevSecOps Engineer.

---

### 3.4 Increment 4: Privacy-Preserving Event Pipeline & Audit Integration

- **Objective:** Deploy the asynchronous, privacy-preserving event ingestion pipeline and justification workflow.
- **Key Deliverables:**
  1. Implement client-side IndexedDB event buffer with FIFO cap (500 records).
  2. Implement client-side pseudonymization hashing employee emails with tenant salt.
  3. Build `POST /events/batch` with `X-Idempotency-Key` deduplication and gzip decompression.
  4. Connect event ingestion directly into Skanda's immutable `aig_audit_events` ledger.
  5. Implement `POST /approvals/request` and status polling for user justification overrides.
- **Entry Criteria:**
  - Increment 3 completed and verified.
  - Privacy impact assessment signed off by Legal / DPO.
- **Acceptance Criteria:**
  - Events successfully flush on reconnection after simulated network offline period.
  - Duplicate batch payloads are deduplicated without generating duplicate audit entries.
  - No raw prompt content appears in database tables or logs.
  - Justification requests alert security analysts within 5 seconds.
- **Rollback Procedure:** Feature flag disable: `FEATURE_AIG_EVENT_INGESTION=false`.
- **Required Approvers:** Data Protection Officer (DPO), Enterprise Architect, Security Architect.

---

### 3.5 Increment 5: Enterprise Console UI & GRC Incident Workflows

- **Objective:** Deliver the unified React 19 management console and GRC incident response integration.
- **Key Deliverables:**
  1. Build React 19 console screens: Overview Dashboard, Extension Fleet Management, Policy Authoring & Staged Rollout, Event Monitor, Settings.
  2. Implement managed enterprise configuration schema (`managed_schema.json`) for Windows GPO and Microsoft Intune.
  3. Integrate deep linking with Skanda Navigator for natural language queries.
  4. Build one-click GRC Incident Escalation linking DLP block events to ISO 27001 / SOC 2 incident cases.
  5. Implement tenant-wide and device-specific Emergency Kill-Switch with dual-admin confirmation.
- **Entry Criteria:**
  - Increments 1 through 4 completed and verified.
  - Wireframe specifications approved by Product Manager.
- **Acceptance Criteria:**
  - Full end-to-end integration verified: prompt blocked in browser -> event logged -> incident opened in Skanda UI.
  - Kill-switch activation successfully stops extension interception across active browsers within 60 seconds.
  - UI meets WCAG 2.1 AA accessibility standards and supports light/dark themes.
- **Rollback Procedure:** Feature flag disable: `FEATURE_AIG_EXTENSION_UI=false`.
- **Required Approvers:** CISO, Head of Product, Lead UI Engineer.

---

## 4. Activation Lock & Feature Flag Matrix

| Feature / Subsystem | Activation Lock Capability Required | Environment Feature Flag | Default State |
| :--- | :--- | :--- | :--- |
| Extension Fleet Ingestion | `ENDPOINT_AGENT_DEPLOYMENT` | `FEATURE_AIG_EXTENSION_BACKEND` | `LOCKED / OFF` |
| Deep Prompt Fallback | `HIGH_RISK_PROMPT_INSPECTION` | `FEATURE_AIG_PROMPT_FALLBACK` | `LOCKED / OFF` |
| Employee Deanonymization | `EMPLOYEE_MONITORING` | `FEATURE_AIG_DEANONYMIZATION` | `LOCKED / OFF` |
| Canary Staged Rollouts | `CANARY_DEPLOYMENTS` | `FEATURE_AIG_CANARY_ROLLOUT` | `LOCKED / OFF` |
| GRC Incident Automation | `INCIDENT_AUTO_CREATION` | `FEATURE_AIG_INCIDENT_LINKAGE` | `LOCKED / OFF` |

---

## 5. Summary of Promotion Gates & Governance

Each increment promotion requires formal sign-off from the designated role categories:

```text
[ Increment 1: Hardening ] ---> Gate 1A Sign-off (Browser Security + Extension Lead)
                                    |
[ Increment 2: Backend API ] -> Gate 1B Sign-off (Platform Arch + Security Arch + DBA)
                                    |
[ Increment 3: Rule Engine ] -> Gate 1C Sign-off (Security Arch + DevSecOps)
                                    |
[ Increment 4: Telemetry ] ---> Gate 1D Sign-off (DPO + Enterprise Arch)
                                    |
[ Increment 5: UI & GRC ] ----> Gate 1E Sign-off (CISO + Head of Product)
```
