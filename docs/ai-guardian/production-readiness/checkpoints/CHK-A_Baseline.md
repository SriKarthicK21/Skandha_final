# Checkpoint A — Baseline and Scoping (`CHK-A`)

| Field | Value |
|---|---|
| Document ID | SKD-AIG-PR-CHK-A |
| Stage | Stage A — Baseline and Scoping (§5) |
| Timestamp | 2026-12-02T12:49:00+05:30 |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |
| `PAUSE_AFTER_STAGE_A` | `no` — proceeding directly to Stage B |

## 1. Completed in Stage A
- Recorded baseline SHA (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`), branch (`ai-guardian/gate-3b`), 438 dirty/untracked git status lines, 156 tracked `git diff` paths, 9 concurrent `docs/ssdf/` files, and 317 preserved prior `docs/ai-guardian/` files into `00-governance/BASELINE_RECORD.md`.
- Saved full non-scratch repository discovery evidence into `evidence/git_status_stage_a.txt`, `evidence/git_diff_head_stage_a.txt`, `evidence/git_ls_tree_head.txt`, `evidence/aig_clean_inventory.txt`, and `evidence/stage_a_search_results.txt`.
- Verified shared Skanda platform baseline paths (`authMiddleware.ts`, `aiAccess.ts`, `permissions.ts`, `tenantGuard.ts`, `DbConnector.ts`, `migrations/001..012`, `EnterpriseSecretsManager.ts`, `EnterpriseAuditService.ts`, `DurableAuditLedger.ts`, `CryptographicWormLedger.ts`, `OutboxBrokerService.ts`, `CapaLifecycleEngine.ts`, `WorkflowService.ts`).
- Established `00-governance/ASM_DEC_OQ_REGISTERS.md` and `00-governance/ESCALATIONS.md`.

## 2. Evidence Count & Key Baseline Discovery
- Evidence artefacts created so far: `6` (`EVD-001`..`EVD-006`).
- **Critical Scoping Discovery:** At baseline commit `HEAD eaa2b34d`, **zero** browser extension files (`extension/**`), **zero** `server/services/aiGuardian/**` services, **zero** `server/routes/{device,telemetry,policy}Routes.ts` mounts, and **zero** applied SQL migrations for AI Guardian tables exist. An uncommitted implementation (`WT_ONLY`) resides in the working tree and must be assessed transparently alongside the committed `HEAD` baseline (`DEC-01`).

## 3. Open Items & Escalations
- Open Assumptions: `ASM-01`–`ASM-04`.
- Open Questions: `OQ-01`–`OQ-05`.
- P0 Escalations logged in Stage A: `0` (runtime code trace begins immediately in Stage B).

## 4. Write-Scope Verification (`§2.3`)
- All newly written files reside strictly under `docs/ai-guardian/production-readiness/{00-governance,checkpoints,evidence,tools}/`.
- Zero edits to `src/`, `server/`, `extension/`, `package.json`, `package-lock.json`, `docs/ssdf/`, or pre-existing `docs/ai-guardian/` files.
