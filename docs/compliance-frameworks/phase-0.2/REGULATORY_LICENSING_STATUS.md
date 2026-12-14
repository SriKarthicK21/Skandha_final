# PHASE 0.2 — REGULATORY CONTENT LICENSING & SOURCE GOVERNANCE STATUS (§8)

- **Supersedes / Extends by Delta:** [CONTENT_LICENSING_REGISTER.md (Phase 0.1)](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/compliance-frameworks/phase-0.1/CONTENT_LICENSING_REGISTER.md) (`SHA-256: E8BFEFEB8349E2BCB6549C980212C37EB44E1F572A3D90D7D473EF8C6797BC2C`)
- **Invocation Legal Updates Supplied:** None (`LICENSING_STATUS` unchanged; blocked/unconfirmed frameworks remain restricted)

---

## 1. Source Governance Status Matrix

| Framework | Source Authority & Identifier | Legal / Licence Status | Hash / Retrieval State | Permitted Uses | Governance Disposition |
|---|---|---|---|---|---|
| `PCI_DSS_V4_0_1` | PCI SSC (`PCI DSS v4.0.1`) | `BLOCKED_ON_LICENSED_SOURCE` | `originalArtifactSha256: null`, `NOT_RETRIEVED` | `[]` | Hard technical `403` enforced across import, display, AI retrieval, & new activations (`UNIT-03/04`); bundled statements stripped. |
| `CIS_CONTROLS_V8` | Center for Internet Security (`v8.1` target) | `BLOCKED_ON_LICENSED_SOURCE` | `originalArtifactSha256: null`, `NOT_RETRIEVED` | `[]` | Hard technical `403` enforced; public free non-commercial licence excluded from commercial SaaS. |
| `HIPAA_SECURITY_PRIVACY` | U.S. HHS / eCFR (`45 CFR 160 & 164`) | `LEGAL_REVIEW_REQUIRED` | `originalArtifactSha256: null`, `NOT_RETRIEVED` | `['STORE', 'MODIFY']` (internal staging only) | Blocked from tenant assessment (`UNIT-04`) until Legal confirmation (`CF-DEC-05`) & authorized Sprint 1 ingestion. |
| `NIST_SP_800_53_R5` | NIST CSRC (`SP 800-53 Rev. 5 / OSCAL`) | `LEGAL_REVIEW_REQUIRED` | `originalArtifactSha256: null`, `NOT_RETRIEVED` | `['STORE', 'MODIFY']` (internal staging only) | Blocked from tenant assessment (`UNIT-04`) until Legal confirmation (`CF-DEC-05`) & authorized Sprint 3 ingestion. |

---

## 2. Five Content Author / Source Classes Maintained Separately

Every requirement, guidance item, and response in `AuthoritativeFrameworkRegistry.ts` & `frameworkFactoryTypes.ts` preserves explicit author/provenance attribution so texts are never conflated:
1. **Official Regulatory Text** (`OFFICIAL_STATUTORY` / `DIRECT_SOURCE`) — e.g. statutory statutes once fetched & SHA-256 verified.
2. **Standards Content** (`OFFICIAL_STANDARD` / `INDUSTRY_DE_FACTO` / commercial licence required for ISO/PCI/CIS).
3. **Skanda-Authored Guidance** (`SKANDA_AUTHORED_GUIDANCE` / `SKANDA_INTERPRETATION`) — internal implementation/evidence/test summaries authored by Skanda.
4. **Customer-Supplied Content** (`CUSTOMER_SUPPLIED_AUTHORIZED_SOURCE` / `isCustom: true`, tenant-isolated).
5. **AI-Generated Recommendations** (`SKANDA_RECOMMENDATION`) — explicitly tagged as non-normative recommendations, never presented as binding regulatory text, and blocked on `BLOCKED_ON_LICENSED_SOURCE` frameworks.

*(Unmodified ISO data files `src/data/iso27001_2022_masterControls.ts`, `iso27701MasterData.ts`, `iso42001MasterData.ts` remain `CR-P01-ISO-LEGAL-01` for Legal Counsel; zero licences purchased, terms accepted, or restricted files uploaded in Phase 0.2.)*
