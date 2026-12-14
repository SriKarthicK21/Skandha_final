# SKANDA ENTERPRISE PRODUCT ASSURANCE — Cross-Module Integration Test Report (Phase 4)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P4-INT` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §9) |
| **Execution Artifact** | [p4_integration_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p4-integration/p4_integration_results.json) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` |
| **Date (IST)** | `2026-12-02T17:12:00+05:30` |

> **Label Legend:** **`[FACT]`** Verified from executed scripts & file inspection | **`[RECOMMENDATION]`** Remediation direction.

---

## 1. End-to-End Integration Summary (`[FACT]`)

Neither **AI Guardian** nor **ISO/IEC 42001** is wired into Skanda's downstream compliance, continuous monitoring, CAPA, durable audit ledger, or persistent relational database pipelines. Each component operates as an **isolated island** or fails at API boundaries:

| Scenario | End-to-End Flow Evaluated | Classification | Observed Status (`[FACT]`) | Breaking Boundary / Root Cause |
|---|---|---|---|---|
| **`INT-01`** | AI Guardian Telemetry -> `TelemetryIngestionPipeline` / `ContinuousComplianceEngine` / `DomainEventBus` / `CapaLifecycleEngine` | **`NOT_IMPLEMENTED`** | **`FAIL_DISCONNECTED`** | **`0/23`** files under `server/services/aiGuardian/**` reference `DomainEventBus`, `ContinuousComplianceEngine`, `CapaLifecycleEngine`, or `iso42001`. |
| **`INT-02`** | `PolicyService` (ES256 JWS) -> `/api/v1/ai-guardian/policy/*` -> `ExtensionSignatureVerifier` -> `content.ts` enforcement -> `/acknowledge` | **`AUTOMATED`** *(split library check)* | **`FAIL_PARTIAL_SPLIT`** | **3 breaks:** (1) HTTP `/policy/*` routes hang (`ESC-AIA-P0-03`); (2) Backend action enum (`BLOCK_AND_NOTIFY`) mismatches Extension `Decision` (`block`); (3) `extension/entrypoints/content.ts` hardcodes heuristic regex and never reads `ExtensionPolicyStore`. |
| **`INT-03`** | ISO/IEC 42001 AIMS Backend <-> AI Guardian / `ConfigurableRiskEngine` / `CapaLifecycleEngine` / `ISO42001EnterpriseHub.tsx` | **`NOT_IMPLEMENTED`** | **`FAIL_DISCONNECTED`** | Backend `iso42001Routes.ts` has `false` links to AI Guardian (`aig_*`), `CapaLifecycleEngine`, and `ConfigurableRiskEngine`. Mounted frontend (`ISO42001EnterpriseHub.tsx`) never calls `/api/v1/iso42001/*` and stores state in un-tenant-keyed `localStorage`. |
| **`INT-04`** | Governance Events -> `CryptographicWormLedger` & Durable Persistence | **`AUTOMATED`** | **`FAIL_VOLATILE_RAM_ONLY`** | `CryptographicWormLedger` (`verifyIntegrity()`) maintains valid Genesis + SHA-256 chain in RAM, **but `writesToDiskOrDb: false`** (`0` file/DB writes — loses full WORM chain on restart, `ESC-AIA-P0-02`). |
| **`INT-05`** | Browser Extension Clients (`background.ts`, `policy/client.ts`, `telemetry/client.ts`) <-> Server API Contract | **`AUTOMATED`** | **`FAIL_CONTRACT_MISMATCH`** | `background.ts` hardcodes `egressDisabledInIncrement1: true`; `policy/client.ts` & `telemetry/client.ts` send `Authorization: Bearer` tokens against server routes requiring `DPoP` scheme & point to localhost origins (`AIG-FND-006`/`010`). |

---

## 2. Detailed Integration Evidence (`[FACT]`)

### `INT-01` & `INT-03`: Cross-Module Decoupling
- Static & runtime verification (`p4_integration_results.json`) scanned all `23` TypeScript modules in `server/services/aiGuardian/**` (`refsDomainEventBus: 0`, `refsContinuousCompliance: 0`, `refsCapa: 0`, `refsIso42001: 0`) and `server/iso42001Routes.ts` (`isoRefsAig: false`, `isoRefsCapa: false`, `isoRefsRiskEngine: false`).
- AI DLP detections on endpoints **never** automatically register an unauthorised "Shadow AI" system inside ISO/IEC 42001 `AI Systems Inventory`, **never** open a CAPA nonconformity in `CapaLifecycleEngine` (`AIG-FND-018`), and **never** update Annex A / Continuous Compliance control scores.

### `INT-02` & `INT-05`: Backend <-> Extension Policy & Telemetry Contract
- Cryptographic policy signing & verification between `PolicyService.publishPolicy` and `ExtensionSignatureVerifier.verifyPolicyJws` **works deterministically in isolation** (`jwsVerified: true` in `INT-02`, matching Phase 1 `P1-POLICY`).
- However, the live HTTP bridge fails completely:
  1. `policy/client.ts` & `telemetry/client.ts` use `Bearer` auth instead of RFC 9449 `DPoP` (`usesBearerInsteadOfDPoPInClient: true`), and even if converted to `DPoP`, `policyRouter` & `telemetryRouter` hang permanently (`ESC-AIA-P0-03`).
  2. Policy schema mismatch: `PolicyRule.action` (`BLOCK_AND_NOTIFY` in backend) cannot execute identically against extension `Decision` (`allow | warn | redact | block`), and `extension/entrypoints/content.ts` (`extensionContentUsesSignedPolicyStore: false`) ignores the signed cache altogether.

### `INT-04`: `CryptographicWormLedger` Verification
- `CryptographicWormLedger.getInstance().verifyIntegrity()` reported `{ chainValid: true, blocksAudited: 1, integrityFailures: 0, merkleRoot: '924c497112a4615ecd8f7a6d48794106fdca0027662ae3e5d16473f96a36a465' }`.
- Inspection confirms zero disk/SQLite persistence (`writesToDiskOrDb: false`), violating §10 non-repudiation durability requirements. *(Contrast: `EnterpriseAuditService` delegates to `durableAuditLedger` when `SqliteManager` DB is attached, whereas `CryptographicWormLedger` has no SQLite backing at all.)*

---

## 3. Remediation Recommendations (`[RECOMMENDATION]`)
1. Publish normalised AI Guardian policy/telemetry violations onto `DomainEventBus` -> `CapaLifecycleEngine` + ISO/IEC 42001 `AI Systems` discovery feed once DB schemas are deployed.
2. Unify `PolicyRule.action` / extension `Decision`, wire `content.ts` to `ExtensionPolicyStore`, and switch extension HTTP clients to `DPoP` proofs including mandatory `ath`.
3. Persist `CryptographicWormLedger` blocks atomically in relational tables / append-only object storage rather than RAM arrays.
