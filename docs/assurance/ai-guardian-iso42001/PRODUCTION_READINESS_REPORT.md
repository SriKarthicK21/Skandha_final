# SKANDA ENTERPRISE PRODUCT ASSURANCE — Enterprise Production Readiness & Maturity Report (Phase 12)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P12-PROD` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §18–§19) |
| **Assessment Snapshot** | `SNAP-S2-20261202-1629` (`HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`) |
| **Date (IST)** | `2026-12-02T17:20:00+05:30` |

> **Rule Enforcement (`§18`):** Any single open **`P0 Critical`** finding caps the affected dimension at **`<= L2`** *(Structured / Prototype — Not Production Safe)* and mandates an overall readiness decision of **`NOT_READY`**. Prior internal readiness claims (`docs/iso42001/03-readiness.md` claiming Stage 2 audit readiness and hardcoded `Grade A+ 92.4%` in `iso42001Service.ts`) are explicitly **`REFUTED BY EVIDENCE`**.

---

## 1. Overall Module Readiness Decisions (`[FACT]`)

| Module | Overall Assessed Maturity | Weighted Readiness Assessment | Official Production Decision (`§19`) | Limiting P0 Blockers |
|---|---|---|---|---|
| **Module 1: Skanda AI Guardian** | **`L1` – `L2` *(capped `<= L2`)* ** | Sub-component libraries exist in uncommitted WT, **but `0/16` live HTTP routes operate** and critical DB/KMS/DLP/ext gates fail | **`NOT_READY`** *(must stay `IN_DEVELOPMENT`)* | `AIG-FND-001..005, 007..011`; `AIA-FND-007..009` |
| **Module 2: ISO/IEC 42001 AIMS** | **`L1` – `L2` *(capped `<= L2`)* ** | Express routes enforce RBAC cleanly (`119/119`), **but `0` DB tables exist (`7` RAM `Map`s)**, AI-SIA has SoD bypass, and mounted UI uses unscoped `localStorage` | **`NOT_READY`** | `AIA-FND-001..003`, `009`, `010`, `011`, `013` |

---

## 2. Fourteen-Dimension Maturity Model (`L0`–`L5`) Breakdown (`[FACT]`)

*(Scale: `L0` Absent · `L1` Initial/Prototype · `L2` Structured/Controlled Prototype [P0 Cap Ceiling] · `L3` Defined & Persistent · `L4` Measured & Integrated · `L5` Optimised Continuous Assurance)*

| # | Assurance Dimension | AI Guardian (`L0`–`L5`) | ISO/IEC 42001 (`L0`–`L5`) | Evidence & Cap Justification (`[FACT]`) |
|---|---|---|---|---|
| `D01` | **Architecture & Git Baseline Discipline** | **`L1`** | **`L1`** | AIG runtime uncommitted in WT (`AIG-FND-001`); ISO 42001 split-brain between Hub + 4 orphaned modules (`CHK-P0`). |
| `D02` | **Database Persistence & PostgreSQL RLS** | **`L1`** *(P0 cap)* | **`L0`–`L1`** *(P0 cap)* | `0` AIG/ISO tables in `data/skanda.sqlite`; AIG `018`–`021` lack executable RLS & collide on `018`; ISO uses RAM `Map`s + `localStorage` (`CHK-P5`). |
| `D03` | **Identity, Auth, Cryptography & KMS** | **`L1`** *(P0 cap)* | **`L2`** | `LocalDevelopmentKmsProvider` & `ZtnaWebhookVerificationService` strong; **broken** by `akv-wrap` plaintext stub, DB `null` fail-open, optional `ath`, and uninvoked `authenticateDevice` (`CHK-P2`). |
| `D04` | **RBAC & Authorisation Governance** | **`L1`** *(P0 cap)* | **`L2`** | ISO 42001 `119/119` cells enforce RBAC cleanly (`CHK-P3`), capped by `src/utils/rbacFrontend.ts:426` `46/47` regression & AI-SIA SoD bypass; AIG admin routes lack `requirePermission()`. |
| `D05` | **Multi-Tenant Isolation** | **`L1`** *(P0 cap)* | **`L1`** *(P0 cap)* | `GET /suppliers` static global leak + `localStorage` cross-tenant leak (`AIA-FND-001`); `aig_telemetry_events` global PK collision + PG RLS `BLOCKED_BY_ENVIRONMENT` (`PRQ-01`). |
| `D06` | **API Contract & Runtime Availability** | **`L0`–`L1`** *(P0 cap)* | **`L2`** | **`0/16` AIG HTTP endpoints operational** (`11` `423` + `5` `599` hang); `17/17` ISO routes respond but `PUT /ai-systems/:id` allows `id` hijack. |
| `D07` | **Functional Accuracy & Detection Efficacy** | **`L1`** *(P0 cap)* | **`L2`** | Held-out DLP `59.26%` recall / `50%` FPR (`CHK-P1`); `2/6` adapters extract+writeBack; `egressDisabledInIncrement1: true`; `POST /soa/update` validates cleanly (`PASS`). |
| `D08` | **Cross-Module GRC / CAPA / WORM Integration** | **`L1`** | **`L1`** *(P0 cap)* | `0/5` end-to-end integration flows working (`CHK-P4`); `CryptographicWormLedger` volatile RAM only (`AIA-FND-003`). |
| `D09` | **Skanda AI Gateway & Responsible AI** | **`L2`** *(P0 cap)* | **`L1`** *(P0 cap)* | `ProviderRouter`/`OutboundDataProtection` (`Mode P`) solid (`SEC-AI-01..03`), **bypassed** by `geminiAiChatRoutes.ts` (`AIA-FND-009`); `7/10` RAI artefacts static mock only (`CHK-P9`). |
| `D10` | **UI / UX & Accessibility** | **`L2`** | **`L1`** | `FEATGenAIRiskSentinel` properly demo-gated (`AIG-FND-015` SSR clean), **but** `0/9` UIs call live APIs, ISO Hub shows fake `'Grade A+'`, `8/9` miss ARIA (`CHK-P7`). |
| `D11` | **Performance & Failure Resilience** | **`L2`** | **`L1`** *(P0 cap)* | Library CPU benchmarks sub-ms (`p50 = 0.011 ms` DLP, `CHK-P8`), **but** `5/5` policy/telemetry routes hang connections indefinitely & restart wipes ISO/WORM state. |
| `D12` | **Automated Testing & Regression Coverage** | **`L2`** | **`L1`** | Strong isolated Vitest/extension unit tests (`29/29`, `9/9`), **but** `rbac-authorization` fails `46/47`, HTTP tests fail sandbox loopback (`PRQ`), `validatePhase10` pads `assert(true)`. |
| `D13` | **Operational Telemetry, SLOs & Runbooks** | **`L1`** | **`L1`** | Zero retention TTL jobs, Prometheus metrics, or live deployment runbooks (`AIG-FND-024`). |
| `D14` | **CI/CD Pipeline & Supply Chain Gates** | **`NOT_VERIFIABLE` (`L0` assumed)** | **`NOT_VERIFIABLE` (`L0` assumed)** | `.github/` absent (`PRQ-10`). |

---

## 3. Conditions Required to Reconsider Readiness Decision (`[FACT]`)

1. Closure of all **`15` P0 findings** (`9` `AIG-FND` + `6` `AIA-FND`) verified by freshly executed passing integration runs on a clean committed git branch.
2. External environment prerequisites `PRQ-01` (PostgreSQL non-superuser RLS validation), `PRQ-02` (real Cloud KMS), `PRQ-03` (extension packaging/CSP), `PRQ-04` (authoritative ISO/IEC 42001 text confirmation), and `PRQ-10` (CI/CD gates) resolved and evidenced.
3. Explicit deprecation/retraction of inaccurate prior internal claims (`docs/iso42001/03-readiness.md` and fake `92.4% / Grade A+` UI defaults).
