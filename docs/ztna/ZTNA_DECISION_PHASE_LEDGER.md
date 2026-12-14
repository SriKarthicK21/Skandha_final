# ZTNA Decision Intelligence — Phase Ledger (P1 item 7)

This is an append-only record. Later revisions are written as `_REV2` with a supersession entry.

## 0. Invocation (recorded verbatim from the in-session answers; identity not verifiable)

| Field | Value | Source |
|:--|:--|:--|
| Repository location and branch | Skandha folder (`C:\Users\karthikeyan.j\Downloads\Skandha`), branch `ai-guardian/gate-3b`, HEAD `eaa2b34`. The uncommitted ZTNA port from earlier sessions is treated as this programme's own files. | Answer "Skandha, own them (Recommended)" |
| Migration path | ZTNA `ensureSchema` path; disposable databases only during this run | Answer "ZTNA ensureSchema path" |
| Step-up MFA for administrative actions | `requireStepUp` (OIDC `amr` + `auth_time` ≤ 300 s) | Answer "Use requireStepUp" |
| Browser automation | Allowed: Playwright/Chromium, local production build on a disposable DB | Answer "Allowed (Playwright)" |
| Implementation location | Default: in place under the contested-file protocol | Default |
| Commit permission | Default: none; patch export only | Default |
| Permission-registry additions | Default: not allowed → CR-Z7-01 | Default |
| Performance targets | Default: none → NOT_ASSESSABLE | Default |
| Large-history size | Default: 100,000 | Default |
| Retention and erasure | Default: none; open decision recorded | Default |
| Audience scope | Default: administrator and auditor only | Default |
| AI explanations | Default: not introduced | Default |
| Pilot providers | Default: none → signals UNAVAILABLE | Default |

## 1. Premises register

| ID | Premise | Status | Evidence |
|:--|:--|:--|:--|
| Z7-PR-01 | `progress.md` exists and defines item 7 | VERIFIED with a difference | It says "decision-trace view". The brief is broader. The repository record governs the baseline; the brief governs scope. |
| Z7-PR-02 | ADR-007/008/009 exist | VERIFIED | SHA-256: 007 `c7205127…` (Accepted, storage topology); 008 `2d29fd94…` (Accepted, durable ledger); 009 `63cf0f97…` (Accepted, lifecycle). ADR-010 was free. No ADR was altered. |
| Z7-PR-03 | Policy engine | VERIFIED | `ZtnaPolicyEngine.decide()` is pure. It produces an attribute-level trace and free-text reasons. Combining: most-restrictive of baseline and policy outcome; DENY rule overrides across the set; FIRST_APPLICABLE breaks per policy. The only side effect is `recordDecision` in `evaluateAccess`; there is no enforcement, ledger, webhook or session action. Feasible additively. |
| Z7-PR-04 | Lifecycle with immutable snapshots | VERIFIED | ADR-009: `ztna_policy_versions` snapshot on leaving DRAFT, plus content hash. Legacy PUBLISHED versions may have no snapshot. |
| Z7-PR-05 | Audit ledger guarantees | VERIFIED | `platform_audit_ledger`: append-only triggers, hash chain, payload digest, `verifyAuditChainIntegrity`. No signing. Tamper-evident, not immutable. |
| Z7-PR-06 | Decision persistence and the 7 entities | VERIFIED | `ztna_decisions` row (`record_json` includes the trace). Reasons were text only. No explanation, replay, evidence or timeline store existed. |
| Z7-PR-07 | Emitted outcomes | VERIFIED | ALLOW, DENY, STEP_UP_AUTHENTICATION, ALLOW_RESTRICTED, REQUIRE_DEVICE_REMEDIATION. REQUIRE_APPROVAL is typed but never emitted. QUARANTINED and REVOKED are not PDP outcomes. |
| Z7-PR-08 | Pipeline stages | VERIFIED | Present: identity (directory), device posture, policy, directory risk level, audit (decision row). Present only as rule predicates: network. Absent: authentication/MFA context, enforcement point, per-decision continuous monitoring. |
| Z7-PR-09 | Providers | VERIFIED | Identity provider, device source, ZTNA provider and gateway: all ABSENT (adapters NOT_IMPLEMENTED). |
| Z7-PR-10 | Routes, mounting, permissions, step-up, limiter, events, UI | VERIFIED / CONTRADICTED | Routes: `ztnaRouter` mounted twice in `server.ts` (ZTNA-025). Permissions `ztna.*`; `requireStepUp` exists. **No reusable rate limiter** (CONTRADICTED; only a login-private one) → module-local limiter. Events: `OutboxBrokerService` publishes externally only → decision row used as the outbox. UI: Command Center tabs. |
| Z7-PR-11 | Test baselines | VERIFIED | See the test report §1. |
| Z7-PR-12 | Contested files | VERIFIED | Staged by others (set hash `6daf263e169e2e33…`): `.ws2-scan*.mjs`, `package.json`, `server.ts`, `server/lib/persistenceKeyGuard.ts`, `server/lib/tenantGuard.ts`, `server/middleware/aiAccess.ts`, `src/context/GRCContext.tsx`, `tests/ai-guardian/persistence-tenant-isolation.test.ts`. Also modified by others: `server/middleware/authMiddleware.ts`, `ZtnaSecurityEventPipeline.ts`, `ZtnaWebhookVerificationService.ts` (untracked). None was touched. |
| Z7-PR-13 | Naming | VERIFIED | The repository uses "SKANDA"/"skanda" in code and "Skandha" as the folder name. Nothing was renamed. |

## 2. Write set (declared before the first edit) and path guard

- **New:**
  - `server/repositories/ZtnaDecisionRepository.ts`
  - `server/services/ztna/decision/*` (4 files)
  - `server/ztnaDecisionRoutes.ts`
  - `src/components/ztna/ZtnaDecisionIntelligence.tsx`
  - tests (`tests/ztna/decisionCorpus.ts`, `tests/ztna-decision-*.ts`, `tests/ui/ztna-decision-intelligence.ui.cjs`)
  - `docs/ztna/*` item-7 records, `docs/ztna/migrations/…rollback.sql`, `docs/ztna/evidence/item7/*`
- **Integration edits:**

  | File | Reason |
  |:--|:--|
  | `ZtnaPolicyEngine.ts` | Trace hook |
  | `ztnaTypes.ts` | Additive types |
  | `ztnaRoutes.ts` | Single route registration |
  | `ZtnaBackgroundJobs.ts` | Outbox sweep |
  | `ZtnaCommandCenter.tsx` | Tab registration only |
  | `tests/ztna-security-verification.test.ts` | Permission matrix for the new routes |
  | `tests/ui/ztna-command-center.ui.cjs` | New tab, worst-case gradient check |
  | `docs/ztna/progress.md` | Append-only section |

- **Source fingerprint function:** SHA-256 over the sorted per-file SHA-256 of the 12 source files (5 integration plus 7 new code files).
  - Before the first edit: `7112536b…` (new files absent).
  - Phase 7: `2c19ae18…`.
  - **Final: `a345a848e3a0c0da329f3cd6bd0a151514ea0fd58e2acea51d8ddf3b5e6b8edb`** (after the Z7-F-05 repository change; all evidence re-run).

### File hashes

| File | Pre-edit SHA-256 | Post-edit SHA-256 |
|:--|:--|:--|
| `server/services/ztna/ZtnaPolicyEngine.ts` | `6798dfd4e0886b8c…` | `cdc9a72a0d109516…` |
| `src/types/ztnaTypes.ts` | `e1ebd2f77f47272e…` | `40954cdde899bcc4…` |
| `server/ztnaRoutes.ts` | `5f38b13ec2fb79fc…` | `3dcebff301a7005c…` |
| `server/services/ztna/ZtnaBackgroundJobs.ts` | `5f7b1e9c30bb1c5d…` | `1db1761d14343408…` |
| `src/components/ztna/ZtnaCommandCenter.tsx` | `f38898c30f20e4d0…` | `e54cca3e12fe8354…` |
| `tests/ztna-security-verification.test.ts` | `b81e44118cd6ec7a…` | `27ce528dd00b667d…` |
| `tests/ui/ztna-command-center.ui.cjs` | `9bb8ae7c6774fce6…` | `1350ef400ac690e0…` |
| `docs/ztna/progress.md` | `7760d27f70fbe9ad…` | `b583699c11060b21…` |
| `server/repositories/ZtnaDecisionRepository.ts` (new) | — | `037ebff9ce515fd3…` |
| `server/services/ztna/decision/ZtnaDecisionReasonRegistry.ts` (new) | — | `b41109b83416f71e…` |
| `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` (new) | — | `eca1a8a2b44e302a…` |
| `server/services/ztna/decision/ZtnaDecisionReplayService.ts` (new) | — | `1d1eeb335ef1551e…` |
| `server/services/ztna/decision/ZtnaDecisionAnalyticsService.ts` (new) | — | `fb83998d6bd21562…` |
| `server/ztnaDecisionRoutes.ts` (new) | — | `aa4256751c01b2c1…` |
| `src/components/ztna/ZtnaDecisionIntelligence.tsx` (new) | — | `0c735e4aaabbdb29…` |
| `tests/ztna/decisionCorpus.ts` (new) | — | `0e396fd81ee61a85…` |
| `tests/ztna-decision-equivalence.test.ts` (new) | — | `07ca052a7c104df6…` |
| `tests/ztna-decision-schema.test.ts` (new) | — | `ef40423ddee5af56…` |
| `tests/ztna-decision-intelligence.test.ts` (new) | — | `20bbafe0c8ecfc14…` |
| `tests/ztna-decision-latency.bench.ts` (new) | — | `5ff899c863a241a1…` |
| `tests/ztna-decision-volume.bench.ts` (new) | — | `8fe3192e8d1a2c18…` |
| `tests/ztna-decision-volume.writer.ts` (new) | — | `c23243dee580e795…` |
| `tests/ui/ztna-decision-intelligence.ui.cjs` (new) | — | `867aae752c38242c…` |
| `docs/ztna/migrations/ztna_decision_intelligence_rollback.sql` (new) | — | `76b04c97242897a8…` |
| `docs/ztna/adr/ADR-010-access-decision-intelligence.md` (new) | — | `3f94164645b07942…` |
| `docs/ztna/ZTNA_ACCESS_DECISION_ENGINE.md` (new) | — | `a53417317833789e…` |
| `docs/ztna/ZTNA_DECISION_DATA_MODEL.md` (new) | — | `aabd75994ea1e86c…` |
| `docs/ztna/ZTNA_DECISION_API_CONTRACT.md` (new) | — | `8980138c00830162…` |
| `docs/ztna/ZTNA_DECISION_SECURITY_MODEL.md` (new) | — | `775e334444bf85e6…` |


## 3. Phase gates

| Phase | Gate | Result |
|:--|:--|:--|
| 1 Assessment | Premises, baselines, feasibility | PASS: trace and pure seam exist; additive instrumentation feasible |
| 2 Data model | Rehearsal, tenant FK, immutability | PASS (schema suite 9/9) |
| 3 Explanation | Registry exhaustive, consistency | PASS |
| 4 Trace and replay | Equivalence byte-identical; isolation | PASS |
| 5 API | Authorization matrix, tenant 404 | PASS (security 16/16 including the new routes) |
| 6 UI | Browser validation | PASS (31/31) after Z7-F-01/03/04 fixes |
| 7 Security and integration | All suites against the baseline | PASS: no new failure; baseline failures listed |
| 8 Performance | Measured | NOT_ASSESSABLE (no targets); Z7-F-05 fixed (residual open) |
| 9 Documentation | Records and reconciliation | PASS |

## 4. Findings

| ID | Sev. | Ladder | Description | Evidence |
|:--|:-:|:--|:--|:--|
| Z7-F-01 | P3 | FIXED_VERIFIED | Escape did not close the decision drawer: an app-level listener swallowed the bubble phase. Fixed with a window capture-phase listener scoped to focus inside the dialog. | Browser step red → green |
| Z7-F-02 | P3 | REPRODUCED (PRE_EXISTING, out of scope) | Device Trust tab: the `STALE_TELEMETRY` badge has contrast 2.91:1 (global amber tint). Code is unchanged by item 7 (diff shows registration lines only). | CC UI check, 4 widths. CR-Z7-03 |
| Z7-F-03 | P2 | FIXED_VERIFIED | The drawer as a nested `.dark-surface` root received the global light-theme gradient (light middle stop), so text was unreadable. The UI scanner missed it because it used only the first gradient stop. Scanner now takes the worst-case stop; drawer portalled with a `display:contents` scope. | Red 3 failures → green |
| Z7-F-04 | P3 | FIXED_VERIFIED | The app header (stacking context) covered the drawer, so Close was not hit-testable. Fixed with a portal to `<body>`. | Red → green |
| Z7-F-05 | P2 | FIXED_VERIFIED (residual OPEN) | The analytics risk aggregate parsed `record_json` per row: 2.15 s at 90 k decisions / 30 d, blocking the shared event loop. Generated column and covering indexes added: 293 ms p50. **Residual:** aggregates still run synchronously in the API process. Recommend materialised aggregates or a worker (owner decision). | Volume bench before/after |
| Z7-F-06 | P3 | REPRODUCED (TEST_INFRASTRUCTURE) | `tests/ztna/env.ts` never removes its temp DB directories (2–3 GB each because of the GRC seed), which exhausted the run and the disk. Out of write set. | CR-Z7-04 |
| Z7-F-07 | P2 | REPRODUCED by inspection | ZTNA-020 end-to-end: `server.ts` does not capture the raw body; the route falls back to `JSON.stringify(req.body)`. Reported to the owning team. | Security model |
| Z7-F-08 | Observation | — | Hot-path overhead (full configuration): p50 +41%, p95 +18%, CPU +76%. No target supplied. | Test report §4 |
| Z7-F-09 | Observation | — | The existing `GET /decisions` (ztna.viewer) returns full records, including identity e-mail, which is broader than the item-7 audience scope. | Inspection. CR-Z7-05 |

**Change requests:**

- **CR-Z7-01:** permissions `ztna.decision.{read,evidence,replay,analytics}`.
- **CR-Z7-02:** add the three new suites to `test:ztna` in `package.json` (contested).
- **CR-Z7-03:** Device Trust badge contrast.
- **CR-Z7-04:** temp-DB cleanup in `tests/ztna/env.ts`.
- **CR-Z7-05:** narrow `GET /decisions`.
- **CR-Z7-06:** remove the duplicate `/api/ztna` mount in `server.ts` (ZTNA-025; contested).
- **CR-Z7-07 (to the WS-1 owner):** raw-body capture in `server.ts` (ZTNA-020).

## 5. Defect reassessment

| ID | Result |
|:--|:--|
| ZTNA-011 | Traced. Synthetic `amr` claims on the caller token and `mfaVerified`/`amr` in the request body never reach the PDP input. `evaluationInput()` maps the body fields only, and `evaluatedContext.identity.mfaVerified` is hard-coded to `false`. Explanations show `authentication.mfa_session = UNAVAILABLE` (test-verified). Real propagation: BLOCKED_ON_PROVIDER. Remains OPEN (High, external dependency). |
| ZTNA-021 | Inspected. No connector redemption, heartbeat-authentication or mTLS endpoint exists. Connectors stay `PENDING_ENROLLMENT` by design. The root cause is a missing capability, not a defect inside the item-7 write set. Remains OPEN (Medium). Needs the ZTNA provider decision. |
| ZTNA-025 | Route inventory in `evidence/item7/route-inventory.txt`: 58 routes plus 2 router-level middleware (`authenticateTenant`, `requireZtnaFeatureFlag`) on `ztnaRouter`, mounted at `/api/v1/ztna` **and** `/api/ztna` (`server.ts` lines 291–292). `server.ts` is contested, so it was not changed. CR-Z7-06. Remains OPEN (Low). |
| ZTNA-020 | Service PASS (WS-1 15/15). End-to-end wiring FAIL by inspection (Z7-F-07). Reported, not modified. |

## 6. Authoritative database and repository protection

- `data/skanda.sqlite` was never opened or copied. Its hash before is recorded in the final report, and the hash after is taken at write-back.
- No `git add`, commit, stash, checkout, reset, clean or rebase was run.
- The other team's staged set hash is compared before and after write-back.
- The patch is exported in `docs/ztna/evidence/item7/item7.patch`; its SHA-256 is in the final report.
