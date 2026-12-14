# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (PHASE 0.1)
## REMEDIATION EXECUTION PLAN & WRITE-SCOPE BOUNDARY

**Document Identifier:** `SKD-CF-P01-DOC-003`  
**Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.1 (v2.1)` (§2, §3)

---

## 1. Change Boundary & Ownership Control

- **Isolated Change Boundary:** All code and test edits execute strictly inside `scratch/cf-phase-0-1-worktree/` (constructed from clean `git archive HEAD` + preserved uncommitted baseline, zero `.git` mutation). Validated per-workstream patches are exported under `docs/compliance-frameworks/phase-0.1/patches/` and tested on a clean archive copy.
- **Contested / Other-Owner Files (Strictly Untouched):**
  - `server.ts`, `package.json`, `.ws2-scan*.mjs` (staged by AI Guardian / WS-2)
  - `server/rbac/permissions.ts` (blocked on `AIG-DEC-007`)
  - `src/components/landing/*`, `docs/landing-transformation/*` (Landing / Stage 1.5 owner — Change Request issued)
  - `server/services/onboarding/EntitlementPort.ts`, `src/components/onboarding/*` (Onboarding / Pricing owner — Change Request issued)
  - `server/connectors/TelemetryConnectors.ts` (Live Monitoring owner — Change Request issued)
  - `server/services/SecureEvidencePipelineService.ts` (Evidence Platform owner — Change Request issued)
  - `src/data/iso27001*`, `iso27701*`, `iso42001*` (ISO Programme owners — Change Request & Licence Escalation issued)

## 2. Workstreams & Gated Execution

| Workstream | Write Scope (`scratch/cf-phase-0-1-worktree/`) | Gate / Human Dependency | Test Coverage Target |
| :--- | :--- | :--- | :--- |
| **WS-1: Framework Lifecycle & Source Integrity (`CF-F-01`, `§4`, `§14`)** | `AuthoritativeFrameworkRegistry.ts`, `frameworkMasterCatalogData.ts`, `FrameworkFactoryEngine.ts`, `FrameworkLibrary.ts`, `frameworkFactoryTypes.ts` | None for dev/catalog correction; `PRODUCTION_AVAILABLE` permanently gated on human release record | Lifecycle state machine, static guard, null hash pending vs rejected placeholder |
| **WS-2: Content Licensing Governance (`CF-F-02`, `§5`)** | `AuthoritativeFrameworkRegistry.ts`, `frameworkRequirementsMasterData.ts`, `FrameworkLibrary.ts` | PCI DSS & CIS commercial licence (`BLOCKED_ON_LICENSED_SOURCE`); ISO & Git history owner disposition | Blocked licence import/display/AI retrieval tests; Skanda vs regulatory author separation |
| **WS-3: RBAC Containment (`CF-F-03`, `§6`)** | Scratch-only patch & test (`scratch/cf-p01-rbac-proposed.patch`) | **`BLOCKED_ON_HUMAN_DECISION` (`AIG-DEC-007`)** | Red on current `permissions.ts`; Green on scratch patch across canonical/alias/unknown/null/job/API cases |
| **WS-4: Capability Registry & Claims Enforcement (`CF-F-04`, `§7`)** | `server/frameworkFactoryRoutes.ts`, `server/grcCoreRoutes.ts` | Owner auth for Landing/Pricing/Onboarding/Copilot consumer wiring (`CHANGE_REQUESTED`) | HTTP API enforcement tests rejecting blocked/unreleased activation; snapshot parity tests |
| **WS-5: Migration Governance (`§8`)** | CI check script + `DATABASE_MIGRATION_GOVERNANCE.md` | Migration Owner approval (`ALLOCATION_PROPOSED`) | Disposable SQLite rehearsal + duplicate number detector test |
| **WS-6: Connector Trust & Telemetry (`§9`)** | Read-only isolation guard + Change Request | Connector Owner (`CHANGE_REQUESTED`) | Production simulation-blocking test + "no data" honesty checks |
| **WS-7: Regulated Data Screening (`§10`)** | `server/services/regulatory/RegulatedDataScreener.ts` + wired into framework intake/export | Evidence owner for shared `SecureEvidencePipelineService.ts` (`CHANGE_REQUESTED`); PHI/PAN stance remains `NOT_ACCEPTED_WITH_SCREENING` | PAN Luhn, PHI context, uninspectable `QUARANTINE`, AI/RAG exclusion tests |
| **WS-8: AI Provider Readiness (`§11`)** | `server/services/ai/TruthfulProviderReadiness.ts` (reusing `ProviderHealth.ts`/`ModelRegistry.ts`) | Live `GEMINI_API_KEY` test blocked by Invocation default | 5-state truthful fail-closed test when key `UNSET`, zero secret leakage |
