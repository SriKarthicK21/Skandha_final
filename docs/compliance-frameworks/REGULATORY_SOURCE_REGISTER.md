# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## REGULATORY SOURCE REGISTER & CONTENT LICENSING INVENTORY

**Document Identifier:** `SKD-CF-DOC-004`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§0.3.h–i, §3, §4.3)  
**Operating Mode:** `MODE D (Phase 0 Baseline — Read-Only Source)`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Register Rules & Network Constraint Notice (§3 & §20)

1. **Zero Memory Reconstruction:** No regulatory text, clause identifier, requirement hierarchy, parameter, or control count is reconstructed from model memory.
2. **Invocation Fetch Constraint:** Section 20 left `Official public sources the executor may fetch` empty (`default: none, sources supplied as files`). No external network downloads were performed; live currency verification against external issuing authority sites (`0.3.h`) is therefore **`NOT_VERIFIABLE`** in this Phase 0 execution.
3. **Repository Integrity Defect Identified:** [frameworkMasterCatalogData.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/data/frameworkMasterCatalogData.ts) records synthetic/placeholder hexadecimal strings as `sourceHash` values (e.g., `1234567890abcdef...` on line 378 for `CIS_CONTROLS_V8`, `8f7e6d5c4b3a...` on line 305 for `NIST_SP_800_53_R5`, `a1b2c3d4e5f6...` on line 120 for `ISO_42001_2023`) alongside `status: 'ACTIVE'` and `maturityLevel` flags. None of these trace to verified, retrieved source artifacts on disk.

---

## 2. Four Target Frameworks — Source & Licence Register

| Source ID | Framework & Issuing Authority | Brief / Repo Version Reference | Authority Live Check (§0.3.h) | Local Artifact on Disk | Retrieval SHA-256 | Licence Classification (§3.1) | Authorized Usage Stance |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **`SRC-HIPAA-01`** | **HIPAA** (45 CFR Parts 160 & 164; HITECH) — U.S. HHS | Repo ref: `45 CFR Parts 160 & 164 (Omnibus Rule Consolidation)` (`frameworkMasterCatalogData.ts:821`); brief notes current eCFR | `NOT_VERIFIABLE` *(network disallowed)* | Seed fragments / refs in `frameworkMasterCatalogData.ts`, `complianceProgramsMaster.ts` | None (no downloaded CFR text file) | **`PUBLIC_DOMAIN_VERIFIED`** *(eligibility basis: U.S. federal regulation under 17 U.S.C. § 105; awaiting fetched XML/text & hash)* | Eligible for Sprint 3 import once eCFR / HHS source files are fetched & hashed under authorized Invocation. |
| **`SRC-HIPAA-STATE`** | **HIPAA State-Law Preemption / Jurisdiction Layer** | State-specific health privacy laws | `NOT_VERIFIABLE` | None | None | **`NOT_LICENSED` / `NOT_PROVIDED`** | Strictly not provided until owner-supplied, legally reviewed source arrives (§6.1, §20). |
| **`SRC-PCI-01`** | **PCI DSS** — PCI Security Standards Council | Brief states `v4.0.1`; `frameworkMasterCatalogData.ts:447` cites `Version 4.0.1`; `FrameworkLibrary.ts:369` cites `v4.0` / `4.0.1 (2024)` | `NOT_VERIFIABLE` *(behind click-through licence; network disallowed)* | Structural labels / selected refs only (`frameworkRequirementsMasterData.ts:50-56`, `masTRMRequirements2021.ts`) | None | **`BLOCKED_ON_LICENSED_SOURCE`** *(no `LICENSED_PER_AGREEMENT` or `CUSTOMER_SUPPLIED` evidence)* | No licensed SSC text, procedures, SAQ/ROC/AOC templates may be downloaded, authored, stored, or served. Sprint 4 operates in `SIMULATED` synthetic-fixture mode only until licensed file is supplied. |
| **`SRC-NIST-80053`** | **NIST SP 800-53, 800-53A, 800-53B** — U.S. NIST | Brief states `Rev. 5` (`Release 5.2.0`) & OSCAL content; `frameworkMasterCatalogData.ts:300` cites `Revision 5 (with Updates)` | `NOT_VERIFIABLE` *(network disallowed)* | Catalog metadata stub only (`frameworkMasterCatalogData.ts:290-325`; secondary refs in `masTrmStructuredTypes.ts`) | None | **`PUBLIC_DOMAIN_VERIFIED`** *(eligibility basis: U.S. Government Work; awaiting fetched OSCAL JSON + SHA-256)* | Eligible for Sprint 5 OSCAL ingestion once official NIST OSCAL catalog/profile files are fetched & hashed under authorized Invocation. |
| **`SRC-CIS-01`** | **CIS Controls** — Center for Internet Security | Brief states `v8.1`; `frameworkMasterCatalogData.ts:373` cites `Version 8` | `NOT_VERIFIABLE` *(commercial licence restricted; network disallowed)* | Catalog metadata stub (`frameworkMasterCatalogData.ts:364-398`); 18 control label refs in UI (`GuidedImplementationEngine.tsx:380`) | None | **`BLOCKED_ON_LICENSED_SOURCE`** *(public licence bars commercial use; no `LICENSED_PER_AGREEMENT` or `CUSTOMER_SUPPLIED`)* | Sprint 6 restricted to structural schema/importer tested with labelled synthetic fixtures until licensed file & permitted-use terms are supplied. |

---

## 3. Existing ISO Content Licensing Observation (`CF-PR-09` / §0.3.i)

Inspection of [iso27001_2022_masterControls.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/data/iso27001_2022_masterControls.ts), [iso27701MasterData.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/data/iso27701MasterData.ts), `src/data/iso42001MasterData.ts`, [frameworkRequirementRepository.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/controlMapping/frameworkRequirementRepository.ts#L75), and [frameworkMasterCatalogData.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/data/frameworkMasterCatalogData.ts#L66) reveals:
- ISO 27001, ISO 27701, and ISO 42001 clauses, titles, and summaries are stored directly in TypeScript data modules and seeded in `FrameworkRequirementRepository` (which tags `iso-27001` as `licenceClass: 'RESTRICTED_COMMERCIAL'`).
- `frameworkMasterCatalogData.ts` cites `"structural metadata licensing guidelines"` / `"fair use"` in string literals (`copyrightNotice`), **without any commercial ISO / BSI / ANSI licence agreement record, licence ID, or permitted-use evidence on file**.
- `SKANDA_Framework_Support_Matrix.md:66-68` documents a rule against exposing verbatim normative ISO text publicly, yet TypeScript bundles in `src/data/` are served to the frontend bundle.
- **Owner Action Required:** Formal legal/commercial review by Owner to verify whether existing ISO repository content is licensed for multi-tenant SaaS display and AI RAG indexing (recorded for owner disposition; untouched in Phase 0).

---

## 4. RAG & AI Retrieval Licensing Boundary (§3.4)

Without recorded `LICENSED_PER_AGREEMENT` permitting AI indexing/display (or `CUSTOMER_SUPPLIED` tenant isolation), RAG retrieval for PCI DSS and CIS Controls must remain restricted to public/permitted identifiers and Skanda-authored guidance only. Current client-side RAG services such as [masRAGKnowledgeService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/services/masRAGKnowledgeService.ts) serve static curated datasets without dynamic document-level authorization ACL checks.
