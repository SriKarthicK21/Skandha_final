# SKANDA AI GUARDIAN — Human-Supplied Prerequisites Tracker (`AIG_PREREQUISITES.md`)

| Control Field | Value |
|---|---|
| **Document ID** | `SKD-AIG-E2-PRQ` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:11:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`aig-exec-002-integration`) |
| **Release** | `R0 — Baseline Reconciliation` |
| **Status** | `PENDING_APPROVAL` *(Stop Gate: `PRQ-01` required before promoting any WT component)* |

> **Label Legend:**
> - **`[FACT]`** — Observed missing prerequisite status from repository/prompt inputs.
> - **`[ASSUMPTION]`** — Expected verification unblock once prerequisite is supplied by named human owner.
> - **`[RECOMMENDATION]`** — Suggested governance/technical criteria for fulfilling each prerequisite.

---

## 1. Prerequisites Register (`PRQ-01` – `PRQ-08`)

Per Directive §3.6: **Zero prerequisites were supplied in the R0 invocation.** All `8` items are recorded as **`PENDING`**. Any finding or release depending on a `PENDING` prerequisite cannot pass `VERIFIED_RESOLVED` and must halt at `FIXED_PENDING_VALIDATION` or `BLOCKED`.

| ID | Prerequisite | Needed For | Likely / Suggested Owner Role | Current Status | Available Evidence & Impact if Unresolved |
|---|---|---|---|---|---|
| **`PRQ-01`** | **Explicit human owner confirmation to adopt & promote uncommitted (`WT_ONLY`) AI Guardian code** (`120` untracked AIG files + diffs in `server.ts`, `rbacFrontend.ts`, `permissions.ts`, `package.json`, `landingContent.ts`, `FEATGenAIRiskSentinel.tsx`) | **`R0` promotion (`§3.3`) -> `R1` `AIG-FND-001`–`011`** | **Engineering Lead / Tech Owner** *(unconfirmed — likely commits by `Security Auditor <auditor@skanda.local>`, local workspace `karthikeyan.j`)* | **`PENDING`** *(STOP CONDITION)* | **`[FACT]`** Local uncommitted files carry no git author signature and include `9` pre-staged files + `150` tracked diffs + `120` untracked AIG files (`evidence/r0/r0_baseline_summary.json`). **Must confirm adoption before copying any `WT_ONLY` file into `scratch/skanda-aig-exec002`.** |
| **`PRQ-02`** | **Written approval to add runtime SDK dependencies** (specifically official Azure Key Vault `@azure/keyvault-keys` and `@azure/identity` client libraries — or approved cloud KMS equivalent — recording exact package name, version, licence, and SBOM/lockfile impact; also covers any XLSX/dev/test dependency if ever needed, though zero XLSX deps were added for R0) | **`R1` `P0-02` (`AIG-FND-003`, `004`), `R3` SBOM** | **CTO / AppSec / Supply-Chain Lead** | **`PENDING`** | **`[FACT]`** `package.json` currently contains zero `@azure/keyvault-*`, `@azure/identity`, or `@aws-sdk/client-kms` packages. `AIG-FND-003` and `AIG-FND-004` stay `BLOCKED` / `FIXED_PENDING_VALIDATION` without KMS SDKs. |
| **`PRQ-03`** | **Provisioned non-production Azure Key Vault**, managed/workload identity or non-prod service principal credentials (injected out-of-band via environment/vault config — never committed), RBAC key permissions (wrap/unwrap/sign/verify without private key export), and network rules | **`R1` `P0-02` validation (`AIG-FND-003`, `004`)** | **Cloud Infrastructure / DevSecOps Lead** | **`PENDING`** | **`[FACT]`** Without a live non-prod Key Vault (`PRQ-03`), provider contract/unit tests with fakes/KATs can execute, but `AIG-FND-003` and `AIG-FND-004` **must stop at `FIXED_PENDING_VALIDATION`** (cannot reach `VERIFIED_RESOLVED`). |
| **`PRQ-04`** | **Ephemeral non-production PostgreSQL instance** matching production major version (`PG 15+`), configured with separate **non-superuser, non-table-owner `skanda_app` role** (`NOBYPASSRLS`) and `skanda_migrator` owner role matching production RLS topology | **`R1` `P0-01` / RLS validation (`AIG-FND-002`) & `R2`** | **Database Architect / DevOps Lead** | **`PENDING`** | **`[FACT]`** SQLite lacks RLS completely and superuser Postgres roles bypass `FORCE ROW LEVEL SECURITY` (`false PASS`). Without `PRQ-04`, `AIG-FND-002` **cannot exceed `FIXED_PENDING_VALIDATION`**. |
| **`PRQ-05`** | **Named Security Reviewer** (for `R0`–`R5` release acceptance & finding closure) and **Independent Security Validator** (external/independent party for `G16`/`G17`, penetration test) | **All releases (`R0`–`R5`)** | **CISO / Security Governance** | **`PENDING`** | **`[FACT]`** Section 4 & Section 13 forbid AI executor self-acceptance. Every release stops in `PENDING_APPROVAL` until named human reviewer signs `CHK-EXEC002-Rn.md`. |
| **`PRQ-06`** | **Privacy Officer (DPO) approval** of synthetic DLP corpus (confirming zero real PII, reserved ranges/synthetic generation rules, access restriction, and residual checksum collision risk) + privacy-design decisions (`K >= 5` cohort floor, `actor_pseudonym` salting, dual-custody break-glass workflow, retention TTLs) | **`R1` `P0-04`, `P0-05` & `R3`** | **Data Protection Officer (DPO) / Legal** | **`PENDING`** | **`[FACT]`** Current corpus (`docs/ai-guardian/production-readiness/evidence/dlp-corpus/corpus.json`) contains `26` items only; full dev/held-out split & `deviceRoutes` privacy redesign need formal DPO sign-off. |
| **`PRQ-07`** | **Risk-based DLP acceptance thresholds per data class** (precision, recall, FPR, FNR targets for Aadhaar, payment cards, PAN, bank/IBAN, secrets, source code) — approved jointly by **CISO** and **Product Owner** | **`R1` `P0-05` (`AIG-FND-011`) & `R3`** | **CISO & Product Owner** | **`PENDING`** | **`[FACT]`** Agent may propose risk-based thresholds, labelled `[RECOMMENDATION]`, but never sets acceptance thresholds. |
| **`PRQ-08`** | **Test browser environment** (documented Google Chrome & Microsoft Edge Enterprise versions + test profile policy automation availability) for live MV3 extension E2E and WCAG 2.2 AA verification | **`R1` (`P0-05` smoke) & `R3` (`G8`/`G12`)** | **Endpoint Engineering / QA Lead** | **`PENDING`** | **`[FACT]`** `playwright` is not installed in `node_modules` (Section 12/3.6 checks). Extension tests currently mock DOM via `MockElement`. |

---

## 2. R0 Pre-R1 Action Summary (`[RECOMMENDATION]`)

To move past **`R0` `PENDING_APPROVAL`** cleanly into **`R1`**:
1. Confirm **`PRQ-01`** (which uncommitted `WT_ONLY` components and tracked working-tree diffs are owned and authorised for staged adoption into `scratch/skanda-aig-exec002`). Note that fixing **`AIG-FND-009` (`src/utils/rbacFrontend.ts` regression)** touches shared platform code (`§3.4` requires approval before modifying shared code).
2. Designate **`PRQ-05`** named Security Reviewer to co-sign `CHK-EXEC002-R0.md`.
3. Confirm availability timeline or staging instructions for **`PRQ-02`**, **`PRQ-03`**, **`PRQ-04`**, **`PRQ-06`**, **`PRQ-07`**, and **`PRQ-08`** so R1 does not stall unexpectedly mid-sprint.
