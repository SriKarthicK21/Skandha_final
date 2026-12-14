# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## PHASE 0: RELEASE GATES & PRODUCTION READINESS CRITERIA (GATES 1–18)

**Document Identifier:** `SKD-CF-DOC-006`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§17, §19)  
**Operating Mode:** `MODE D (Phase 0 Baseline — Read-Only Source)`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Gate Status Definitions & Evidence Rules (§17)

- **Evidence Classes:** `EXECUTOR_ENGINEERING`, `LICENCE_EVIDENCE`, `SME_VALIDATION`, `THIRD_PARTY_ASSURANCE`, `HUMAN_DECISION`, `ENVIRONMENT`.
- **Gate Statuses:** `PASS`, `FAIL`, `BLOCKED_ON_LICENSED_SOURCE`, `BLOCKED_BY_HUMAN_DECISION`, `BLOCKED_BY_ENVIRONMENT`, `NOT_VERIFIABLE`.
- The executor sets `PASS` **only** for `EXECUTOR_ENGINEERING` evidence verified by execution. A failed critical gate blocks release.

---

## 2. Eighteen-Gate Matrix Across Target Frameworks

| Gate | Release Gate Criterion | Primary Evidence Class(es) | HIPAA | PCI DSS | NIST SP 800-53 | CIS Controls | Blocking Reasons |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **`CF-G01`** | Authoritative Sprint Authorization & Governance Unlock | `HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | Zero sprints authorized in §20 Invocation. |
| **`CF-G02`** | Source Provenance, Hashing & Licence Clearance | `LICENCE_EVIDENCE` + `EXECUTOR_ENGINEERING` | `FAIL` | **`BLOCKED_ON_LICENSED_SOURCE`** | `FAIL` | **`BLOCKED_ON_LICENSED_SOURCE`** | HIPAA/NIST network fetch unauthorized; PCI & CIS have no licence evidence; catalog uses fake hashes. |
| **`CF-G03`** | Authority Version Currency Verification (§0.3.h) | `EXECUTOR_ENGINEERING` / Source | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | Issuing authority live verification disallowed by Invocation network rule. |
| **`CF-G04`** | Machine Reconciliation & Zero Fabricated Identifiers | `EXECUTOR_ENGINEERING` | `FAIL` | `BLOCKED_ON_LICENSED_SOURCE` | `FAIL` | `BLOCKED_ON_LICENSED_SOURCE` | No versioned import pipeline executed against hashed official source files. |
| **`CF-G05`** | Qualified SME Content Validation (`CONTENT_VALIDATED`) | `SME_VALIDATION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | Named SME validators unassigned (§20). |
| **`CF-G06`** | Database Migration Governance & Rollback Rehearsal | `EXECUTOR_ENGINEERING` + `HUMAN_DECISION` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | Migration numbering collision (`017`/`018`) unresolved; runtime `ensureSchema` present. |
| **`CF-G07`** | Tenant Isolation & Shared RBAC Containment (`P03-F-001`) | `EXECUTOR_ENGINEERING` + `HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `server/rbac/permissions.ts:636-637` falls back to `GRC_ANALYST`; awaiting `AIG-DEC-007`. |
| **`CF-G08`** | Framework-Specific Core Workflows (HIPAA / PCI / RMF / IG) | `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | None of the four framework workflows are implemented (`NOT_IMPLEMENTED`). |
| **`CF-G09`** | Cross-Framework UCF Mapping Integrity & Non-Equivalence | `EXECUTOR_ENGINEERING` + `HUMAN_DECISION` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | Global Content Authority unassigned; four-eyes framework crosswalks unbuilt. |
| **`CF-G10`** | Unified 13-Step Assessment & Methodology Scoring | `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | PCI pass/fail model & version-bound assessment state separation missing. |
| **`CF-G11`** | Evidence Integrity, Expiry & Regulated-Data Screening | `EXECUTOR_ENGINEERING` + `HUMAN_DECISION` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | PHI/PAN/SAD upload screening absent; regulated-data stance decision unratified. |
| **`CF-G12`** | Risk, Audit, CAPA & Validated Continuous Signals | `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | 11 connectors in `TelemetryConnectors.ts` simulate responses (`Math.random()`). |
| **`CF-G13`** | AI Copilot Citation Check, Licence ACLs & Reg Change | `EXECUTOR_ENGINEERING` + `HUMAN_DECISION` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | `GEMINI_API_KEY` `UNSET`; no hashed-source citation checker or RAG document ACLs. |
| **`CF-G14`** | Management UI Persisted Data, WCAG 2.2 AA & No Mocks | `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | Static TS catalog percentages & unbuilt per-framework workspaces. |
| **`CF-G15`** | Public Claims & Single Source of Truth Reconciliation | `HUMAN_DECISION` + `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | `SKANDA_STAGE_1_5_SECURITY_CLAIMS_REVIEW.md` vs `landingContent.ts` & catalog `ACTIVE` conflict. |
| **`CF-G16`** | TypeScript, Tests, Security & Regression Bar | `EXECUTOR_ENGINEERING` | `FAIL` | `FAIL` | `FAIL` | `FAIL` | Zero framework-specific tests; `npm run lint` (`tsc --noEmit`) fails with 214 baseline errors. |
| **`CF-G17`** | Independent Security Assurance Review | `THIRD_PARTY_ASSURANCE` | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | `NOT_VERIFIABLE` | No independent security assessor appointed (§20). |
| **`CF-G18`** | Release Approval & Production Build Verification | `HUMAN_DECISION` + `ENVIRONMENT` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | `BLOCKED_BY_HUMAN_DECISION` | Production build verified (`npm run build` PASS); release approver & prod deploy unauthorized (`PRODUCTION_AVAILABLE` never set). |
