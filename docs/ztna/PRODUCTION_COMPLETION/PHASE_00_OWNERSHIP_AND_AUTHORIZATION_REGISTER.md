# PHASE 0: Ownership and Authorization Register

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Directive:** Phase 0 Finalization (v2).
- **Date:** 2026-11-27.
- **Invocation:** blank. Every field is BLOCKED: no owners named, no approvals supplied, no implementation authorized.

**Authorization vocabulary (from the directive):**

| Value | Meaning |
|:--|:--|
| AUTHORIZED | A recorded, attributable authorization covers the change |
| OWNER_APPROVAL_REQUIRED | The owner, or OWNER_NOT_ESTABLISHED, must approve before any change |
| BLOCKED | Cannot proceed in this phase regardless of owner |
| EXTERNAL_DEPENDENCY | Needs something outside the repository (KMS, provider, staging, reviewer) |

**Two global facts:**

- **Nothing in this register is AUTHORIZED for implementation.** Phase 0 authorizes no change, and the Invocation names no owner.
- **Approval records quoted below are in-session replies** whose identity is not verifiable. They are not human-approval (HA) records, and they are quoted only to show what exists.

**Ownership confidence:**

| Level | How it was established |
|:--|:--|
| HIGH | Explicit path marker or the staged-set record |
| MEDIUM | Another programme's inventory, or a shared-module designation |
| LOW | No marker |

Ownership is never assumed to be ZTNA. Source map: `evidence/phase0/OWNERSHIP_MAP.tsv` (SHA-256 `aae70bc4…`); method in `evidence/phase0/owner_map.cjs`.

## 1. File groups

| # | Group (entries) | Owner (confidence) | How ownership was evidenced | Approval record | Authorization |
|:-:|:--|:--|:--|:--|:--|
| G1 | Staged set (9): `.ws2-scan*.mjs`, `package.json`, `server.ts`, `server/lib/persistenceKeyGuard.ts`, `server/lib/tenantGuard.ts`, `server/middleware/aiAccess.ts`, `src/context/GRCContext.tsx`, `tests/ai-guardian/persistence-tenant-isolation.test.ts` | AI Guardian WS-2 / Gate 3b (HIGH) | Item 7 premise Z7-PR-12; branch `ai-guardian/gate-3b`; HEAD commits titled `Gate 3b-*` | ABSENT (no AI Guardian HA record located) | OWNER_APPROVAL_REQUIRED. ZTNA must not touch it. |
| G2 | ZTNA unstaged (17), e.g. `server/ztnaRoutes.ts`, `server/repositories/ZtnaRepository.ts`, `server/services/ztna/*`, `tests/ztna-*`, `tests/ztna/env.ts` | ZTNA (HIGH) | Path marker `ztna` | In-session only: "Apply it" (L8 delta, `docs/ztna/DELTA_APPLICATION_RECORD.md` §1); "Apply the guard" (L9B, `docs/ztna/L9_GUARD_APPLICATION_RECORD.md` §1). **No HA record.** | BLOCKED (Phase 0: no implementation) |
| G3 | ZTNA untracked (267): `server/ztnaDecisionRoutes.ts`, `server/services/ztna/decision/*`, `ZtnaSchemaGuard.ts`, `ZtnaWebhookVerificationService.ts`, docs, evidence | ZTNA (HIGH by path). **Exception:** `ZtnaWebhookVerificationService.ts`, see G11. | Path marker | As G2 | BLOCKED |
| G4 | HIPAA / PCI-DSS: `server/hipaaRoutes.ts`, `server/pciDssRoutes.ts`, `server/services/hipaa/*`, `server/services/pci/*`, `src/components/hipaa/*`, migration `017_*` and rollback, tests | HIPAA / PCI-DSS programme (HIGH by path). **Owner name NOT_ESTABLISHED.** The HIPAA ownership map is **NOT_FOUND** (no `docs/*hipaa*` / `*pci*` ownership record exists). | Path markers `hipaa`, `pci` | ABSENT | OWNER_APPROVAL_REQUIRED. Active concurrent work; never edit. |
| G5 | LIRA (3 unstaged, 27 untracked) | LIRA (HIGH) | Path marker `docs/lira` | ABSENT | OWNER_APPROVAL_REQUIRED |
| G6 | Live monitoring (5), policy generation (2), landing transformation (1) | Per AI Guardian `WORKING_TREE_INVENTORY.csv` (`936a773d…`) (MEDIUM) | Another programme's inventory | ABSENT | OWNER_APPROVAL_REQUIRED |
| G7 | **Shared platform core:** `server.ts`, `package.json` (also staged in G1), `server/db/sqliteManager.ts`, `server/middleware/authMiddleware.ts`, `server/middleware/rbacMiddleware.ts`, `server/rbac/permissions.ts` | **Platform: OWNER_NOT_ESTABLISHED** (MEDIUM, CONTESTED). `server.ts` is staged by AI Guardian and also edited by HIPAA/PCI; `sqliteManager.ts` is edited by HIPAA/PCI. | Shared-module designation; edits by several programmes | ABSENT | OWNER_APPROVAL_REQUIRED |
| G8 | Shared audit service: `server/services/EnterpriseAuditService.ts` (L8 `inTransaction` hook added by ZTNA) | **Audit service: OWNER_NOT_ESTABLISHED** (MEDIUM, CONTESTED) | Shared module; 61 non-test importers (§D of the conflict register) | In-session "Apply it" covered the L8 delta, which included this file. **No audit-service owner record** (finding L9-F-01). | OWNER_APPROVAL_REQUIRED |
| G9 | **Unattributed unstaged (60)**, including `src/index.css` (**changed today at 12:11:52 IST, after the recorded baseline**), `src/App.tsx`, `src/components/*`, `src/i18n/*`, `server/*Routes.ts` (non-ZTNA), `package-lock.json`, 11 deletions (`README.md`, `LICENSE.txt` …) | **OWNER_NOT_ESTABLISHED** (LOW). For 54 of them the AI Guardian inventory itself says `UNATTRIBUTED`. | No marker | ABSENT | OWNER_APPROVAL_REQUIRED |
| G10 | Unattributed untracked (355) | OWNER_NOT_ESTABLISHED (LOW) | No marker | ABSENT | OWNER_APPROVAL_REQUIRED |
| G11 | **Webhook path:** `server/services/ztna/ZtnaWebhookVerificationService.ts` (untracked), `server/services/ztna/ZtnaSecurityEventPipeline.ts` (unstaged), webhook route in `server/ztnaRoutes.ts`, JSON body parser in `server.ts:138` | **CONTESTED / OWNER_NOT_ESTABLISHED.** By path, ZTNA. The AI Guardian inventory lists the verification service as `UNATTRIBUTED`. Its regression suite lives under AI Guardian WS-1 (`tests/ai-guardian/ws1-webhook-security.test.ts`). Earlier ZTNA records name WS-1 as the webhook owner. | Conflicting evidence | ABSENT | OWNER_APPROVAL_REQUIRED |
| G12 | **Customer Trust Centre (module M35):** `server/trustCenterRoutes.ts`, `CustomerTrustCenterWorkspace` | **OWNER_NOT_ESTABLISHED.** Module inventory `docs/skanda-2.0/02-module-feature-inventory.md:63` (`f2f5b9b2…`) has no owner column. Scoped to the **platform / Customer Trust Centre product module**, not ZTNA. | Module inventory | ABSENT | OWNER_APPROVAL_REQUIRED |
| G13 | Other committed secret fallbacks (§5 of the architecture findings): `AuditorCleanRoomService.ts`, `SecureEvidenceService.ts`, `EnterpriseSecretsManager.ts`, `PolicyRepository.ts`, `scripts/setupStagingDb.ts` | OWNER_NOT_ESTABLISHED (platform services) | Path; no marker | ABSENT | OWNER_APPROVAL_REQUIRED |
| G14 | This programme's documents: `docs/ztna/PRODUCTION_COMPLETION/**` | ZTNA (HIGH) | Created by this executor | Directive §0 (new files only) | AUTHORIZED for **documentation only** |

## 2. Findings (source records only; severity as recorded at source, never re-rated)

**Sources:** `docs/ztna/L9C_RELEASE_BLOCKER_REGISTER.md` (`74861132…`) and `L9C_ENTERPRISE_SECURITY_REMEDIATION_REPORT.md` (`fd5df4c0…`).

| ID | Sev. (source) | Finding | Component owner | Approval record | Authorization |
|:--|:-:|:--|:--|:--|:--|
| L9-C-01 / L9C-B | **P0** | NDA HMAC key falls back to a committed literal (`server/trustCenterRoutes.ts:26`; introduced in `4be8d30`, 2026-11-12) | Customer Trust Centre (M35): OWNER_NOT_ESTABLISHED. Platform security owner also required (signing keys). | ABSENT | OWNER_APPROVAL_REQUIRED + EXTERNAL_DEPENDENCY (key management) |
| ASA-02 / L9C-A | P1 | JWT trust of the development key under `npm start` (no `NODE_ENV`) | Platform authentication: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED |
| L9-B-01 / L9C-C | P1 | Silent driver fallback (`better-sqlite3` → `node:sqlite`) | Platform database module: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED (runtime decision ZDR-14/18) |
| L9C-F-01 / L9C-D | P1 | Guard opt-in does not refuse the repository data directory | ZTNA | ABSENT | BLOCKED (Phase 0); then OWNER_APPROVAL_REQUIRED (ZTNA owner, unnamed) |
| L9-F-01 | P1 | Audit-service change without an owner record | Audit service: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED |
| ZTNA-020 | P1 | Webhook signature verified over re-serialised JSON, not raw bytes | Webhook path (G11): CONTESTED | ABSENT | OWNER_APPROVAL_REQUIRED |
| Z7P-F-05 | P1 | No governed migration path for ZTNA schema | ZTNA + platform (CF-DEC-07 migration numbering) | ABSENT | OWNER_APPROVAL_REQUIRED |
| Z7P-F-02 | P1 | Authoritative database baseline unattributed | Data owner: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED |
| L9C-F-02 / L9C-E | P3 | L9B test child adds `tsc` errors (8 measured in Phase 0) | ZTNA | ABSENT | BLOCKED (Phase 0) |
| ZDR-21 | not rated at source | Committed fallbacks in non-ZTNA modules | Owning modules: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED |
| F-12 (skanda-2.0) | **High** (source scale) | Hard-coded fallback secrets, including the trust-centre NDA (`docs/skanda-2.0/01-existing-architecture-assessment.md:154`, `8d4948d9…`) | Platform: OWNER_NOT_ESTABLISHED | ABSENT | OWNER_APPROVAL_REQUIRED |

## 3. Patches (evidence only; none applied to the real tree)

| Patch | Target | Target owner | L-level reached | Approval record | Authorization |
|:--|:--|:--|:--|:--|:--|
| L9C-A (`cda0d8df…`) | `server/middleware/authMiddleware.ts` | Platform authentication: OWNER_NOT_ESTABLISHED | See test report §4 | ABSENT | OWNER_APPROVAL_REQUIRED |
| L9C-B (`16b51bbc…`) | `server/trustCenterRoutes.ts` | Trust Centre M35: OWNER_NOT_ESTABLISHED | See test report §4 | ABSENT | OWNER_APPROVAL_REQUIRED + EXTERNAL_DEPENDENCY |
| L9C-C (`9f9c3ef9…`) | `server/db/sqliteManager.ts` | Platform database module: OWNER_NOT_ESTABLISHED (HIPAA/PCI editing) | See test report §4 | ABSENT | OWNER_APPROVAL_REQUIRED |
| L9C-D (`91ab8222…`) | `server/services/ztna/ZtnaSchemaGuard.ts` | ZTNA | See test report §4 | ABSENT | BLOCKED (Phase 0) |
| L9C-E (`9b963ab0…`) | `tests/ztna/schemaGuardChild.ts` | ZTNA | See test report §4 | ABSENT | BLOCKED (Phase 0) |
| ZTNA-020 v2 (`50b16235…`) | `server.ts`, `server/ztnaRoutes.ts` | `server.ts`: platform (staged by AI Guardian, edited by HIPAA); route: ZTNA; webhook: CONTESTED | See test report §4 | ABSENT | OWNER_APPROVAL_REQUIRED |

## 4. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- named owners for G4, G7, G8, G9, G10, G11, G12 and G13;
- a ZTNA owner name;
- a risk owner for every P0/P1;
- a release authority.

**External dependencies:**

- key management service (P0 fix);
- PostgreSQL (GA gate G1);
- WORM anchoring (G2);
- staging environment;
- independent reviewer.

**Assumptions:** MEDIUM/LOW attributions are inferences.

**Residual risk:** any change to a CONTESTED file without its owner can collide with active concurrent work. This is observed today: HIPAA/PCI work, and an unattributed `src/index.css` edit at 12:11:52.
