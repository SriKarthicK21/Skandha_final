# L9C Release Blocker Register (open P0 and P1)

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-26.

**Runtime for evidence:** Node 22.23.5 + better-sqlite3 11.10.0, unless stated.

**Identifiers:** existing ones are unchanged; new ones are L9C-F-nn.

| ID | Sev. | Description | Owner | Status | Evidence | Closure criteria | Dependency |
|:--|:-:|:--|:--|:--|:--|:--|:--|
| L9-C-01 / L9C-B | **P0** | NDA seal key falls back to a **committed literal** (`trustCenterRoutes.ts:26`, in history since `4be8d30`) on the `npm start` path. JWT key reused when only `JWT_SECRET` is set. Seal never verified; delimiter collision; no `kid`. Forged-but-unregistered tokens are *not* accepted (registry lookup). | Trust center: OWNER_NOT_ESTABLISHED | REMEDIATION_PROPOSED / BLOCKED_ON_OWNER | `l9c-nda-integrity` base 4/10 → patch 10/10 (B1–B3, B5–B7 fail on base) | Owner merges L9C-B (or an equivalent); the NDA suite passes on the supported runtime; exposure decision on tokens issued without a configured key | ZDR-19; data-owner query; legal reviewer |
| ASA-02 | P1 | `npm start` runs the production bundle with a generated development JWT key; no explicit environment rule; `exp` optional; header key material ignored | Platform authentication: OWNER_NOT_ESTABLISHED | REMEDIATION_PROPOSED / BLOCKED_ON_OWNER | `l9c-jwt-production` base 12/21 → patch 21/21 (9 failures fixed) | Owner merges L9C-A (or an equivalent); J1–J12 pass; exposure confirmation | ZDR-13, ZDR-17 |
| L9-B-01 / L9C-C | P1 | Silent SQLite driver fallback (an explicit `better-sqlite3` silently becomes `node:sqlite`); the experimental driver is chosen automatically | Shared database module: OWNER_NOT_ESTABLISHED | REMEDIATION_PROPOSED / BLOCKED_ON_OWNER and BLOCKED_ON_HUMAN_DECISION | `l9c-driver-selection` base 3/6 → patch 6/6 (C3–C5 fail on base) | Owner merges L9C-C after deciding on the Node 26 environments; C1–C5 pass | ZDR-14, ZDR-18 |
| L9C-F-01 | P1 | The database guard permits schema creation on the repository data directory when explicitly opted in (`SKANDA_ZTNA_SCHEMA_AUTOCREATE=1` plus a covering allowlist). The L9B premise "refused" is CONTRADICTED. Production and default configurations refuse. | ZTNA | REMEDIATION_PROPOSED (implementation not authorized) | `l9c-guard-premise` PR-03 FAIL → patch PASS | Approve and apply L9C-D; PR-03 passes in the real tree | ZDR-20 |
| L9-F-01 | P1 | Shared audit-service change without an HA record from its owner | Audit service: OWNER_NOT_ESTABLISHED | BLOCKED_ON_OWNER | Compatibility: 213/213; 22/22 other programmes; `tsc` identical | HA authorization, or revert instruction executed | ZDR-12 |
| ZTNA-020 | P1 | Webhook verification over re-serialised JSON (correct signatures rejected); body parsed before verification; non-JSON accepted into verification | Webhook team (WS-1) | BLOCKED_ON_OWNER (PATCH_APPLIED_IN_INTEGRATION_WORKTREE) | Node 22: current 16/20 → v2 20/20 + W21 | Owner integrates v2 (or an equivalent); 20 + 1 cases pass in the real tree | ZDR-04; replay store needs CF-DEC-07 |
| Z7P-F-05 | P1 | No governed ZTNA migration path; schema provisioning relies on the guard's opt-in | Migration Owner (CF-DEC-07) | BLOCKED_ON_HUMAN_DECISION | — | Allocated numbers, runner path, rehearsal with rollback | ZDR-02 |
| Z7P-F-02 | P1 | The authoritative database differs from every recorded baseline (attribution unknown); possible pre-guard ZTNA objects | Repository owner | BLOCKED_ON_HUMAN_DECISION (data-owner inspection) | Hash `bb650343…`, no drift in L9C | Owner inspects `sqlite_master` and accepts or remediates | ZDR-11 |

## Flagged outside the ZTNA scope (not counted; owners must assess)

| Item | Possible severity | Owner |
|:--|:--|:--|
| Six further committed `process.env.*SECRET/KEY* ‖ '<literal>'` fallbacks: `PolicyRepository.ts:274`, `aiGuardian/crypto/KeyProvider.ts:188`, `AuditorCleanRoomService.ts:60`, `EnterpriseSecretsManager.ts:117` and `:152`, `SecureEvidenceService.ts:44` | P0 if reachable on a production path (L9C criterion) | OWNER_NOT_ESTABLISHED (ZDR-21) |

## P2 / P3 recorded

| Item | Sev. | Status |
|:--|:-:|:--|
| L9C-F-02: L9B test child `tests/ztna/schemaGuardChild.ts` adds 9 `tsc` errors (not an ES module) | P3 | Patch L9C-E; it checks clean against the real tree |
| ASA-01 (`exp` optional) | P3 | Covered by L9C-A |
| ASA-03 (no optimistic concurrency on policy edits) | P3 | Open |
| Webhook timestamp window not configurable | P3 | Open |
| L9-A-01, L9-A-02, L9-C-02, Z7P-F-17 | P3 | Open |
| Empty `node_modules/.vite-temp` left in the real repository by the L9 build | Observation | Recorded deviation |
