# Checkpoint B — Architecture Discovery, Capability Catalogue & Claim Verification (`CHK-B`)

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-CHK-B` |
| Stage | Stage B — Architecture Discovery & Claim Verification (§6) |
| Timestamp | 2026-12-02T13:01:00+05:30 |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## 1. Completed in Stage B
- Traced AI Guardian codebase across server (`routes/`, `middleware/`, `services/aiGuardian/`, `services/ai/`), browser extension (`extension/`), database schemas (`proposed-migrations/018..021`), frontend (`landingContent.ts`, `FEATGenAIRiskSentinel.tsx`, `navConfig.ts`, `App.tsx`), and shared platform engines (`trace_wiring.txt`, `EVD-011`).
- Executed safe T2 verification suite (`run_t2_tests.mjs`, `EVD-013`) + root/extension `tsc --noEmit` (`EVD-014`) + T2 Synthetic DLP Corpus evaluation (`run_dlp_corpus_eval.mjs`, `EVD-012`), verifying bit-for-bit `data/skanda.sqlite` invariance (`c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`).
- Logged `5` immediate P0 Escalations (`ESC-P0-01`..`ESC-P0-05`, covering `AIG-FND-001`..`AIG-FND-011`) to `00-governance/ESCALATIONS.md` (`PAUSE_ON_P0 = report-and-continue`).
- Produced Deliverable `#2` (`AIG_EXISTING_ARCHITECTURE_INVENTORY.md`) with 19-category component matrix, Mermaid truth diagram, and 30-item weighted Capability Catalogue (`CAP-001`–`CAP-030`, total weight `71`).

## 2. Evidence & Test Metrics Summary
- T2 Execution Results (`EVD-013` + `EVD-014`):
  - Backend AI Guardian + RBAC tests (`23` files): `15 PASS`, `8 FAIL` (specifically: `4` failed due to sandbox loopback `fetch()` socket block on localhost ephemeral ports [`isolation-ai-paths`, `tenant-stream-isolation`, `persistence-tenant-isolation`, `ws2-tenant-isolation`], `2` failed due to stale expected hash on `data/skanda.sqlite` despite passing all functional assertions [`device-enrollment-integration`, `telemetry-policy-integration`], `1` timed out running all sub-suites including the loopback-blocked ones [`aig-dlp-1-regression-all`], and **`1` genuine code regression failed (`tests/rbac-authorization.test.ts` `46/47` passed: `getEffectivePermissions` failed to preserve restricted server permissions)**).
  - Extension unit tests (`9` files): `9/9 PASS` (using `MockElement` DOM stubs).
  - TypeScript typechecks (`EVD-014`): Root `tsc --noEmit` PASS (`0` errors); Extension `tsc --noEmit` PASS (`0` errors).
  - Synthetic DLP Corpus (`26` items, `EVD-012`): Extension `Precision=85.71%, Recall=63.16%, FPR=28.57%, FNR=36.84%`; Server `OutboundDataProtection` `Precision=100%, Recall=52.63%, FPR=0%, FNR=47.37%`.

## 3. Open Items & Note on Deliverable #3 (`.xlsx`)
- Deliverable `#3` (`AIG_PRODUCT_CLAIM_VERIFICATION_REGISTER.xlsx`) claims `CLM-01`–`CLM-04` (plus platform UI claims) are fully mapped in Stage B/C and generated alongside `#4`, `#16`, and `#21` via our unified OOXML JSZip generator (`tools/build_workbooks.mjs`) in Stage D to guarantee single-source ID, formula, and P0 override consistency.

## 4. Write-Scope Verification (`§2.3`)
- Verified all Stage B files created/updated reside strictly within `docs/ai-guardian/production-readiness/**`. Zero modifications outside write scope.
