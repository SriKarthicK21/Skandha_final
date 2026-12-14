# Control Mapping Engine — Content Provenance and Licence Register

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Status | **Open item for the business owner.** This document records facts found in the repository and items that require confirmation. It is **not legal advice**, and no licensing decision is made here. |
| Rule applied | Where a licence is not recorded, the library may store requirement identifiers, hierarchy and SKANDA-authored paraphrases only — never standard text. |

## 1. What the repository currently stores

| Location | Content | Licence basis recorded? |
|---|---|---|
| `server/db/migrations/009_…sql:34` | `requirement_title VARCHAR(256) NOT NULL` on every mapping row | **No** |
| `CrossFrameworkComplianceEngine.ts:726-1035` | `requirementTitle: 'Access Control'` (A.5.15) and similar short titles; `sourceReference: 'ISO/IEC 27001:2022 Annex A Control 5.15'` | **No** |
| `CrossFrameworkComplianceEngine.ts:1042-1250` | Evidence titles, e.g. Okta MFA configuration summaries | Not applicable (SKANDA-authored, but unlabelled) |
| `src/data/frameworkMappingData.ts:90-213` | Framework names, authorities, edition labels and hand-typed "control counts" | **No** |
| `docs/iso42001/*`, `docs/*dpdp*` | Narrative documents | Not assessed |

No file in the repository records a publisher licence, an import date, an importer, a checksum or a permitted-use scope for any framework.

## 2. Register

Every row below is **Needs verification** until the owner records the licence basis and edition against the official publication. Rights summaries are stated at the level of "known to require care"; they are not a legal opinion.

| Framework | Version / edition in repository | Claimed in repo | Rights position (needs verification) | Permitted storage today | Status |
|---|---|---|---|---|---|
| ISO/IEC 27001 | "2022 Edition"; 93 Annex A controls, 4 themes | `frameworkMappingData.ts:99` | ISO standards are sold; text is copyrighted | Identifiers (`4.1`, `A.5.15`), hierarchy, SKANDA paraphrase only | **Needs verification** — no licence record |
| ISO/IEC 27002 | not present as a library | — | Guidance standard, copyrighted | Not stored | **Not implemented** |
| ISO/IEC 27701 | not present | — | Copyrighted; 2019 extension model vs 2025 standalone edition **must not be conflated** | Not stored | **Needs verification** |
| ISO/IEC 42001 | "2023", 38 Annex A controls claimed | `frameworkMappingData.ts:175` | Copyrighted | Identifiers + paraphrase | **Needs verification** |
| ISO 22301 / ISO 31000 | not present | — | Copyrighted; 31000 is guidance, not certifiable | Not stored | **Not implemented** |
| SOC 2 (AICPA TSC) | "TSC 2017 / 2022", "64 controls" | `frameworkMappingData.ts:118` | AICPA terms apply; SOC 2 has criteria and points of focus, not a "control count" | Identifiers (`CC6.1`) + paraphrase; **remove the 64-control claim** | **Needs verification** |
| NIST CSF | "2.0 (2024)", "106 controls" | `frameworkMappingData.ts:137` | NIST publications are generally reusable but terms must be verified | Identifiers + paraphrase; relabel 106 as **subcategories** | **Needs verification** |
| NIST AI RMF | not present | — | As above | Not stored | **Not implemented** |
| CIS Controls | not present | — | CIS licensing terms apply | Not stored | **Not implemented** |
| PCI DSS | "v4.0.1", "78 controls" | `frameworkMappingData.ts:194` | PCI SSC terms apply; the standard is structured as 12 principal requirements with sub-requirements | Not stored beyond the label; **78 is unverified** | **Needs verification** |
| COBIT 2019 | not present | — | ISACA terms apply | Not stored | **Not implemented** |
| GDPR | not present as a library | — | Public law; requires an accurate consolidated version | Obligation identifiers + paraphrase, marked advisory | **Needs verification** |
| India DPDP Act 2023 (+ Rules) | "42 controls" | `frameworkMappingData.ts:213` | Public law; **Rules notification status and phase-in dates must be verified** | Obligation identifiers + paraphrase; **"42 controls" must be removed** (a statute has obligations, not controls) | **Needs verification** |
| MAS TRM | "January 2021", "94 controls" | `frameworkMappingData.ts:156` | MAS notices/guidelines terms apply | Identifiers + paraphrase | **Needs verification** |

## 3. Library count-integrity expectations

These are the counts the import pipeline must reconcile against a **source of record**, not against this document. Each mismatch blocks activation until explained.

| Library | Expected shape (per the mandate; verify against the official publication) | Count in repository today |
|---|---|---|
| ISO 27001:2022 Annex A | 93 controls in 4 themes (37 organizational, 8 people, 14 physical, 34 technological) | 93 claimed (`frameworkMappingData.ts:99`), no library stored |
| ISO 42001:2023 Annex A | 38 controls across 9 objective groups | 38 claimed, no library stored |
| ISO 27701:2019 Annex | 31 controller + 18 processor controls | not present |
| NIST CSF 2.0 | 6 functions, 22 categories, 106 subcategories | 106 claimed as "controls" |
| CIS Controls v8 | 18 controls, 153 safeguards (record exact minor version) | not present |
| PCI DSS v4.0.1 | 12 principal requirements | 78 claimed as "controls" |

**Until an import pipeline exists with a recorded source, checksum and reviewer, none of these counts may be displayed as framework content.**

## 4. Required fields per import (design)

`framework`, `version_label`, `publisher`, `edition_date`, `licence_basis` (enum: `PUBLIC_LAW`, `PUBLIC_DOMAIN`, `LICENSED_BY_SKANDA`, `TENANT_IMPORTED`, `PARAPHRASE_ONLY`), `licence_document_ref`, `permitted_use_scope`, `import_date`, `imported_by`, `source_uri`, `checksum_sha256`, `reviewer`, `reviewed_at`.

A library version cannot become `ACTIVE` unless `licence_basis` is set and, for `TENANT_IMPORTED`, the tenant scope is recorded.

## 5. Bring-your-own-licence

A tenant that holds a licence may import its licensed text into a **tenant-scoped overlay** (`tenant_requirement_text`), visible only to that tenant, with the licence reference recorded. The global library never inherits that text. Removing the overlay must not alter any mapping, assessment or readiness figure, because calculations reference identifiers, not text.

## 6. Open items for the business owner

| ID | Item |
|---|---|
| L-1 | Confirm which publishers SKANDA holds licences for (none recorded today). |
| L-2 | Approve the `PARAPHRASE_ONLY` policy as the default until a licence exists. |
| L-3 | Approve removal of the unverified "control counts" for SOC 2, NIST CSF, PCI DSS, DPDP and MAS TRM from the client dataset. |
| L-4 | Confirm the DPDP Rules notification status and phase-in dates before any obligation text is stored. |
| L-5 | Confirm whether "SKANDA Certified Mapping Registry v2.4" is a real artefact. If it is not, its appearance in seeded records must be removed (it is an unsubstantiated certification claim). |
