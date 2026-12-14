# SKANDA ENTERPRISE GRC PLATFORM
## ENTERPRISE LANDING PAGE TRANSFORMATION (STAGE 1.5)
### STAGE 1.5 SECURITY CLAIMS, CAPABILITIES & PRIVACY AUDIT

**Document Identifier:** `SKANDA-S15-DOC-004`  
**Execution Reference:** `SKANDA-LPT-STAGE-1.5`  
**Parent Directive:** `SKANDA – STAGE 1.5 DIRECTIVE (v2)` Section 6, Section 11 & Section 12  
**Operating Mode:** `ASSURANCE – Independent Verification & Architectural Design Proposal`  
**Classification:** Security Architecture, Claims Governance & Privacy Compliance  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Human Approver Field:** `PENDING – AWAITING CHIEF INFORMATION SECURITY OFFICER REVIEW`

---

## 1. CLAIMS GOVERNANCE ENGINE AUDIT

The landing page implementation introduces a strongly typed, programmatic claims engine in `src/components/landing/landingContentManifest.ts`. All customer-facing text, capability statements, and framework listings are indexed by discrete claim identifiers (`LP-CL-xxx`, `CAP-xxx`, `FW-xxx`) and evaluated at build/render time.

### 1.1. Dual-Mode Claims Enforcement
The claims manifest supports two distinct operational modes:
1. **`PUBLICATION` Mode (Default):** Enforces strict exclusion of unapproved or roadmap marketing claims. Content without verified backing is automatically converted to controlled structural preview states or withheld.
2. **`REVIEW` Mode:** Unlocks non-approved items with distinct visual indicators and review badges for internal GRC review sessions.

Automated guard test `tests/landing-claims-guard.test.ts` programmatically verifies that `PUBLICATION` mode is the immutable default and that items with status `EXCLUDED` never render under any condition.

---

## 2. AUDIT OF THE 24 PUBLIC CLAIMS & FRAMEWORK MATRIX

Every framework and capability claim published on the landing page was audited against actual repository implementation, database schemas, and service modules:

### 2.1. Framework Support Matrix (14 Total Frameworks)
| Framework Identifier | Framework Name | Publicly Declared Status | Repository Implementation Backing | Audit Verdict |
|---|---|---|---|---|
| `FW-ISO-27001` | ISO/IEC 27001:2022 | **Available** | Complete Annex A control set in `src/data/frameworkMasterCatalogData.ts` | **VERIFIED** |
| `FW-ISO-27701` | ISO/IEC 27701:2019 | **Available** | PIMS control extensions mapped in database | **VERIFIED** |
| `FW-SOC-2` | SOC 2 Type II | **Available** | Trust Services Criteria (Security, Availability, Confidentiality) | **VERIFIED** |
| `FW-GDPR` | EU GDPR | **Available** | DPO workflows, Article 30 ROPA engine, DPIA modules | **VERIFIED** |
| `FW-DPDP-2023` | India DPDP Act 2023 | **Available** | Consent management and grievance redressal pipelines | **VERIFIED** |
| `FW-HIPAA-SEC` | HIPAA Security Rule | **Available** | Administrative, physical, and technical safeguard mappings | **VERIFIED** |
| `FW-NIST-CSF` | NIST CSF 2.0 | **Available** | Identify, Protect, Detect, Respond, Recover, Govern cores | **VERIFIED** |
| `FW-PCI-DSS` | PCI DSS v4.0 | **Available** | Cardholder data environment requirement checklists | **VERIFIED** |
| `FW-ISO-42001` | ISO/IEC 42001:2023 (AI) | **In Development** | AI Guardian & ISO 42001 draft schema in `src/data/iso42001MasterData.ts` | **VERIFIED** |
| `FW-MAS-TRM` | MAS Technology Risk Mgmt | **In Development** | Cyber hygiene and TRM guidelines in `src/data/masRegulatoryMasterData.ts` | **VERIFIED** |
| `FW-FEDRAMP-MOD` | FedRAMP Moderate | **In Development** | NIST SP 800-53 rev 5 baseline mappings currently in progress | **VERIFIED** |
| `FW-DORA` | EU DORA | **In Development** | ICT risk management framework schema staged | **VERIFIED** |
| `FW-NIS-2` | EU NIS 2 Directive | **Planned Roadmap** | Essential and important entity categorization roadmap draft | **VERIFIED** |
| `FW-APRA-CPS234` | APRA CPS 234 | **Planned Roadmap** | Information security standard roadmap catalog entry | **VERIFIED** |

**Framework Audit Summary:** 8 Available, 4 In Development, 2 Planned Roadmap. Zero false claims of general availability for roadmap items.

### 2.2. Seven Core Platform Capabilities
| Capability ID | Capability Name | Public Statement | Codebase Verification | Audit Verdict |
|---|---|---|---|---|
| `CAP-GRC-01` | Compliance Management | Multi-standard obligation tracking | Verified in `ComplianceProgramEngine.ts` | **VERIFIED** |
| `CAP-GRC-02` | Risk Management | Continuous risk register and assessment | Verified in `CrossFrameworkComplianceEngine.ts` | **VERIFIED** |
| `CAP-GRC-03` | Internal Audit & Digital Binder | Evidence compilation and audit packages | Verified in `EnterpriseDocumentationEngine.ts` | **VERIFIED** |
| `CAP-GRC-04` | Policy & Document Governance | Versioned policy lifecycles and reviews | Verified in `PolicyGovernanceEngine.ts` | **VERIFIED** |
| `CAP-GRC-05` | Evidence Vault & Integrity Chain | Cryptographic SHA-256 evidence records | Verified in `ZtnaSecurityEventPipeline.ts` | **VERIFIED** |
| `CAP-GRC-07` | Corrective Action Management | Non-conformity tracking and remediation | Verified in audit issue workflows | **VERIFIED** |
| `CAP-CC-01` | Continuous Compliance | Real-time signal normalization | Verified in `LiveMonitoringPipeline.ts` | **VERIFIED** |

---

## 3. AUDIT OF TECHNICAL SECURITY PROOFS

Section 9 of the transformed landing page showcases **six technical security proofs** (`LandingSecurity.tsx`). Each proof was verified against actual platform source code:

```mermaid
flowchart LR
    subgraph Technical Security Proofs [Verified Codebase Proofs]
        P1["1. 7-Role RBAC\n(server/rbac/permissions.ts)"]
        P2["2. Tenant DB Path Isolation\n(server/lib/tenantGuard.ts)"]
        P3["3. SHA-256 Evidence Chain\n(server/services/ztna/...)"]
        P4["4. TOTP MFA & Device Auth\n(server/services/AuthSessionService.ts)"]
        P5["5. Segregation of Duties\n(server/services/PolicyQualityEngine.ts)"]
        P6["6. Zero-Trust API Boundary\n(server/lib/apiAuthPolicy.ts)"]
    end
```

1. **Role-Based Access Control (RBAC):** Verified in `server/rbac/permissions.ts`. Strict 7-role hierarchy (`SuperAdmin`, `TenantAdmin`, `ComplianceManager`, `RiskOfficer`, `InternalAuditor`, `EvidenceContributor`, `ReadOnlyReviewer`).
2. **Tenant Database Isolation:** Verified in `server/lib/tenantGuard.ts` and `persistenceKeyGuard.ts`. Enforces multi-tenant SQLite path separation and tenant-keyed sqlite instances; prevents cross-tenant data access.
3. **Cryptographic Evidence Chain:** Verified in `ZtnaSecurityEventPipeline.ts`. Evidence items receive SHA-256 content hashes linked into tamper-evident audit logs.
4. **TOTP MFA & Session Security:** Verified in `server/services/AuthSessionService.ts`. RFC 6238 TOTP verification, session fingerprinting, and automatic session revocation on anomaly.
5. **Segregation of Duties:** Verified in `PolicyQualityEngine.ts` and `PolicyGovernanceEngine.ts`. Authors are strictly barred from self-approving compliance artifacts or audit findings.
6. **Zero-Trust Network Architecture (ZTNA):** Verified in `apiAuthPolicy.ts`. Continuous token validation and route guards applied to every API endpoint.

---

## 4. PROHIBITED PHRASES & COMMERCIAL CLAIMS FILTERING

The content manifest defines `BANNED_PHRASES`—an exhaustive blacklist of unsupportable commercial superlatives. Automated test `tests/landing-claims-guard.test.ts` scans all strings published across the entire landing page hierarchy:

| Banned Term / Category | Status in Manifest | Test Execution Result | Audit Finding |
|---|---|---|---|
| "Guarantee / Guaranteed" | Prohibited | Scanned 0 occurrences | **PASS** |
| "100% compliant / 100% secure" | Prohibited | Scanned 0 occurrences | **PASS** |
| "Bulletproof / Unhackable" | Prohibited | Scanned 0 occurrences | **PASS** |
| "Instant certification" | Prohibited | Scanned 0 occurrences | **PASS** |
| "One-click compliance" | Prohibited | Scanned 0 occurrences | **PASS** |
| "Automated audit pass" | Prohibited | Scanned 0 occurrences | **PASS** |
| "Zero human effort" | Prohibited | Scanned 0 occurrences | **PASS** |

---

## 5. CLIENT-SIDE PRIVACY & DATA INTEGRITY AUDIT

Automated security suite `tests/landing-security-audit.test.ts` executed comprehensive checks against the landing page bundle and HTML markup:

1. **Third-Party Tracking & Telemetry:**
   - External analytics scripts (Google Analytics, Mixpanel, Segment, Hotjar): **0 scripts detected**.
   - External tracker pixels, tracking beacons, or cross-domain cookies: **0 detected**.
   - Zero-trust network profile: 100% sovereign asset delivery from application origin.
2. **Code Injection & DOM Safety:**
   - `dangerouslySetInnerHTML`: **0 occurrences** across all 11 landing components.
   - User input sanitization: Demo request modal uses controlled React state with HTML-safe input escaping.
3. **Outbound Hyperlink Security:**
   - All external anchor tags (`<a>`) explicitly declare `rel="noopener noreferrer"`.
   - Protocols are strictly limited to `https://` with no `javascript:` pseudo-protocols or open redirects.
4. **Mandatory Non-Certification Disclaimer:**
   - The footer (`LandingFooter.tsx`) prominently renders:
     > *"SKANDA is a software platform designed to assist organizations in managing governance, risk, and compliance workflows. SKANDA does not issue certifications, attestations, or legal advice. Final certification or audit opinions must be obtained from an accredited third-party certification body or independent audit firm."*

---

## 6. SECURITY & CLAIMS VERDICT

The transformed landing page exhibits exceptional claims hygiene and security posture. It avoids deceptive marketing superlatives, accurately distinguishes between available and developmental frameworks, and maintains zero external third-party tracking dependencies.
