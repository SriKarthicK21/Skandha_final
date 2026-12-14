# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## PHASE 0: PREREQUISITE-GATED IMPLEMENTATION ROADMAP (SPRINTS 1–12)

**Document Identifier:** `SKD-CF-DOC-005`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§4.3, §5.3, §20)  
**Operating Mode:** `MODE D (Phase 0 Baseline Only — 0 Sprints Authorized)`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)

---

## 1. Execution Constraints & Pre-Implementation Blockers (§4.4)

Per Section 4.4 and Section 20, **zero implementation sprints are authorized**. Progression into `MODE I` is strictly gated on resolving these upstream dependencies first:
1. **Shared RBAC Remediation (`AIG-DEC-007`):** Patch `server/rbac/permissions.ts:636-637` before relying on any tenant-isolation or RBAC release gate.
2. **Migration Numbering Registry Resolution:** Formal Migration Owner must allocate non-colliding migration numbers above `016` (reconciling `PPG-003/017`, `onboarding/018`, and `ai-guardian/018..021`).
3. **Content Licensing & Public Source Fetch Authorization:**
   - Authorize official eCFR/HHS and NIST OSCAL network fetches (or supply hashed files) for HIPAA and NIST SP 800-53.
   - Supply `LICENSED_PER_AGREEMENT` or `CUSTOMER_SUPPLIED` evidence for PCI DSS and CIS Controls (otherwise Sprints 4 & 6 run in `SIMULATED` synthetic-fixture mode only).
4. **Owner & Policy Decisions:** Regulated-data stance (`default: not accepted, with screening`), single source of truth + landing claims correction owner, dependency approvals (OSCAL parser/validator), SME validators per framework, and independent security assessor.

---

## 2. Sprints 1–12 Roadmap (§5.3)

| Sprint | Title | Blocking Preconditions | Proposed Write Scope (Upon Authorization) | Required Verification & Exit Gates |
| :---: | :--- | :--- | :--- | :--- |
| **Sprint 1** | **Codebase Intelligence & Architecture** | None (`MODE D` Phase 0 complete; `UCME-1D-2` reconciliation) | `docs/compliance-frameworks/` Phase 0 baseline (6 records) | Completed Phase 0 baseline tests, lint/build audit, premises `CF-PR-01..11`. |
| **Sprint 2** | **Framework Registration & Version Management** | Migration Owner number allocation (`019+` / reconciled); `AIG-DEC-007` tracked; Landing owner assigned | Global registry migration + repo (`cm_framework_versions` / source provenance fields), `frameworkRegistryRoutes`, status reconciliation eliminating fake `ACTIVE` catalog flags | Unit/integration tests on disposable DB; global read-only enforcement; migration rollback rehearsal; clean-patch export. |
| **Sprint 3** | **HIPAA Module** | Sprint 2 complete; `SRC-HIPAA-01` eCFR/HHS hashed files (`PUBLIC_DOMAIN_VERIFIED`); regulated-data screening stance ratified; *(state layer deferred unless `SRC-HIPAA-STATE` supplied)* | HIPAA importer (idempotent source-reconciled), Required/Addressable rationale workflow, 10 healthcare risk scenarios, human-gated Breach workflow + disposable fixtures | Source element count reconciliation test; synthetic PHI upload rejection test; tenant isolation & RBAC tests; SME handoff (`CONTENT_VALIDATED` pending human). |
| **Sprint 4** | **PCI DSS Module** | Sprint 2 complete; `SRC-PCI-01` licensed file (`LICENSED_PER_AGREEMENT` / `CUSTOMER_SUPPLIED`) OR explicit `SIMULATED` synthetic-fixture authorization | PCI hierarchy/testing-procedure importer, Defined/Customized/Compensating/TRA workflow, CDE scoping + segmentation ledger, owner-template SAQ/ROC/AOC workflow, pass/fail scorer | Zero licensed text leaked unless authorized; synthetic PAN Luhn screening test; pass/fail scoring test (no blended %); QSA non-replacement wording checks. |
| **Sprint 5** | **NIST SP 800-53 + OSCAL Engine** | Sprint 2 complete; `SRC-NIST-80053` official OSCAL JSON fetched/hashed; OSCAL tooling dependency approved (§2.6) | OSCAL catalog/profile parser & validator (800-53 Rev. 5, 5.2.0, 800-53B Low/Mod/High/Privacy, 800-53A examine/interview/test), ODP & inheritance model, 7-step RMF + SSP/SAP/SAR/POA&M export | OSCAL schema round-trip validation; human RMF authorization boundary (zero ATO implied); family & enhancement reconciliation tests. |
| **Sprint 6** | **CIS Controls Module** | Sprint 2 complete; `SRC-CIS-01` licence evidence OR `SIMULATED` synthetic-fixture authorization | CIS control/safeguard/asset-class importer, IG1/IG2/IG3 profiling recommendation workflow, manual-vs-automated assessment labeling | Safeguard reconciliation / synthetic-fixture labeling; manual evaluations never stamped `Automated`; licence gating verified. |
| **Sprint 7** | **Cross-Framework Mapping Engine** | Sprints 2 & >=2 content modules complete; Content Authority assigned | Extend `server/services/controlMapping/` (`SUPERSET`/`SUBSET`, author provenance, AI `SUGGESTED` cap, `STALE` trigger on version change, tenant overlay isolation) | Four-eyes approval tests; seeded defect test rejecting mapping-as-equivalence; tenant overlay leakage tests. |
| **Sprint 8** | **Unified Assessment, Scoring & Evidence** | Sprints 2, 7 complete; `AIG-DEC-007` & regulated-data stance ratified | 13-step assessment workflow separating `implementationStatus`, `effectivenessStatus`, `assessmentConclusion`; version-bound readiness; `SecureEvidencePipelineService` PHI/PAN screening & expiry guards | Seeded defect tests (expired/rejected evidence fails assessment); PHI/PAN block/quarantine tests; zero hardcoded metric tests. |
| **Sprint 9** | **Risk, Audit, CAPA & Continuous Compliance** | Sprint 8 complete | Linkages to `EnterpriseRiskIntelligenceEngine`, `AuditorDigitalBinderService`, CAPA RCA tables, `GitHubMonitoringConnector` & validated signal checks only | Automated checks pass ONLY with verified real connector signals; missing connectors explicitly listed as gaps (`NOT_IMPLEMENTED`). |
| **Sprint 10** | **AI Copilot, RAG ACLs & Regulatory Change** | Sprints 3–9 complete; Policy Gen `GEMINI_API_KEY` / live provider auth if testing live; licence ACLs | Citation verifier against hashed sources, document-level ACL & licence-aware RAG filter, 14-step regulatory change impact analyzer on disposable DB | Seeded fabricated-citation blocker test; RAG cross-tenant / unpermitted-licence leak tests; AI approval blocked; `SUGGESTED` cap verified. |
| **Sprint 11** | **Framework Management UI & Reporting** | Sprints 2–10 complete; UI design tokens | Marketplace cards driven strictly from persisted registry, per-framework 12-tab workspaces (empty/loading/error states), persisted KPIs, WCAG 2.2 AA & responsive checks | Playwright UI checks proving zero hardcoded percentages/placeholders; blocked-licence UI disclosure; WCAG 2.2 AA report. |
| **Sprint 12** | **Security Validation, Regression & Release Readiness** | All Sprints 2–11 complete + `AIG-DEC-007` resolved + Independent Assessor named | Full regression suite (ISO 27001/27701/42001, onboarding, UCME, RBAC, IDOR, mass assignment), production build cleanliness check | Full test reconciliation vs Phase 0 baseline; clean delta patches; self-review + handoff for external SME / Security / Release approvals. |
