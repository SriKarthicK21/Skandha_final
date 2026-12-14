# SKANDA AI GUARDIAN — Assumptions, Decisions & Open Questions Register

| Field | Value |
|---|---|
| Document ID | SKD-AIG-PR-GOV-002 |
| Programme ID | SKD-AIG-PROD-001 |
| Execution Reference | SKD-AIG-EXEC-001 (Directive v2.0) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |

---

## 1. Assumptions Register (`ASM-nn`)

| ID | Statement (`ASSUMPTION`) | Rationale / Context | Impact if False | Status |
|---|---|---|---|---|
| `ASM-01` | Target production deployment uses PostgreSQL 15+ with TLS-terminated reverse proxy (`pg` pool + RLS migrations `001..017` plus approved AIG migrations), NOT SQLite/JSON dev persistence. | SQLite (`sqliteManager.ts`) and JSON file stores have no row-level security and run single-node. | Multi-tenant isolation (`G9`) and HA (`G15`) fail in production unless PostgreSQL is mandated. | OPEN |
| `ASM-02` | Managed browsers in enterprise production (Chrome / Edge Enterprise) can receive force-installed MV3 extension and policy configuration via MDM/Intune/GPO. | Without MDM force-install, users can disable/remove the extension or bypass via Incognito/unmanaged profiles. | Client-side browser enforcement becomes trivially bypassable (`D1`). | OPEN |
| `ASM-03` | Live PostgreSQL server, real KMS/HSM, Chrome Web Store/MDM tenant, and external SIEM/Entra/Defender sandboxes are unavailable under this read-only audit (`T1`/`T2` only). | Directive §2.2 restricts execution to T1/T2 isolated local resources. | Runtime throughput, PostgreSQL RLS execution against AIG tables, and live third-party integrations remain `NOT_TESTED`. | OPEN (Structural) |
| `ASM-04` | Capacity planning baseline assumes an illustrative mid-enterprise tenant profile (e.g., 5,000 enrolled browser devices, 30 AI interactions/device/hour peak, peak factor 3x) unless Product/Ops provides telemetry targets. | Required by §7 D11 capacity methodology; no capacity specification exists in `HEAD`. | Storage/throughput sizing estimates in `#15` must be recalibrated with customer tier sizing. | OPEN |

---

## 2. Decisions Register (`DEC-nn`)

| ID | Decision Topic | Chosen Audit / Architecture Position | Rationale | Owner | Date |
|---|---|---|---|---|---|
| `DEC-01` | Dual-lens Baseline Reporting (`HEAD` vs Uncommitted `WT`) | Report **both** committed baseline `eaa2b34d` truth AND uncommitted `WT_ONLY` code inspection side-by-side; NEVER treat uncommitted/unmounted code as shipped production baseline. | 438 dirty/untracked git entries contain `extension/`, `server/services/aiGuardian/`, and `server/routes/{device,telemetry,policy}Routes.ts`, all absent at `HEAD`. | Assessment Panel | 2026-12-02 |
| `DEC-02` | XLSX Workbook Generation Method | Use repository-installed `jszip@3.10.2` OOXML builder scripts under `tools/` (no `package.json` or lockfile modifications) and re-open every `.xlsx` via automated JSZip XML validator. | Complies strictly with Directive §2.1 & §11 (`no package installs`). | Assessment Panel | 2026-12-02 |
| `DEC-03` | T2 Execution Safety Guard | Inspect every existing Vitest / `tsx` test before running to ensure zero writes to persistent `data/skanda.sqlite`, `data/*.json`, or tracked workspace files; run pure DLP evaluation only against synthetic `SKANDA-TEST-` corpus. | Preserves baseline repo integrity and avoids T3 violations. | Assessment Panel | 2026-12-02 |

---

## 3. Open Questions Register (`OQ-nn`)

| ID | Question | Target Stakeholder | Blocking / Relevant Domain | Status |
|---|---|---|---|---|
| `OQ-01` | Why are `extension/`, `server/services/aiGuardian/**`, and `server/routes/{device,telemetry,policy}Routes.ts` uncommitted (`WT_ONLY`) on branch `ai-guardian/gate-3b`, and are they authorised for commit/integration? | Engineering Lead / PO | Baseline / All Domains | OPEN |
| `OQ-02` | Which target browser platforms (Chrome Enterprise only, Edge, macOS/Windows desktop AI apps, direct API proxy) are in Commercial v1.0 GA scope? | Product Owner / CTO | D1 / D9 / Claims | OPEN |
| `OQ-03` | Does enterprise deployment prohibit sending raw or snippet prompt text to Skanda cloud servers unless break-glass DLP forensics is enabled, or is metadata-only telemetry mandatory by default? | Privacy Officer / CISO | D2 / D4 / D5 | OPEN |
| `OQ-04` | Are external AI-assisted DLP/alerting calls permitted only on explicit opt-in per tenant with DPA coverage, or prohibited altogether? | Privacy Officer / Legal / CISO | D4 / D8 | OPEN |
| `OQ-05` | What contractual RTO/RPO, retention schedules per AI telemetry class, and employee notice / works-council prerequisites apply for target launch jurisdictions (EU/UK/India/US)? | Privacy Officer / Legal / SRE | D5 / D11 | OPEN |
