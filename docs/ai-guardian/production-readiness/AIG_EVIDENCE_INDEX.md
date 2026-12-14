# SKANDA AI GUARDIAN — Master Evidence Index

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D24` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#24 — AIG_EVIDENCE_INDEX.md` (§3.2, §11) |
| Version | 1.0 |
| Status | FINAL (SELF-REVIEW BASELINE) |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

---

## 1. Evidence Ledger (`EVD-001`–`EVD-019`)

| Evidence ID | Tier | Source / Command / File Path & Line Range (`HEAD` vs `WT`) | SHA-256 Digest (Stored Output / File) | Size / Metric | Timestamp (IST) |
|---|---|---|---|---|---|
| `EVD-001` | `T1` | `git --no-optional-locks rev-parse HEAD` & `status --porcelain` -> `evidence/git_status_stage_a.txt` | `3f9f5d9bae590b0995012dcf8039703a5bacb08f2dd9e31fb8ea816b19b70077` | `438` status lines | 2026-12-02T12:45 |
| `EVD-002` | `T1` | `git --no-optional-locks diff --name-status HEAD` -> `evidence/git_diff_head_stage_a.txt` | `dff57117c102897b2c44f6f3d5a1f914e2fc2f953366a011ec6fa016ec5b57ab` | `156` diff paths (`6,119` B) | 2026-12-02T12:45 |
| `EVD-003` | `T1` | `git ls-tree -r --name-only eaa2b34d` -> `evidence/git_ls_tree_head.txt`, `evidence/aig_head_files_stage_a.txt` | `af4f32ed799945d5999301ffc3b57afa42fab2bc46252b23b8e682afc54bb2e5` / `ad2b02db289531c76cb44859779106c2fc319a319d5a3bc40783e48ba5bd39f5` | `128` HEAD AIG-matched paths | 2026-12-02T12:45 |
| `EVD-004` | `T1` | Workspace AIG & concurrent `docs/` scan -> `evidence/aig_clean_inventory.txt`, `evidence/aig_wt_files_stage_a.txt` | `948a121ca563d6f4c654a8fed5898a869d73f21b89ffb63aa4eaff2b108f155d` / `be42c9b3283e8878829a8f3982508315ed71fd110a4c5a6a65be8c068c9bc187` | `317` prior AIG docs; `9` SSDF docs | 2026-12-02T12:46 |
| `EVD-005` | `T1` | Running daemon inventory check (`task-18010`: `server.ts` on port `3000`, untouched) | Live session task record | Active daemon (`untouched`) | 2026-12-02T12:44 |
| `EVD-006` | `T1` | Exact `src/` & `server/` search (`tools/stage_a_scan.mjs`) -> `evidence/stage_a_search_results.txt`; `src/components/landing/landingContent.ts:385-450` (`WT_ONLY`); `git show eaa2b34d:src/components/landing/LandingPage.tsx` | `3723e368fa627ccc449c9a2e6f58002137d222aa5b7b01bd0fa6e0c850fa178b` | `442` search lines | 2026-12-02T12:48 |
| `EVD-007` | `T1` | `server/middleware/{authMiddleware.ts:1-100, aiAccess.ts:1-67}`, `server/lib/apiAuthPolicy.ts:1-70` | Verified source read | Auth foundation & policy | 2026-12-02T12:53 |
| `EVD-008` | `T1` | `server/rbac/permissions.ts:1-90,135-395` @ `eaa2b34d` / `WT` | Verified source read | `7` canonical `ROLES` | 2026-12-02T12:45 |
| `EVD-009` | `T1` | `server/lib/tenantGuard.ts:1-187`, `server/db/migrations/001..017`, `docs/ai-guardian/proposed-migrations/018..021*.sql`, `server/db/sqliteManager.ts:1-90` | Verified source & DDL read | `001..012` HEAD; `018..021` unapplied | 2026-12-02T12:52 |
| `EVD-010` | `T1` | Shared platform engines at `HEAD eaa2b34d`: `CapaLifecycleEngine`, `EnterpriseSecretsManager`, `EnterpriseAuditService`, `DurableAuditLedger`, `OutboxBrokerService`, `SecureEvidencePipelineService`, `CryptographicWormLedger`, `WorkflowService` | `git ls-tree eaa2b34d` (`EVD-003`) | `30` verified platform files | 2026-12-02T12:49 |
| `EVD-011` | `T1` | Repo-wide AIG/activeDatabase wiring trace (`tools/trace_wiring.mjs`) -> `evidence/trace_wiring.txt`; `server.ts:175-415` (`WT`); `FEATGenAIRiskSentinel.tsx:120-220` | `76cb58cce9f5978797295a2f356b1f8b1fdf6e5a0971b60f957c888dccbdaea2` | `317` lines (`69,666` B) | 2026-12-02T12:52 |
| `EVD-012` | `T2` | Synthetic DLP Corpus Evaluation (`tools/run_dlp_corpus_eval.mjs`) on `evidence/dlp-corpus/corpus.json` (`0c8eb60fba9d5edae0ca911bcba15bf3fedb72b75619469390e2bb32d5b4f693`) -> `dlp_eval_results.json` | `26335d14456ba10f3d7171c57d1b31775065dc1ee743087fb2cb83e2e8a40f80` | `26` synthetic items (`4.162 ms`) | 2026-12-02T12:57 |
| `EVD-013` | `T2` | Isolated T2 Test Suite (`tools/run_t2_tests.mjs`) -> `evidence/t2_test_results.txt` & `evidence/t2_test_summary.json` | `4be25cb937fc407e8df04ffa6e450de403d9279fd6bee6f826bb05b19e0edf41` / `cd7a8998589374aefae664cb4a43ba1dcacf1fc6f45e5265c74be4934be54956` | `34` checks (`25/34` pass on combined run; `DB invariant SHA c4712d8d...`) | 2026-12-02T12:57 |
| `EVD-014` | `T2` | Full TypeScript typecheck `tsc --noEmit -p tsconfig.json` -> `evidence/tsc_root_output.txt` + `extension-tsc` (`EVD-013`) | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` (`0` bytes = `0` errors) | Exit `0` on root & extension | 2026-12-02T13:00 |
| `EVD-015` | `T1` | Extension source inspection (`extension/wxt.config.ts`, `.output/chrome-mv3/manifest.json`, `entrypoints/{background,content,options/main}.ts`, `lib/{detectors,documents,destinations,registry/platforms,privacy/dataClasses,ui/noticeHost,adapters/*}.ts`) (`WT_ONLY`) | Direct file reads | `26` core extension source files | 2026-12-02T12:55 |
| `EVD-016` | `T1` | Telemetry ingestion source inspection (`server/routes/telemetryRoutes.ts`, `middleware/telemetryValidationMiddleware.ts`, `services/aiGuardian/telemetry/*`, `extension/lib/telemetry/*`) (`WT_ONLY`) | Direct file reads | Full telemetry ingestion path | 2026-12-02T12:54 |
| `EVD-017` | `T1` | Zero Trust & KMS source inspection (`KeyProvider.ts`, `tokenService.ts`, `enrollmentService.ts`, `heartbeatService.ts`, `deviceAuthMiddleware.ts`, `deviceKey.ts`, `ZtnaWebhookVerificationService.ts`) | Direct file reads | Key custody & DPoP verification | 2026-12-02T12:55 |
| `EVD-018` | `T1` | Privacy & Device Admin inspection (`deviceRoutes.ts:1-370`, `activationLock.ts`, `payloadPrivacy.ts`, `telemetryContainment.ts`, `tenantScope.ts`, `persistenceKeyGuard.ts`) (`WT_ONLY`) | Direct file reads | Privacy & RBAC boundaries | 2026-12-02T12:55 |
| `EVD-019` | `T1` | Policy engine inspection (`policyRoutes.ts`, `policy/{compiler,policyService,signingService,trustManifestService,schemaPresenceGuard}.ts`, `extension/lib/policy/*`) (`WT_ONLY`) | Direct file reads | Policy lifecycle & JWS sync | 2026-12-02T12:55 |

---

## 2. Assessment Scripts (`tools/`)
- `docs/ai-guardian/production-readiness/tools/stage_a_scan.mjs`
- `docs/ai-guardian/production-readiness/tools/trace_wiring.mjs`
- `docs/ai-guardian/production-readiness/tools/run_t2_tests.mjs`
- `docs/ai-guardian/production-readiness/tools/run_dlp_corpus_eval.mjs`
- `docs/ai-guardian/production-readiness/tools/canonical_model.mjs`
- `docs/ai-guardian/production-readiness/tools/build_workbooks.mjs`
- `docs/ai-guardian/production-readiness/tools/validate_workbooks.mjs`
- `docs/ai-guardian/production-readiness/tools/self_check.mjs`
