# SKANDA ENTERPRISE GRC — UNIFIED FRAMEWORK ENGINE DESIGN

**Document ID:** `SKD-CF-P04-014`  
**Directive Status:** **`PROPOSED`** (`MODE D` Architectural Blueprint; Content Sprints `NOT_STARTED` / `NOT_AUTHORIZED`)  
**Highest Existing Repository ADR Reference:** `ADR-010` -> Complementary ADRs `ADR-011`..`ADR-015`

---

## 1. Architectural Mandate & Reuse Principles

This blueprint defines a single unified, fail-closed Enterprise Regulatory Compliance Framework Engine integrating all target and future frameworks (**HIPAA 45 CFR Parts 160 & 164**, **PCI DSS v4.0.1**, **NIST SP 800-53 Rev. 5 Release 5.2.0 / 800-53A / 800-53B**, **CIS Controls v8.1 IG1–IG3**, **ISO/IEC 27001:2022**, **ISO/IEC 27701:2025**, **ISO/IEC 42001:2023**, and **India DPDP Act / DPDP Rules 2025 (`G.S.R. 846(E)`)**) atop SKANDA's existing verified core engines rather than creating duplicate silos:

1. **Authoritative Control & Crosswalk Backbone:** Reuse UCME (`cm_*` relational schema in migrations `013`–`016`, deterministic `readinessEngine.ts`, four-eyes `MappingValidationStatus`: `PROPOSED` -> `UNDER_REVIEW` -> `VALIDATED` with `approverId !== proposerId` and `STALE` invalidation).
2. **Governance Gatekeeper:** `AuthoritativeFrameworkRegistry` owns versioned release lifecycles, licence clearances, provenance hashes, and capability manifests (`/api/v1/frameworks/capabilities`).
3. **Policy & Evidence Fabric:** Reuse `PolicyGovernanceEngine.ts`, `SecureEvidencePipelineService.ts` + mandatory `RegulatedDataScreener` pre-persistence quarantine hook, and `CryptographicWormLedger.ts` for tamper-evident audit trails.
4. **Live Telemetry Segregation:** Separate simulated connectors (`TelemetryConnectors.ts` metrics labelled `SIMULATED`) from authenticated continuous-monitoring feeds (`LiveMonitoringPipeline.ts`, `GitHubMonitoringConnector.ts`) before contributing to `ContinuousAssurance` readiness percentages.

---

## 2. Two-Tier Global-vs-Tenant Data & Execution Architecture

```text
+------------------------------------------------------------------------------+
|  TIER 1: GLOBAL AUTHORITATIVE CATALOG LAYER (Platform Admin, Read-Only App) |
|  - RegistryEntry (releaseLifecycle, licenceStatus, 12-condition gate)       |
|  - FrameworkVersion (immutable edition: e.g., SP 800-53 r5.2.0, DPDP 2025)   |
|  - SourceArtifactProvenance (officialUrl, tlsVerified, sourceSha256)         |
|  - AuthoritativeRequirement / Safeguard (provenance + licenceClass)          |
|  - PlatformCuratedMapping (four-eyes VALIDATED -> UCF CanonicalControl)      |
+--------------------------------------+---------------------------------------+
                                       | Capability Gate + Tenant Activation Check
                                       v
+------------------------------------------------------------------------------+
|  TIER 2: TENANT OPERATIONAL EXECUTION LAYER (Strict tenant_id Isolation)     |
|  - TenantFrameworkActivation (NEW gated strictly; pre-existing flagged/ro)   |
|  - FrameworkExtensionPack (Domain-Specific State Machines — see §3)          |
|  - ApplicabilityScopingDecision (ePHI/CDE/FIPS-199 Impact/CIS IG1-IG3)       |
|  - ControlAssessment (separate implementationStatus + effectivenessStatus)   |
|  - ScreenedEvidenceVault (RegulatedDataScreener -> Quarantine / WORM Hash)   |
|  - CAPA / Findings / ContinuousTelemetry / AuditorCleanRoomExport           |
+------------------------------------------------------------------------------+
```

---

## 3. Unified Lifecycle, Licence & Crosswalk Vocabulary Preservation

Zero existing vocabularies are renamed; `AuthoritativeFrameworkRegistry` preserves bidirectional crosswalks recorded in `FRAMEWORK_ARCHITECTURE_ASSESSMENT.md:48-70`:
- **Public UI Visibility:** Strictly derived (`AVAILABLE` only when `PRODUCTION_AVAILABLE` + `PUBLIC_DOMAIN`/`LICENSE_ACQUIRED`; otherwise `IN_DEVELOPMENT`, `BLOCKED`, or `PLANNED`). `AVAILABLE_FOR_PREVIEW` remains suppressed unless explicitly authorized under `CF-DEC-03`.
- **AI Traceability Ceiling:** AI suggestions remain capped at UCME `PROPOSED` / PPG `SUGGESTED` (`AI_RECOMMENDED`) until independent human SME four-eyes sign-off (`CF-DEC-14`) upgrades them to `VALIDATED` (`HUMAN_VALIDATED`).

---

## 4. Domain-Specific Extension Packs (Sprint Modules — Blocked Pending Decisions)

All frameworks share core UCME requirements/controls/evidence/CAPA primitives while mounting domain-specific evaluators:

| Framework Pack | Authoritative Target Edition | Domain-Specific Engine Workflows Required | Blocking Human Decisions |
| :--- | :--- | :--- | :--- |
| **HIPAA Pack** (`Sprint 1`) | 45 CFR Parts 160 & 164 (eCFR/HHS) | Required vs Addressable safeguard compensating-control justification; Risk Analysis (`§164.308(a)(1)`); BAA register; Breach Notification 60-day clock (`§164.404-408`); PHI/ePHI quarantine screening | `CF-DEC-04`, `CF-DEC-07`, `CF-DEC-08`, `CF-DEC-14` |
| **NIST SP 800-53 Pack** (`Sprint 2`) | Rev. 5 Release `5.2.0` OSCAL (`800-53A`/`53B`) | Official NIST OSCAL JSON importer + SHA-256 verification; FIPS 199 / SP 800-60 categorization (`Low`/`Mod`/`High`); Overlay & Parameter (`ODP`) instantiation; POA&M + ATO package | `CF-DEC-04`, `CF-DEC-07`, `CF-DEC-14` |
| **PCI DSS Pack** (`Sprint 3`) | PCI DSS v4.0.1 (`BYOL` / PCI SSC Licence) | CDE asset & cardholder data flow scoping/segmentation; SAQ type selector (`A`/`A-EP`/`D`); Customized Approach Objective matrix; 12-month ROC / AOC cadence + quarterly ASV tracker | `CF-DEC-04`, `CF-DEC-05`, `CF-DEC-08` |
| **CIS Controls Pack** (`Sprint 4`) | CIS Controls v8.1 (`Commercial` / `BYOL`) | Asset-class Safeguard applicability across **IG1 / IG2 / IG3** profiles; automated telemetry signal bindings per Safeguard (real feeds only) | `CF-DEC-04`, `CF-DEC-05`, `CF-DEC-12` |
| **Future Regulatory Alignment** (`Backlog`) | ISO/IEC `27701:2025` PIMS & India DPDP Rules `2025` (`G.S.R. 846(E)`) | Standalone ISO 27701:2025 PIMS transition (decoupling from 2019 27001/27002 binding); DPDP Consent Manager (Nov 2026) & Fiduciary obligations (May 2027) | Legal clearance (`CF-DEC-04`) |

---

## 5. Rollout Prerequisites Before Framework Sprint 1 Can Start

1. **P0 Security Gates:** `AIG-DEC-007` merged across repo; `CF-DEC-08` upload screening & quarantine operational.
2. **Governance Gates:** `REPO-BLOCKER-01` branch isolation established; `CF-DEC-07` assigns non-colliding migration prefixes `017+`.
3. **Runtime & CI:** `CF-DEC-11` pins Node `22 LTS` + activates `validateRuntimeEnv.cjs` & `checkMigrationAllocation.cjs --strict-sequence`.
4. **Sourcing & SMEs:** `CF-DEC-04` clears HHS eCFR & NIST OSCAL ingestion; `CF-DEC-14` names SME validators.
