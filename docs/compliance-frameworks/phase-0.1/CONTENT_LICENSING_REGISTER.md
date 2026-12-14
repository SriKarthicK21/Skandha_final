# PHASE 0.1 — CONTENT LICENSING REGISTER & HARD TECHNICAL ENFORCEMENT

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Primary Finding Remediated:** `CF-F-02`
- **Status:** ENFORCED IN ISOLATED WORKTREE; `PCI_DSS_V4_0_1` & `CIS_CONTROLS_V8` = `BLOCKED_ON_LICENSED_SOURCE`; `HIPAA_SECURITY_PRIVACY` & `NIST_SP_800_53_R5` = `LEGAL_REVIEW_REQUIRED` (no `COMMERCIAL_SAAS` commercial activation)

---

## 1. Content Licensing Matrix

| Framework Code | Legal / Source Classification | Current `licenceStatus` | `permittedUses` Currently Active | Blocked Actions | Authority & Target Resolution Path |
|---|---|---|---|---|---|
| `PCI_DSS_V4_0_1` (aliases: `PCI_DSS_V4_0`, `fw-pci-dss-v4`) | Proprietary standard — Copyright © PCI Security Standards Council, LLC | `BLOCKED_ON_LICENSED_SOURCE` | `[]` (none) | `IMPORT`, `STORE`, `TENANT_DISPLAY`, `AI_RETRIEVAL`, `REDISTRIBUTE`, `MODIFY`, `COMMERCIAL_SAAS` | Obtain PCI SSC commercial licence agreement OR implement customer-supplied authorized standard workflow after Legal confirmation |
| `CIS_CONTROLS_V8` (target v8.1; alias: `CIS_V8`) | Proprietary copyright — Center for Internet Security, Inc. (public free download excludes commercial SaaS redistribution) | `BLOCKED_ON_LICENSED_SOURCE` | `[]` (none) | `IMPORT`, `STORE`, `TENANT_DISPLAY`, `AI_RETRIEVAL`, `REDISTRIBUTE`, `MODIFY`, `COMMERCIAL_SAAS` | Execute commercial CIS SaaS licence agreement & record signed approval in Legal confirmation gate |
| `HIPAA_SECURITY_PRIVACY` | 45 CFR Parts 160 & 164 (U.S. Federal Regulation; U.S. Gov work generally 17 U.S.C. § 105 public domain in U.S.) | `LEGAL_REVIEW_REQUIRED` | `['STORE', 'MODIFY']` (internal staging only) | `IMPORT` (pending authorized sprint), `TENANT_DISPLAY`, `AI_RETRIEVAL`, `COMMERCIAL_SAAS` | Legal confirmation of official eCFR/HHS XML fetch + Sprint 1 authorized ingestion |
| `NIST_SP_800_53_R5` | NIST Special Publication 800-53 Rev. 5 / OSCAL (U.S. Gov work generally 17 U.S.C. § 105 public domain) | `LEGAL_REVIEW_REQUIRED` | `['STORE', 'MODIFY']` (internal staging only) | `IMPORT` (pending authorized sprint), `TENANT_DISPLAY`, `AI_RETRIEVAL`, `COMMERCIAL_SAAS` | Legal confirmation of official NIST CSRC/OSCAL JSON+SHA256 fetch + Sprint 3 authorized ingestion |

> [!NOTE]
> Unmodified third-owner files `src/data/iso27001_2022_masterControls.ts` (104 items), `src/data/iso27701MasterData.ts` (51 items), and `src/data/iso42001MasterData.ts` (65 items) remain **out of write scope** in Phase 0.1 and are tracked via Legal Review / Change Requests (ISO/IEC proprietary copyright verification).

---

## 2. Bundled Proprietary Statement Removal Verified

1. **`src/data/frameworkRequirementsMasterData.ts` (isolated worktree):**
   - Sanitized section descriptions (`sec-pci-req1`, `sec-pci-req3`, `sec-pci-req6`, `sec-pci-req8`, `sec-pci-req10`, `sec-pci-req12`) to structural index placeholders noting `BLOCKED_ON_LICENSED_SOURCE`.
   - Stripped PCI DSS v4.0.1 requirement descriptions from `req-pci-8-4-2` and `req-pci-3-4-1`, replacing them with non-normative structural references and setting `provenance: 'UNKNOWN'`, `mappingConfidence: 'REQUIRES_REVIEW'`, and `applicabilityScope: 'BLOCKED_ON_LICENSED_SOURCE'`.
2. **`src/services/grc/FrameworkLibrary.ts` (isolated worktree):**
   - Set `fw-pci-dss-v4` (`PCI_DSS_V4_0`) `activeVersion: false`, `totalRequirementsCount: 0`, and replaced the `PCI-DSS-3.5` normative statement (`statement` / `auditGuidance`) with `BLOCKED_ON_LICENSED_SOURCE`.
3. **`server/services/regulatory/FrameworkFactoryEngine.ts` (isolated worktree):**
   - Removed the hardcoded PCI DSS v4.0.1 / `Req 8.4.2` recommendation snippet from `queryCopilot`.

---

## 3. Hard Runtime & API Enforcement

| Surface | Gate Location | Enforcement Action | HTTP / Error Behavior |
|---|---|---|---|
| Importer Pipeline | `FrameworkFactoryEngine.submitIngestionJob` & `POST /api/v1/frameworks/import` | `assertLicencePermitsAction(frameworkCode, 'IMPORT')` | Throws `LICENCE_BLOCKED`; HTTP `403` (`code: 'BLOCKED_ON_LICENSED_SOURCE'`) |
| Tenant Requirement View | `FrameworkFactoryEngine.getFrameworkRequirements`, `GET /api/v1/frameworks/:id/requirements`, `GET /api/grc/frameworks/:code`, `GET /api/grc/frameworks/:code/requirements` | `assertLicencePermitsAction(code, 'TENANT_DISPLAY')` | Returns `[]` internally; HTTP `403` (`code: 'BLOCKED_ON_LICENSED_SOURCE'`) on all HTTP routes |
| AI Copilot / RAG Retrieval | `FrameworkFactoryEngine.queryCopilot` & `POST /api/v1/frameworks/ai-copilot` | `assertLicencePermitsAction(code, 'AI_RETRIEVAL')` | Throws `LICENCE_BLOCKED`; HTTP `403` |
| Framework Assessment / Activation | `FrameworkFactoryEngine.assessFrameworkGaps` & `POST /api/v1/frameworks/:id/assess` | `assertFrameworkActivatable(frameworkCode, tenantId)` | HTTP `403` even when `EntitlementPort` / caller passes `ENTERPRISE` tier |
