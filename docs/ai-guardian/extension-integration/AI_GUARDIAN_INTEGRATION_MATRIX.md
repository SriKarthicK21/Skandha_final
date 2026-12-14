# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# COMPONENT TRACEABILITY & INTEGRATION MATRIX

**Document ID:** `SKANDA-AIG-EXT-MTX-001`  
**Classification:** Engineering Traceability Matrix  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target Environment:** Skanda GRC Platform & Browser Extension Sensor  
**Status:** PROVISIONAL INTEGRATION MATRIX  
**Date:** 2026-11-19  

---

## 1. Traceability Matrix Overview

This matrix maps all architectural components across four operational tiers:
1. **Extension Client Tier** (Browser Runtime / Sensor)
2. **Backend API & Data Plane** (Express / Database / Activation Locks)
3. **Frontend Console Tier** (Skanda Web Shell / React 19)
4. **Shared Governance & Compliance Tier** (Rules / Audit / Incident Linkage)

### Status Definitions:
- `EXISTING_PRODUCTION`: Active, tested, and operational in Skanda repository today.
- `PROTOTYPE_REQUIRES_HARDENING`: Exists in `ai-guard-phase1` prototype; requires remediation.
- `PROPOSED_NEW`: New architectural component designed for integration.
- `GAP_IDENTIFIED`: Critical operational void requiring implementation.

---

## 2. Component Traceability Matrix

| Component Name | Layer | Target / Existing File Path | Status | Priority | Owner / Bounded Context | Dependencies | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **WXT Core Runtime** | Extension | `entrypoints/background.ts` | `PROTOTYPE_REQUIRES_HARDENING` | P0 | Browser Security Eng | WXT 0.20.6 | Replaces `setInterval` with `chrome.alarms`; supports MV3 dormancy recovery. |
| **Shadow DOM Dialog** | Extension | `entrypoints/content/notice.ts` | `PROTOTYPE_REQUIRES_HARDENING` | P0 | Frontend / Security | None | Uses `#shadow-root (closed)` with encapsulated CSS; host page cannot hide or alter. |
| **Manifest Permissions** | Extension | `wxt.config.ts` | `PROTOTYPE_REQUIRES_HARDENING` | P0 | Browser Security Eng | None | Strips `https://*/*`; restricts permissions to monitored GenAI domains. |
| **WebCrypto Enrollment** | Extension | `lib/crypto/deviceKey.ts` | `PROPOSED_NEW` | P0 | Browser Security Eng | WebCrypto API | Generates non-exportable P-256 keypair; signs backend challenge. |
| **Local WASM Rule Engine** | Extension | `lib/detector/wasmEngine.ts` | `PROPOSED_NEW` | P0 | Extension Core Eng | Package Compiler | Executes pre-compiled DLP AST; sub-15ms latency; zero network leakage. |
| **Offline Event Buffer** | Extension | `lib/storage/eventQueue.ts` | `PROPOSED_NEW` | P1 | Extension Core Eng | IndexedDB | Buffers up to 500 events; FIFO eviction; flushes on network reconnect. |
| **Pseudonymization Client**| Extension | `lib/privacy/masking.ts` | `PROPOSED_NEW` | P1 | Privacy Engineer | WebCrypto SHA-256 | Deterministically hashes employee identifiers with tenant salt. |
| **Remote Kill Listener** | Extension | `lib/runtime/killSwitch.ts` | `PROPOSED_NEW` | P0 | Extension Core Eng | Background Worker | Checks kill state on every heartbeat/sync; disables interception if set. |
| **Managed Schema GPO** | Extension | `public/managed_schema.json` | `PROPOSED_NEW` | P1 | DevSecOps Lead | Chrome Enterprise | Exports Registry / Plist schema for MDM pre-configuration. |
| **Tenant Guard** | Backend | `server/lib/tenantGuard.ts` | `EXISTING_PRODUCTION` | P0 | Backend Core Arch | Express Middleware | Rejects conflicting body/header `tenantId` with HTTP 403 and audit log. |
| **AI Access Middleware** | Backend | `server/middleware/aiAccess.ts` | `EXISTING_PRODUCTION` | P0 | Backend Core Arch | RBAC Permissions | Validates verified tenant JWT; enforces fail-closed permission checks. |
| **Activation Lock Guard**| Backend | `server/lib/activationLock.ts` | `EXISTING_PRODUCTION` | P0 | Governance Arch | System Config | Enforces tenant capability checks (`ENDPOINT_AGENT_DEPLOYMENT`, etc.). |
| **Device Enrollment API**| Backend | `server/routes/aigDeviceRoutes.ts` | `PROPOSED_NEW` | P0 | Platform Backend Eng | Migration 020 | Manages enrollment token exchange and cryptographic challenge verification. |
| **Policy Bundle Server** | Backend | `server/routes/aigPolicyRoutes.ts` | `PROPOSED_NEW` | P0 | Platform Backend Eng | Package Compiler | Distributes signed `.pkg` files with ETag/conditional HTTP headers. |
| **Event Ingestion API** | Backend | `server/routes/aigEventRoutes.ts` | `PROPOSED_NEW` | P1 | Platform Backend Eng | `X-Idempotency-Key`| Ingests batched events; enforces deduplication; writes to audit log. |
| **Rule Package Compiler**| Backend | `server/services/packageCompiler.ts`| `PROPOSED_NEW` | P0 | Security Architect | Ed25519 Signer | Compiles DLP regex rules into optimized, signed AST packages. |
| **Device Table Migration**| Database| `server/migrations/020_aig_devices.ts`| `PROPOSED_NEW` | P0 | Database Admin | SQLite / Postgres | Creates `aig_endpoint_devices` table with tenant FK and indexes. |
| **Package Table Migration**| Database| `server/migrations/021_aig_packages.ts`| `PROPOSED_NEW` | P0 | Database Admin | Migration 020 | Creates `aig_detector_packages` table for versioned rule storage. |
| **Extension Events Table**| Database| `server/migrations/022_aig_events.ts`| `PROPOSED_NEW` | P1 | Database Admin | Migration 020 | Creates `aig_extension_events` table for telemetry retention. |
| **Audit Ledger** | Database| `server/db/schema.ts` (`aig_audit_events`)| `EXISTING_PRODUCTION` | P0 | Security Architect | Schema v1 | Immutable ledger recording all lifecycle events and kill-switch activations. |
| **Overview Dashboard** | UI | `src/components/guardian/ExtensionOverview.tsx`| `PROPOSED_NEW` | P1 | Frontend UI Lead | React 19 / Tailwind | Displays aggregated metrics, top shadow AI domains, zero employee PII. |
| **Fleet Management UI** | UI | `src/components/guardian/ExtensionFleet.tsx`| `PROPOSED_NEW` | P1 | Frontend UI Lead | React 19 / Lucide | Device inventory table, status filters, enrollment token generator modal. |
| **Policy Authoring UI** | UI | `src/components/guardian/PolicyAuthoring.tsx`| `PROPOSED_NEW` | P1 | Frontend UI Lead | React 19 / Monaco | Rule editor, regex test sandbox, staged canary rollout slider. |
| **Security Event Monitor**| UI | `src/components/guardian/EventMonitor.tsx`| `PROPOSED_NEW` | P1 | Frontend UI Lead | React 19 / Lucide | Chronological event stream, pseudonymized users, evidence hash viewer. |
| **Emergency Kill Console**| UI | `src/components/guardian/KillSwitchConsole.tsx`| `PROPOSED_NEW` | P0 | Frontend UI Lead | React 19 / Modal | Dual-confirmation modal to trigger immediate tenant-wide remote shutoff. |
| **Navigator Integration**| Shell | `src/navigation/Navigator.tsx` | `EXISTING_PRODUCTION` | P2 | Product / UX Lead | Skanda Shell | Registers natural language intents for extension fleet and DLP inspection. |
| **GRC Incident Linkage** | GRC | `src/components/incident/IncidentCreator.tsx`| `EXISTING_PRODUCTION` | P1 | GRC Product Lead | Capa/Incident Mod | Creates GRC incident case linked to extension block event and evidence hash. |

---

## 3. Dependency Graph & Critical Path

```text
Migration 020 (Devices) ──> Device Enrollment API ──> Extension WebCrypto Client
                                                               |
Package Compiler ──────────> Policy Bundle API ────────> Extension WASM Engine
                                                               |
Shadow DOM Hardening ──────────────────────────────────> Content Script Interceptor
                                                               |
Event Ingestion API <─────── IndexedDB Buffer <───────── Extension Event Generator
         |
         v
aig_audit_events ──────────> GRC Incident Module ──────> Management Console UI
```

---

## 4. Verification & Gate Governance

- **Gate 1 Promotion Requirement:** Every component marked `P0` must pass automated unit testing, static security analysis, and architectural review before merging into `main`.
- **Zero Regression Rule:** The introduction of proposed components shall introduce zero regressions to existing ZTNA, continuous compliance, or onboarding modules.
