# Open Questions and Assumptions Log (Stage S1)

| Field | Value |
|---|---|
| Deliverable | Supporting S1 Artefact — Open Questions & Assumptions Log |
| Programme | `SKANDA-FRAMEWORK-001 · v2.0` |
| Date | 2026-12-10 |

---

## 1. Open Questions Requiring Human Decision

| ID | Question | Owner | Impact on Architecture / Roadmap | Needed-By Date | Current Disposition |
|---|---|---|---|---|---|
| **OQ-01** | **External Network Access Approval (`Section 3.1 / 4.1`):** Do you approve read-only HTTPS access to official issuing-authority catalogue/status URLs (`csrc.nist.gov`, `eur-lex.europa.eu`, `hhs.gov`, `mas.gov.sg`, `meity.gov.in`, `pcisecuritystandards.org`, `iso.org`, `cloudsecurityalliance.org`, `cisecurity.org`, `aicpa-cima.com`) to verify latest editions and fetch Class 1–2 public domain texts/OSCAL JSONs? | Engineering Lead & Security Owner | External edition verification (`ISO/IEC 26585:2026`, `ISO/IEC 27701:2025`, `MAS P012-2026`, `EU Digital Omnibus`, `CSA CCM v4.1`) remains `UNVERIFIED` | Before Stage S2 completion | Pending (`NO` network calls made in S1) |
| **OQ-02** | **Commercial SaaS Standard Licensing (`Section 6`):** Which Class 3 frameworks have signed commercial SaaS redistribution or derivative-mapping licences (`ISO/IEC`, `AICPA SOC 2`, `PCI DSS v4.0.1`, `CIS Controls v8.1`, `CSA CCM v4.1`, `COBIT 2019`, `HITRUST CSF`)? Are `IDENTIFIERS_ONLY` + `PARAPHRASE_ONLY` permitted for un-licensed ISO/AICPA frameworks? | Legal Counsel & Commercial Owner | Determines whether frameworks enter `Structured/Available` or remain **`Blocked by Licence`** | Before Stage S3 P0 build | `UNKNOWN: Legal confirmation required` |
| **OQ-03** | **Use of Uploaded Class 6 Guides:** Should the `14` unique `SKANDA` Implementation Guides (`2026-12-10`) be ingested strictly as `Class 6` internal guidance / practitioner companion content linked to control IDs, never presented as Class 1–3 authoritative texts? | Product Owner & Legal | Controls ingestion trust tier (`provenance_tier`) & customer UI disclosures | Before Stage S2 Design freeze | Recommended: `YES (Class 6 guidance only)` |
| **OQ-04** | **`ISO/IEC 26585:2026` Publication & Source Status:** Is an official/draft ISO/IEC 26585 document or reconciliation decision record available, or should its `docs/ssdf/` work remain `Draft` / `Source Verification` pending ISO publication confirmation? | Product Owner / SSDF Lead | Determines inclusion timing for ISO 26585 in S3 vs S4 | Before Stage S2 D06 Roadmap | Blocked on Class 3 source + external check |
| **OQ-05** | **Unmerged Worktree Disposition:** How should unmerged work in `feature/fw-eng-001` (`8f53e55`, NIST SP 800-53 / CIS) and `integration/eng-unblock-002` (`26344d8`) be treated relative to `SKANDA-FRAMEWORK-001` S3 builds? | CTO / Engineering Lead | Avoids conflicting migrations (`017`/`018`) and duplicated work on NIST 800-53 | Before Stage S2 D06 Roadmap | Held untouched on separate branches |
| **OQ-06** | **Azure Cloud Service Target Stack:** For S2 target design (`D14`–`D16`), are Azure PostgreSQL Flexible Server, Azure Blob Storage (with immutable WORM), Azure Key Vault, and Azure Document Intelligence (or local `pdfjs-dist` worker) approved as target production services? | Cloud Architect / DevSecOps Lead | Shapes `D08` ingestion pipeline, `D14` cloud architecture, and S3 Dependency Admission (`Section 7`) | Before Stage S2 D08/D14 | Inferred target (`Microsoft Azure`), vendor SKU unconfirmed |
| **OQ-07** | **Public Truthfulness Downgrade Timeline:** Approving downgrade of misleading `Available` landing cards (`SOC 2`, `GDPR`, `NIST CSF 2.0`, `DPDP`) and removing synthetic `ACTIVE` claims in `MASTER_FRAMEWORK_REGISTRY` (`HITRUST`, `COBIT`, `CIS`, etc.)? | CISO & Product Owner | Eliminates active misrepresentation & audit claim findings | Immediate / S3 P0 | Flagged in `D02` & `D21` |

---

## 2. Recorded Stage S1 Assumptions

| ID | Assumption | Owner | Verification Needed In |
|---|---|---|---|
| **ASM-01** | Production deployment targets Microsoft Azure PaaS (`Azure Database for PostgreSQL Flexible Server`, `Azure Blob Storage`, `Azure Key Vault`, `Azure Container Apps` / App Service), given `AzureKeyVaultProviderContract.ts` and directive context — even though zero `.bicep`/`.tf`/`Dockerfile` exist in the live repo yet. | Cloud Architect | S2 (`D14` Cloud Architecture) |
| **ASM-02** | `server/services/controlMapping/` (UCME `cm_*` tables + 12-state import workflow) is the architectural baseline to extend onto PostgreSQL rather than building yet another mapping engine. | Principal Architect | S2 (`D05`–`D08`) |
| **ASM-03** | Client-watermarked PDFs present in `C:\Users\karthikeyan.j\Downloads` (outside workspace/uploads) must **never** be read, hashed into product knowledge, or processed in any pipeline. | Legal & Security Owner | All Stages (`S1`–`S4+`) |
| **ASM-04** | Existing `120` repository test suites represent historical coverage (`docs/compliance-frameworks/EXISTING_CAPABILITY_MATRIX.md`) and will be baseline-reverified only when S3 isolated-worktree execution begins. | QE Lead | S3 Entry |
