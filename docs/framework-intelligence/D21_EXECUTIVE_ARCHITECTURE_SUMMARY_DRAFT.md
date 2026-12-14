# D21 — Executive Architecture Summary (Stage S1 Draft)

| Field | Value |
|---|---|
| Deliverable | `D21` — Executive Architecture Summary *(Stage S1 Draft — max 2 pages)* |
| Programme | `SKANDA-FRAMEWORK-001 · v2.0` |
| Date | 2026-12-10 |
| Status | **STAGE S1 COMPLETE — AWAITING APPROVAL FOR STAGE S2 (TARGET ARCHITECTURE & DESIGN)** |

---

## 1. Why This Initiative Matters Now

Stage S1 discovery verified that Skanda possesses deep GRC domain capability (`17` SQL migrations, `227` backend services, `120` test files, `59` frontend modules), **yet framework management today suffers from severe architectural fragmentation and commercial misrepresentation risk**:

1. **Public & Internal Truthfulness Mismatch:** The public landing page badges `10` frameworks **`Available`**, yet **`SOC 2`, `GDPR`, and `NIST CSF 2.0` have zero dedicated frontend workspaces or backend APIs**, `DPDP Act 2023` relies on static TypeScript arrays without dedicated database tables, and `PCI DSS` still renders `PCI-DSS v4.0` (retired Dec 2024). Internally, `MASTER_FRAMEWORK_REGISTRY` marks all **`26`** frameworks **`ACTIVE`** (`LEVEL_3`–`LEVEL_6`) using **fabricated SHA-256 hashes** (ISO 27001 uses the SHA-256 of an empty string `e3b0c442...`) and hardcoded percentages (`96.5%`), including unlicensed commercial standards (`HITRUST CSF v11.3`, `CIS Controls`, `COBIT 2019`).
2. **Three Disconnected Compliance Silos:** `FrameworkFactoryEngine` (static TS arrays + in-memory job `Map`), `CrossFrameworkComplianceEngine` (seeded in-memory tenant demo state flagged P0 as `CM-P0-01`), and the **Unified Control Mapping Engine — UCME** (`server/services/controlMapping/`, SQLite + Postgres migrations `013`/`015`/`016`) do not share a single source of truth.
3. **No Real Document Parsing or Authoritative Ingestion:** `DocumentExtractionService.ts` has solid upload security checks (magic-byte sniffing, `25 MB` cap, SHA-256, prompt-injection filters) but performs **no real PDF/OCR parsing** (`package.json` has zero PDF libraries; step 5 calls `buffer.toString('utf-8')` and returns hardcoded fake JSON for `"CloudMetrics Global Analytics Inc"`). All `14` unique uploaded PDFs (`16` files) are **Class 6 Skanda Implementation Guides**, not authoritative Class 1–3 standards, and commercial licences (`ISO`, `AICPA`, `PCI SSC`, `CIS`, `HITRUST`, `COBIT`, `CSA`) remain **`UNKNOWN: Legal confirmation required`**.
4. **PostgreSQL Multi-Tenancy & RBAC Gaps:** `PostgresGrcRepository.ts` delegates every method to JSON fallback (`JsonGrcRepository`) rather than running `pg` queries; migrations `010`, `011`, `012` (ZTNA), `017` (HIPAA/PCI) have zero PostgreSQL RLS, `003`–`005`/`009`/`016` lack `FORCE RLS`, and key framework routers (`frameworkFactoryRoutes`, `crossFrameworkComplianceRoutes`) check tenant JWT without `requirePermission`.

---

## 2. Strategic Direction for Stage S2 Design (Reuse-First)

Rather than building a parallel compliance engine, Stage S2 will design **Framework Intelligence** by unifying Skanda's strongest existing components around UCME and PostgreSQL:

```
Authoritative / Guide Sources (Class 1–7)
   │  [Verified Hash + Antivirus/DLP + Legal Licence Gate (UCME LicenceClass)]
   ▼
Ingestion & Structural Parsing Service (Stage S2 Design: PDF/OSCAL/EUR-Lex + Page/Node Provenance)
   │  [12-State Governed Import Workflow + 4-Eyes Approval + Immutable Audit Ledger]
   ▼
Canonical Framework & Crosswalk Core (Consolidate UCME cm_* + FrameworkFactory + 009 Cross-Framework)
   │  [Unified Controls + Equivalence Relationships + Mathematical Readiness (Full Denominator)]
   ▼
Existing Skanda Execution Engines (Strict Reuse — No Parallel Engines)
   ├─ Policies (PolicyGovernanceEngine + SoD + DOCX)   ├─ Evidence Vault (SecureEvidence + WORM)
   ├─ Risk OS (003 enterprise_risks)                 ├─ Audits & Binders (AuditorCleanRoom / DigitalBinder)
   ├─ CAPA (CapaLifecycleEngine + 011)               ├─ Continuous Compliance (LiveMonitoringRepository)
   └─ AI Copilot Gateway (Licence-Aware RAG ACLs)    └─ Specialist Modules (017 PCI/HIPAA, ISO 42001, MAS, DPDP)
```

---

## 3. Core Stage S1 Decisions Required Before Starting Stage S2

| Decision ID | Decision Needed | Owner | Impact if Unresolved |
|---|---|---|---|
| **DEC-S1-01** | Approve proceeding to **Stage S2 (Target Architecture & Design — docs only, read-only on code/schema)** | CTO / Engineering Lead | S2 blocked at Stage Gate |
| **DEC-S1-02** | Approve **external network allowlist** (Section 3.1/4.1) for read-only verification of issuing-authority URLs (NIST, EUR-Lex, HHS, MAS, PCI SSC, ISO, CSA, CIS) | Security Owner / Engineering Lead | Superseded/publication checks (`ISO 26585:2026`, `27701:2025`) remain `UNVERIFIED` |
| **DEC-S1-03** | Legal confirmation on **Class 3 standard licensing** (`ISO/IEC`, `AICPA SOC 2`, `PCI DSS`, `CIS Controls v8.1`, `CSA CCM v4.1`, `COBIT`, `HITRUST`) & permissible metadata/summary scope | Legal Counsel & Commercial Owner | Affected frameworks stay `Blocked by Licence` / restricted from text ingestion |
| **DEC-S1-04** | Approve correcting misleading public `Available` badges & suspending fabricated `ACTIVE` entries in `MASTER_FRAMEWORK_REGISTRY` (scheduled in P0 build) | Product Owner / CISO | Ongoing customer & audit misrepresentation risk |
| **DEC-S1-05** | Confirm disposition of unmerged sibling worktrees (`feature/fw-eng-001`, `integration/eng-unblock-002`) vs greenfield PostgreSQL consolidation | CTO / Engineering Lead | Migration numbering (`018+`) and NIST/CIS reconciliation scope uncertainty |
