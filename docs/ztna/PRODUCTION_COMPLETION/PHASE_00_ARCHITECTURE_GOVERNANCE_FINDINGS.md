# PHASE 0: Architecture and Governance Findings (central platform cross-reference)

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.
- **Read-only:** no code was changed.

**Rules applied:**

- The **owner is never assumed to be ZTNA.**
- **Severity is the one recorded at the source.** Where the source gives none, it is "not rated at source". No item is re-rated here.
- **Secret values, prefixes and hashes are never shown.** A literal is described only by length and character classes.

**Evidence tags:**

| Tag | Meaning |
|:--|:--|
| VBI | VERIFIED_BY_INSPECTION (read in the current working tree, 2026-11-27) |
| VBE | VERIFIED_BY_EXECUTION |
| INF | Inferred |

## 1. Central platform security findings

**Fallback scan:** `evidence/phase0/finalization/fallbacks.tsv`. Pattern: `process.env.<NAME with SECRET|KEY|TOKEN|SALT|PEPPER|PASSWORD|PWD> (|| or ??) '<literal>'`. The introducing commit comes from `git blame` (hash only).

### 1a. Hard-coded secrets and signing-key fallbacks

| ID | Finding | Evidence | Key type; literal | Introduced | Owning platform / module | Sev. (source) | Source | Status |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| PF-01 | NDA token HMAC key falls back to a **committed literal** after `TRUST_CENTER_NDA_SECRET` and `JWT_SECRET` (the JWT key is reused as a further fallback) | `server/trustCenterRoutes.ts:26` (definition), `:169` (signing), `:175` (verification is a registry lookup; the seal is not verified per L9C) | HMAC-SHA256 key; 37 chars, lower+digit+symbol | `4be8d30` (2026-11-12) | **Customer Trust Centre M35 (OWNER_NOT_ESTABLISHED)**; signing keys need the **platform security owner** | **P0** (L9C criterion); **High** (F-12) | L9C blocker register; skanda-2.0 F-12 | OPEN (VBI). Patch L9C-B proposed, not applied. |
| PF-02 | Clean-room secret fallback | `server/services/AuditorCleanRoomService.ts:60` | Secret; 37 chars, lower+digit+symbol | `4be8d30` | Auditor clean room (platform; OWNER_NOT_ESTABLISHED) | High (F-12); not rated in ZDR-21 | F-12; L9C ZDR-21 | OPEN (VBI); not assessed |
| PF-03 | Evidence-URL signing secret fallback | `server/services/SecureEvidenceService.ts:44` | Signing secret; 31 chars, lower+digit+symbol | `4be8d30` | Evidence service (platform; OWNER_NOT_ESTABLISHED) | High (F-12) | F-12; ZDR-21 | OPEN (VBI) |
| PF-04 | "KMS" local master key derived from a development key | `server/services/EnterpriseSecretsManager.ts:50–59` (`getLocalMasterKey`, `createHash(devKey)`); `:266` legacy key path; `KMS_KEY_ARN` fallbacks at `:117`, `:152` (68 chars; a **key identifier, not key material**, REVIEWER_JUDGEMENT) | Master-key derivation | `4be8d30` | Secrets manager (platform; OWNER_NOT_ESTABLISHED) | High (F-12) | F-12 (`EnterpriseSecretsManager.ts:58`) | Present (VBI). The function refuses production with Local KMS (string at `:51`); not re-assessed. |
| PF-05 | PostgreSQL password fallback | `server/repositories/PolicyRepository.ts:274` | DB credential; 20 chars | `4be8d30` | Policy repository (platform; OWNER_NOT_ESTABLISHED) | Not rated at source | L9C ZDR-21 | OPEN (VBI) |
| PF-06 | PostgreSQL password fallback in a staging script | `scripts/setupStagingDb.ts:9` | DB credential; 4 chars | `4be8d30` | Scripts (OWNER_NOT_ESTABLISHED) | Not rated (**new observation**) | This scan | OPEN (VBI) |
| PF-07 | JWT secret literal in a test | `tests/tenant-isolation/tenant-records.test.ts:47` | Test fixture; 43 chars | Untracked file | Tenant isolation tests (OWNER_NOT_ESTABLISHED) | Not rated | L9C ZDR-21 | Test-only (VBI) |
| PF-08 | Webhook secret falls back to an **empty string** | `server.ts:1663` (`SKANDA_WEBHOOK_SECRET`) | Length 0; not a committed secret | `2de8295` (2026-11-13) | Platform `server.ts` (OWNER_NOT_ESTABLISHED) | Not rated (**new observation**). F-12 cites `server.ts:417`, which has since moved or changed. | F-12; this scan | **NOT_TESTED.** Whether an empty secret fails closed is unverified. |
| PF-09 | Policy-acknowledgement HMAC fallback (F-12 `:43`) | `server/services/PolicyAcknowledgementSecurityService.ts:85` now reads only env (`SKANDA_POLICY_ACK_HMAC_SECRET` / `POLICY_ACK_HMAC_SECRET`); **no literal fallback in the working tree** | — | Unstaged change (policy programme) | Policy governance | High (F-12) | F-12 | Changed in the working tree (VBI); HEAD state not assessed |
| PF-10 | JWT development-key trust under `npm start` | `server/middleware/authMiddleware.ts` (L9C-A target); `npm start` runs `node dist/server.cjs` without `NODE_ENV` | JWT HS key (development file, not committed per L9C) | — | Platform authentication (OWNER_NOT_ESTABLISHED) | P1 (ASA-02) | L9C | OPEN. Patch L9C-A proposed. |
| — | Non-findings | `PolicyDocxGenerator.ts:100/105/110` (AI provider keys `\|\| ''`, empty); `aiGuardian/crypto/KeyProvider.ts:188` (vault URL fallback, not a secret) | — | — | — | — | This scan | No action proposed |

### 1b. Startup schema mutation (detail: conflict register §A)

| ID | Finding | Evidence | Owning platform / module | Sev. (source) | Source | Status |
|:--|:--|:--|:--|:--|:--|:--|
| PF-11 | Importing `sqliteManager` opens the database and runs platform DDL at **module load**. No `NODE_ENV` gate. It now includes the HIPAA tables. | `server/db/sqliteManager.ts:1523` (`export const sqliteManager = SqliteManager.getInstance()`), `:171` (`runMigrations()`), `:961–1035` (HIPAA `CREATE TABLE/INDEX IF NOT EXISTS`) | Platform database module (OWNER_NOT_ESTABLISHED); HIPAA DDL added by HIPAA/PCI | Z7P-F-05 is P1 (migration path, ZTNA scope); HIPAA DDL not rated (**new**) | Z7P; this review | VBI; dynamic results in the conflict register §A |
| PF-12 | HIPAA/PCI create their tables on first use unless `NODE_ENV === 'production'`. `npm start` sets no `NODE_ENV`, so the "production" refusal does not apply on that path (same mechanism as ASA-02). | `server/services/hipaa/HipaaComplianceService.ts:275, 303–311`; `server/services/pci/PciDssComplianceService.ts:531, 557–565` | HIPAA / PCI-DSS (owner name NOT_ESTABLISHED) | Not rated (**new**) | This review | VBI; INF for `npm start` |
| PF-13 | Durable audit ledger creates its table and triggers on first use (no guard). The onboarding repository duplicates the same ledger DDL in its constructor. | `server/services/audit/DurableAuditLedger.ts:20–36, 55–60`; `server/services/onboarding/repositories/SqliteOnboardingRepository.ts:49–65` | Audit (OWNER_NOT_ESTABLISHED); onboarding | Not rated (**new**) | This review | VBI |
| PF-14 | ZTNA schema creation is guarded, but the opt-in does not refuse the repository data directory | `server/services/ztna/ZtnaSchemaGuard.ts:80` (`guardedEnsureSchema`); `ZtnaRepository.ts:152`; `ZtnaDecisionRepository.ts:194` | ZTNA | P1 (L9C-F-01) | L9C | OPEN. Patch L9C-D proposed. |

### 1c. Driver, audit service, tenant isolation, runtime, external dependencies

| ID | Finding | Evidence | Owning platform / module | Sev. (source) | Source | Status |
|:--|:--|:--|:--|:--|:--|:--|
| PF-15 | Silent driver fallback: `better-sqlite3`, then `node:sqlite`, then a non-persistent fallback | `server/db/sqliteManager.ts:19–48, 61–75` | Platform database module (OWNER_NOT_ESTABLISHED) | P1 (L9-B-01) | L9 / L9C | OPEN. Active driver in Phase 0 runs: `better-sqlite3` (VBE; test report §1). |
| PF-16 | Shared audit service is a dependency hub. ZTNA added the `inTransaction` hook without an owner record. | `server/services/EnterpriseAuditService.ts`; **61 non-test importers + 6 tests** (`evidence/phase0/finalization/audit_importers.txt`). `inTransaction` is used only by `ZtnaDecisionExplanationService.ts` and `ZtnaDecisionReplayService.ts`. | Audit service (OWNER_NOT_ESTABLISHED) | P1 (L9-F-01) | L9 | OPEN. Unchanged since the recorded baseline (hash equal). |
| PF-17 | Tenant isolation (self-review) | L9C: tenant isolation PASS; API2 and API8 FAIL on the current tree. Phase 0 runs of the tenant-isolation and AI Guardian tenant suites: test report §1. | Platform (OWNER_NOT_ESTABLISHED) | API2/API8 not severity-rated in L9C | L9C integrated assessment | As recorded in L9C; not re-assessed |
| PF-18 | Runtime compatibility | `package.json` engines `>=22 <24`; executor host default Node 26.13.0 (outside the range); Node 22.23.5 used for all runs (VBE). ADR-007 `docs/ztna/adr/ADR-007-pilot-storage-topology.md:19` states the `node:sqlite` fallback refuses production ZTNA writes. | Platform | Runtime approval REQUIRES_HUMAN_DECISION (L9C condition 7) | L9C | Node 22 validated; approval pending |
| PF-19 | External integration dependencies | ZTNA-020 webhook raw-body verification not wired (`server.ts:138` JSON parser has no `verify` hook; `server/ztnaRoutes.ts:295` falls back to `JSON.stringify(req.body)`). GA gates G1 (PostgreSQL) and G2 (WORM anchoring) **OPEN** (`docs/ztna/production-readiness.md:49–50`). No KMS. No providers. | Webhook path CONTESTED; platform | P1 (ZTNA-020) | Production-assurance records | OPEN (VBI) |

## 2. ADR implications

| ADR | Status (VBI) | Decision | Implication |
|:--|:--|:--|:--|
| ZTNA ADR-007, pilot storage topology (`docs/ztna/adr/ADR-007-pilot-storage-topology.md`, `c7205127…`) | **Accepted** (CTO decision, 2026-11-12), line 3 | Single-host pilot on SQLite; `better-sqlite3` preferred; PostgreSQL remains a GA gate | **Pilot readiness:** permitted topology is one host. **Enterprise GA:** blocked by G1 (PostgreSQL) and G2 (external anchoring), both OPEN. No multi-host claim is possible. |
| ZTNA ADR-010, access decision intelligence (`docs/ztna/adr/ADR-010-access-decision-intelligence.md`, `3f941646…`) | **PROPOSED** (2026-11-25), line 5. Not accepted. | Line 57: persistence "uses the ZTNA `ensureSchema` path"; line 78: indexes built at first use | **Explicit conflict:** ADR-010 relies on runtime schema creation on first use. The L9B schema guard (in the real tree) defaults to VERIFY_ONLY and refuses that path without opt-in (503 `PERSISTENCE_UNAVAILABLE`). An owner must choose one: ADR-010 amended to a governed migration, or the guard's opt-in formally accepted for a defined scope. Until then the decision-intelligence schema has no approved creation path in production. |
| AI Guardian ADR-007, notification delivery (`docs/ai-guardian/adr/ADR-007-notification-delivery.md`) | Not assessed | — | **Governance observation:** two different ADR-007s exist (ZTNA and AI Guardian). References must be qualified by programme. |

## 3. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- a platform security owner for PF-01…PF-10;
- a platform database owner for PF-11 and PF-15;
- HIPAA/PCI owner for PF-12;
- audit owner for PF-13 and PF-16;
- ADR-010 disposition.

**External dependencies:** key management service; PostgreSQL; WORM anchoring; independent review.

**Assumptions:** literal lengths and character classes describe the source text only. Whether each fallback is reachable on a production path is not assessed here, except PF-01 (L9C).

**Residual risk:**

- PF-11 and PF-12 mean any server start against an existing database can add platform and HIPAA objects without a governed migration. Effect on the real database: **INFERRED.**
- PF-08 is NOT_TESTED.
