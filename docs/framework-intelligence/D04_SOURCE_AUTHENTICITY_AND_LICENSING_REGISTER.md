# D04 — Source Authenticity and Licensing Register

| Field | Value |
|---|---|
| Deliverable | `D04` — Source Authenticity and Licensing Register |
| Programme | `SKANDA-FRAMEWORK-001 · v2.0` (Stage S1: Discovery and Source Inventory) |
| Date | 2026-12-10 |
| Mandate Rule | Section 3.3 / Section 6.2: Never assume permission; mark unverified licences `UNKNOWN: Legal confirmation required` |

---

## 1. Repository Licence Audit Findings

- **No Executed Commercial Standard Licences Present:** Search across `src/`, `server/`, and repo root found **zero** signed ISO, IEC, AICPA, CIS, PCI SSC, ISACA (COBIT), CSA, or HITRUST commercial SaaS licence agreements or entitlement records. Root `LICENSE.txt` is marked deleted (`D`) in the dirty working tree.
- **Unverified / Misleading `copyrightNotice` Strings:** `src/data/frameworkMasterCatalogData.ts` contains developer-written assertions such as `"Copyright © ISO/IEC. Standards content referenced under fair use and structural metadata licensing guidelines"` and `"Copyright © HITRUST Alliance. Domain taxonomies and identifiers referenced under license"` paired with fabricated hashes (`e3b0c442...`). Those inline strings have **no legal standing** as licence proof.
- **Existing UCME Enforcement Infrastructure:** `server/services/controlMapping/types.ts` and `frameworkRequirementRepository.ts` already model `LicenceClass` (`PUBLIC_DOMAIN`, `STATUTORY_PROTECTED`, `RESTRICTED_COMMERCIAL`, `IDENTIFIERS_ONLY`, `PARAPHRASE_ONLY`) — providing the exact enforcement hook needed once Legal populates actual determinations.

---

## 2. Prompt-Injection & Malicious Input Screening (Section 3.4)

Every uploaded PDF in `.user_uploaded/` (`16` files) was scanned read-only for PDF `/Info` metadata anomalies and adversarial instruction patterns (`ignore previous instructions`, `system prompt`, `developer message`, `disregard rules`, `you are hereby authorised`, `override gate`, `do not report`).

| Metric | Result |
|---|---|
| Files scanned | `16` (`14` unique + `2` duplicates) |
| Injection hits | `0` across all `16` files |
| Origin verification | All `16` created on `2026-12-10` by `Author: SKANDA` via `ReportLab PDF Library` (`- (opensource)`) |
| Caution | Existing `DocumentExtractionService.ts` does **not** parse compressed PDF streams (`buffer.toString('utf-8')`), so runtime PDF upload sanitisation is currently ineffective against adversarial text hidden inside FlateDecode streams |

---

## 3. Master Authenticity & Licensing Register

| Framework / Artefact | Source Class (Section 6.1) | Underlying Publisher | Licence Status | Permitted Processing (Pending Legal Review) | Prohibited Until Explicit Legal Clearance |
|---|---|---|---|---|---|
| **14 Unique SKANDA Implementation Guides** (`.user_uploaded/*.pdf`) | **Class 6** (Skanda Independent Guide) | SKANDA (`2026-12-10`) | `INTERNAL_AUTHORED` (for Skanda guide prose itself; underlying standard citations remain `UNKNOWN: Legal confirmation required` for Class 3 frameworks) | Ingest as **Implementation Guidance / Internal Knowledge Base** (tagged `provenance = SKANDA_GUIDE_CLASS_6`) with citation pointers | Treating Class 6 guide as authoritative Class 1–3 statutory/standard truth or reproducing any client-copy standard text quoted within |
| `EU GDPR`, `EU DORA`, `EU NIS2`, `EU AI Act` | **Class 1** (Statutory / EU Official Journal) | European Parliament & Council (EUR-Lex) | `LIKELY_PUBLIC_STATUTORY` (`UNKNOWN: Legal confirmation required` on commercial reuse notice formatting) | Fetch official EUR-Lex CELEX text under EU Decision 2011/833/EU once external network approved | Unverified paraphrased claims of legal advice |
| `India DPDP Act 2023` & Rules 2025 | **Class 1** (Statutory / Gazette of India) | MeitY / Parliament of India | `LIKELY_PUBLIC_STATUTORY` (`UNKNOWN: Legal confirmation required`) | Store official statutory section structure & rules from India Code / MeitY once fetched | Misstating phased commencement dates (`13 May 2027` full commencement) as immediately in force |
| `HIPAA` (`45 CFR 160/164`), `FISMA`, `CCPA/CPRA` | **Class 1** (U.S. Federal / State Statutes) | HHS / eCFR / California DOJ / US Congress | `PUBLIC_DOMAIN_US_GOV` (`LIKELY` — confirm state statute notice for CCPA) | Store official regulatory text, structure, citations & cross-links | Claiming legal compliance or storing real ePHI inside governance test payloads |
| `NIST CSF 2.0`, `NIST SP 800-53 Rev. 5 (5.2.0)`, `NIST SP 800-171 Rev. 3`, `NIST AI RMF 1.0`, `FedRAMP Rev. 5` | **Class 2** (Public Domain U.S. Federal Technical Standards) | NIST / GSA FedRAMP | `PUBLIC_DOMAIN_US_GOV` (with mandatory attribution & derivative-modification notice) | Download & ingest authoritative OSCAL JSON/XML once `Section 3.1` network access is approved | Claiming NIST or FedRAMP endorsement |
| `MAS TRM 2021` & Notices `655 / 126 / 833` | **Class 2** (Regulatory Authority Publications) | Monetary Authority of Singapore | `UNKNOWN: Legal confirmation required` (MAS Terms of Use — regulatory reference vs commercial redistribution) | Index structural notice/guideline clauses & link to official MAS URLs | Verbatim redistribution of MAS publications if prohibited by MAS Website Terms without confirmation |
| `ISO/IEC 27001:2022`, `27701:2019/2025`, `42001:2023`, `22301:2019`, `31000:2018`, `26585:2026` | **Class 3** (Copyrighted ISO/IEC Standards) | ISO / IEC | **`UNKNOWN: Legal confirmation required`** | **Identifiers (`A.5.1`, Clause numbers) & Skanda-original functional summaries (`PARAPHRASE_ONLY`) ONLY** *(subject to Legal confirmation)* | **STRICTLY BLOCKED:** Storing, displaying, exporting, or embedding into LLM prompts/RAG verbatim ISO/IEC copyrighted text or client-watermarked PDFs (Metayb copies in Downloads) |
| `AICPA SOC 2` (2017/2022 PoF TSC) | **Class 3** (Copyrighted Professional Body Criteria) | AICPA | **`UNKNOWN: Legal confirmation required`** | Structural criteria identifiers (`CC1.1`–`P8.1`) & Skanda readiness guidance | Verbatim AICPA Trust Services Criteria or Points of Focus text redistribution |
| `CIS Critical Security Controls v8 / v8.1` | **Class 3** (Copyrighted Commercial-Restricted) | Center for Internet Security | **`UNKNOWN: Legal confirmation required`** (**P0 Legal Blocker**) | Framework card (`Blocked by Licence` / `In Development` disclosure) and control count metadata | **STRICTLY BLOCKED:** Commercial SaaS redistribution/ingestion of CIS Safeguards prose or scoring tools without active CIS Vendor Membership/Licence |
| `PCI DSS v4.0.1` | **Class 3** (Copyrighted Council Standard) | PCI Security Standards Council | **`UNKNOWN: Legal confirmation required`** | Requirement numbering (`1`–`12`), SAQ/ROC/ASV/TRA workflow tracking | Verbatim PCI DSS requirement/testing-procedure redistribution without PCI SSC Participating/Commercial licence review |
| `CSA CCM v4.1` & `CAIQ` | **Class 3** (Open-Access w/ Attribution / Commercial SaaS Terms) | Cloud Security Alliance | **`UNKNOWN: Legal confirmation required`** (verify CC-BY-SA vs commercial SaaS licence on CCM v4.1) | Domain/control identifiers (`CCM-*`) pending Legal confirmation | Redistributing CCM/CAIQ matrix without complying with attribution/commercial SaaS clauses |
| `COBIT 2019`, `HITRUST CSF v11.3` | **Class 3** (Strictly Commercial Licensed) | ISACA / HITRUST Alliance | **`UNKNOWN: Legal confirmation required`** | **SUSPEND / REMOVE `ACTIVE` STATUS** until commercial licence procured | **STRICTLY BLOCKED:** Any verbatim text, MyCSF scoring formulas, or `ACTIVE` marketing claims |
| `ISMS-POL-01_*.pdf` (`8` in-repo files) | **Class 7** (Sample Customer Policies) | Skanda internal samples | Internal test artefact only | Static structural parser benchmark only (synthetic demo) | Treating as standard source truth or exposing in multi-tenant production |
