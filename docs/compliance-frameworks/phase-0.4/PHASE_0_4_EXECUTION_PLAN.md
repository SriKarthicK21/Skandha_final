# SKANDA ENTERPRISE GRC — PHASE 0.4 EXECUTION PLAN

**Document ID:** `SKD-CF-P04-002`  
**Programme:** Enterprise Regulatory Compliance Framework Engine  
**Mode:** Controlled Engineering (`MODE I` inside `scratch/cf-phase-0-2-integration/` for pre-authorized integration work + `MODE D` Unified Engine Design & Decision Dossiers)  
**Authoritative Invocation Intake:** Section 15 supplied empty (`[ ]`), therefore **all fail-closed defaults govern execution**.

---

## 1. Governing Constraints & Invocation Defaults

1. **Human Decisions (`15` + `1` repo blocker):** `AIG-DEC-007` and `CF-DEC-01`..`CF-DEC-14` default strictly to `PENDING_HUMAN_DECISION`. Zero approvals inferred or pre-filled.
2. **Branch & Commit Authority:** Commit permission = `none`; Named human reviewer / merger = `none`. Approved/implemented Phase 0.4 code remains isolated inside `scratch/cf-phase-0-2-integration/` (`APPLIED_IN_INTEGRATION_WORKTREE`) plus re-derived `.patch` bundles in scratch. Real working tree (`336` dirty entries) and `ai-guardian/gate-3b` branch remain `UNCHANGED`.
3. **Other-Owner File Freeze:** `CI`, `.nvmrc`, `package.json`, `landingContent.ts`, `SKANDA_Framework_Support_Matrix.md`, `EntitlementPort.ts`, Onboarding, Copilot gateway shared files, `OutboundDataProtection.ts`, `SecureEvidencePipelineService.ts`, and `server/rbac/permissions.ts` are **never directly modified**. Change Requests and isolated proposal artifacts are produced instead (`docs/compliance-frameworks/phase-0.4/proposals/`).
4. **Product Honesty Defaults:** `AVAILABLE_FOR_PREVIEW` UI state disabled (`allowPreview: false`); framework activation gate enforces blocking on **new activations only** (`evaluateActivationGate`) while flagging recorded pre-existing activations (`CF-DEC-02`).
5. **Regulated Data & Upload Stance:** Observe-only upload screening disallowed; quarantine workflow decision pending -> Class C `UNIT-05` upload-route mutations remain unapplied (`APPROVAL_REQUIRED`).
6. **Zero Dependencies & Offline AI:** No npm packages installed; `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` remain `UNSET`; live AI verification skipped fail-closed.
7. **Database Safety:** `data/skanda.sqlite` never opened, queried, copied, or mutated (`SHA-256: BB650343...9857`); all SQL tests execute exclusively against ephemeral disposable DBs.

---

## 2. Work Breakdown & Integration Units

| Workstream | Scope & Files (`scratch/cf-phase-0-2-integration/` unless noted) | Class / Authority | Target Deliverable |
| :--- | :--- | :---: | :--- |
| **WS-1: Decision Dossiers & Blocker Closure** | `15` pending decisions (`AIG-DEC-007`, `CF-DEC-01..14`) + repo uncommitted WT blocker (`HA-1..HA-8` schema) | `MODE D` | `MANAGEMENT_DECISION_DOSSIER.md`, `HUMAN_DECISION_CLOSURE_REGISTER.md`, `RELEASE_BLOCKER_REGISTER.md` |
| **WS-2: RBAC Containment Tracking (`UNIT-06`)** | Verify real WT untouched; maintain re-derived `unit-06-rbac-head-rederived-CLASS-C.patch` (`PATCH_ONLY`); verify `25` permissions breakdown & 16-scenario suite | `CLASS C` (`APPROVAL_REQUIRED`) | `RBAC_REMEDIATION_STATUS.md` |
| **WS-3: Capability Registry Backend & UI (`UNIT-01..04` + P0.4)** | `AuthoritativeFrameworkRegistry.exportCapabilityManifest`, `GET /api/v1/frameworks/capabilities`, `GET /:id/capability`, `FrameworkFactoryWorkspace.tsx`, `FrameworkMarketplaceView.tsx` WCAG/ARIA hardening | `CLASS A/B` (`APPLIED_IN_INTEGRATION_WORKTREE`) | `FRAMEWORK_REGISTRY_PRODUCT_INTEGRATION.md`, `AUTHORITATIVE_INTEGRATION_REPORT.md` |
| **WS-4: DB Migration Tooling & Proposal** | Upgrade `scripts/checkMigrationAllocation.cjs` (`--checksum-manifest`, `--write-manifest`, `--strict-sequence`, duplicate stems, `DEPENDS_ON`), author `UNNUMBERED_migration_checksum_tracking.sql` | Tooling (`CLASS A`) + Proposal (`CR`) | `DATABASE_GOVERNANCE_REPORT.md` |
| **WS-5: Runtime & CI/CD Governance** | Author `scripts/validateRuntimeEnv.cjs`, `proposals/proposed-ci-workflow.yml`, `proposals/proposed.nvmrc`, document Node 22 ABI 127 & Vitest `realpathSync.native` `EPERM` proof | Tooling (`CLASS A`) + Proposal (`CR`) | `NODE_RUNTIME_CICD_REPORT.md` |
| **WS-6: Regulated Data & AI Governance Audit** | Audit all bypass/upload/OCR/export/temp routes (`UNIT-05` remains `PATCH_ONLY`/`APPROVAL_REQUIRED`); verify AI providers `NOT_CONFIGURED` / `UNAVAILABLE` | `MODE D` Audit (`UNIT-05` Class C) | `REGULATED_DATA_SECURITY_STATUS.md`, `AI_PROVIDER_GOVERNANCE_REPORT.md` |
| **WS-7: Unified Engine Design & ADRs** | Reconcile existing UCF/UCME/Registry architecture into unified multi-framework engine blueprint + `ADR-011`..`ADR-015` (`PROPOSED`) | `MODE D` Design | `UNIFIED_FRAMEWORK_ENGINE_DESIGN.md`, `ARCHITECTURE_DECISION_RECORDS.md` |
| **WS-8: Post-Edit Quality Gates & Exit Closure** | Run full test suites under Node `v22.23.5`, `tsc --noEmit`, `vite build`, `npm ls --depth=0`, export scratch patches, compute final hashes | Verification | `ENTERPRISE_QUALITY_GATE_REPORT.md`, `PHASE_0_4_EXIT_CRITERIA.md`, `PHASE_0_4_EXECUTION_REPORT.md` |
