# SKANDA ENTERPRISE GRC — REGULATORY SOURCE & LICENSING GOVERNANCE

**Document ID:** `SKD-CF-P1-005`  
**Authoritative Registry:** [`AuthoritativeFrameworkRegistry.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/AuthoritativeFrameworkRegistry.ts) (12 initial catalog entries verified at execution time)

---

## 1. Twelve Initial Authoritative Metadata Entries (Section 5.1)

Zero normative text is bundled or stored. Version, publisher, publication date, and effective date were verified against issuing authorities on `2026-11-25`:

| Canonical Code | Preserved Alias(es) | Publisher | Verified Version | Publication / Effective Date | Recorded Licence Status | Permitted Uses |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `ISO_27001_2022` | `ISO27001` | ISO/IEC | ISO/IEC 27001:2022 | `2022-10-25` / `2022-10-25` | `COMMERCIAL_LICENSE_REQUIRED` | `[]` *(Licensed standard)* |
| `ISO_27701_2019` | `ISO27701` | ISO/IEC | ISO/IEC 27701:2019 *(2025 ed. `2025-10-14`)* | `2019-08-06` / `2019-08-06` | `COMMERCIAL_LICENSE_REQUIRED` | `[]` *(Licensed standard)* |
| `ISO_42001_2023` | `ISO42001` | ISO/IEC | ISO/IEC 42001:2023 | `2023-12-18` / `2023-12-18` | `COMMERCIAL_LICENSE_REQUIRED` | `[]` *(Licensed standard)* |
| `SOC_2` | `SOC2_TYPE2_TSC` | AICPA | 2017 TSC (2022 PoF) | `2017-05-01` / `2017-05-01` | `COMMERCIAL_LICENSE_REQUIRED` | `[]` *(Licensed AICPA criteria)* |
| `COBIT` | `COBIT_2019` | ISACA | COBIT 2019 | `2018-11-01` / `2018-12-01` | `COMMERCIAL_LICENSE_REQUIRED` | `[]` *(Licensed ISACA framework)* |
| `PCI_DSS_V4_0_1` | `PCI_DSS_V4_0` | PCI SSC | Version 4.0.1 | `2024-06-11` / `2025-01-01` | `BLOCKED_ON_LICENSED_SOURCE` | `[]` *(Blocked)* |
| `CIS_CONTROLS_V8` | `CIS_V8` | CIS | **`8.1`** *(canonical ID kept)* | `2024-06-25` / `2024-06-25` | `BLOCKED_ON_LICENSED_SOURCE` | `[]` *(Blocked)* |
| `HIPAA_SECURITY_PRIVACY` | `FW-HIPAA-SEC` | U.S. HHS / eCFR | 45 CFR Parts 160 & 164 (Omnibus) | `2013-01-25` / `2013-03-26` | `LEGAL_REVIEW_REQUIRED` | `['STORE','MODIFY']` *(Awaiting legal)* |
| `NIST_SP_800_53_R5` | `NIST_800_53` | NIST CSRC | Rev. 5 (Rel. `5.2.0` Aug 2025) | `2020-09-23` / `2020-09-23` | `LEGAL_REVIEW_REQUIRED` | `['STORE','MODIFY']` *(Awaiting legal)* |
| `MAS_TRM` | `MAS_TRM_2021` | MAS | January 2021 Edition | `2021-01-18` / `2021-01-18` | `OPEN_LICENSE_VERIFIED` | `['IMPORT','STORE','TENANT_DISPLAY','AI_RETRIEVAL','MODIFY']` *(Terms recorded)* |
| `DPDP_ACT_2023` | `INDIA_DPDP_2023` | MeitY (India) | Act 22/2023 + Rules `G.S.R. 846(E)` | `2023-08-11` / `2025-11-13` | `PUBLIC_DOMAIN_VERIFIED` | `['IMPORT','STORE','TENANT_DISPLAY','AI_RETRIEVAL','MODIFY']` *(Terms recorded)* |
| `GDPR` | `EU_GDPR` | EU Parliament / EUR-Lex | Reg. `(EU) 2016/679` | `2016-04-27` / `2018-05-25` | `PUBLIC_DOMAIN_VERIFIED` | `['IMPORT','STORE','TENANT_DISPLAY','AI_RETRIEVAL','MODIFY']` *(EUR-Lex terms recorded)* |

---

## 2. Fail-Closed Enforcement & Release Governance Proofs

1. **Catalogue Cleanup Proof:** Phase 1 removed remaining placeholder SHA-256 hashes (`e3b0c442...`, `a1b2c3d4...`, `7c8d9e0f...`, `abcdef123456...`, etc.) and false `ACTIVE`/`LEVEL_6` claims from `src/data/frameworkMasterCatalogData.ts`, turning `verifyStaticRegistryIntegrity()` GREEN.
2. **Release Segregation (`ufe_release_gate_approvals`):** Enforces 6 separate role slots (`ENGINEERING`, `CONTENT_SME`, `SECURITY`, `QA`, `BUSINESS`, `RELEASE_AUTHORITY`) both in service layer (`UnifiedFrameworkFoundationService.recordReleaseApproval`) and SQLite trigger `trg_ufe_release_sod_enforce`, rejecting self-approval and `AI_*` actor identities (`403 SEPARATION_OF_DUTIES_VIOLATION`).
3. **Zero Implied Certification:** All 12 initial catalog entries remain `metadataOnly: true` / `assuranceLevel: LEVEL_0_CATALOG_ONLY` until licensed/official content is imported (`CONTENT_VALIDATION_PENDING`+) and promoted via signed human release records.
