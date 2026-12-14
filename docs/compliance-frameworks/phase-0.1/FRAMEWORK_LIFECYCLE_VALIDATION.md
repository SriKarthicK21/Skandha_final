# PHASE 0.1 — AUTHORITATIVE FRAMEWORK LIFECYCLE & CAPABILITY VALIDATION

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Verification Scope:** Isolated Change Boundary (`scratch/cf-phase-0-1-worktree/`)
- **Primary Findings Remediated:** `CF-F-01`, `CF-F-04`
- **Status:** IMPLEMENTED IN ISOLATED WORKTREE (Awaiting human authorization & `AIG-DEC-007` before merge/release)

---

## 1. Root Cause Corrected

Previously, `src/data/frameworkMasterCatalogData.ts` declared `HIPAA_SECURITY_PRIVACY`, `PCI_DSS_V4_0_1`, `NIST_SP_800_53_R5`, and `CIS_CONTROLS_V8` with:
- `status: 'ACTIVE'`
- `verificationStatus: 'APPLICABILITY_VERIFIED'`
- `maturityLevel: 'LEVEL_5_CONTINUOUSLY_ASSURED'` or `'LEVEL_6_PRODUCTION_VERIFIED'`
- Placeholder SHA-256 hex literals (`a0b1c2...`, `5e4d3c...`, `8f7e6d...`, `1234567890abcdef...`)
- Hardcoded fabricated coverage percentages (`88.0%–94.8%`)

Meanwhile, `server/services/regulatory/FrameworkFactoryEngine.ts` and `server/frameworkFactoryRoutes.ts` trusted those static values without an authoritative lifecycle registry or capability enforcement gate.

---

## 2. Authoritative Capability & Lifecycle Model

Implemented in [AuthoritativeFrameworkRegistry.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/server/services/regulatory/AuthoritativeFrameworkRegistry.ts):

### 2.1 Four-Boolean Capability Decomposition & 11-Stage Lifecycle
Each registered framework carries an explicit `FrameworkReleaseLifecycle` (`DISCOVERED`, `IN_DEVELOPMENT`, `CONTENT_INGESTION_PENDING`, `CONTENT_VALIDATION_PENDING`, `IMPLEMENTATION_COMPLETE`, `QA_VERIFIED`, `SECURITY_VERIFIED`, `RELEASE_APPROVED`, `PRODUCTION_AVAILABLE`, `BLOCKED`, `DEPRECATED`) paired with four separated `CapabilityFlags`:
- `listed`
- `contentAvailable`
- `assessmentSupported`
- `fullyImplemented`

### 2.2 Server-Derived Public Status (`derivePublicStatus`)
Public status (`AVAILABLE | IN_DEVELOPMENT | BLOCKED | PLANNED`) is derived dynamically on the backend and is **never** trusted from a manually edited UI or static catalog field:
- `BLOCKED` if `releaseLifecycle === 'BLOCKED'` or `licenceStatus === 'BLOCKED_ON_LICENSED_SOURCE'`
- `AVAILABLE` **only** when `releaseLifecycle === 'PRODUCTION_AVAILABLE'`, `capabilityFlags.fullyImplemented === true`, `'COMMERCIAL_SAAS'` is in `permittedUses`, AND all 12 `verifyReleaseReadinessConditions(entry)` checks pass with role segregation
- `PLANNED` if `releaseLifecycle === 'DISCOVERED'`
- `IN_DEVELOPMENT` otherwise

| Framework Code | Registry `releaseLifecycle` | `licenceStatus` | Derived `publicStatus` | `assuranceLevel` | `capabilityFlags` (`listed/content/assess/full`) |
|---|---|---|---|---|---|
| `HIPAA_SECURITY_PRIVACY` | `CONTENT_INGESTION_PENDING` | `LEGAL_REVIEW_REQUIRED` | `IN_DEVELOPMENT` | `LEVEL_0_CATALOG_ONLY` | `true / false / false / false` |
| `NIST_SP_800_53_R5` | `CONTENT_INGESTION_PENDING` | `LEGAL_REVIEW_REQUIRED` | `IN_DEVELOPMENT` | `LEVEL_0_CATALOG_ONLY` | `true / false / false / false` |
| `PCI_DSS_V4_0_1` | `BLOCKED` | `BLOCKED_ON_LICENSED_SOURCE` | `BLOCKED` | `LEVEL_0_CATALOG_ONLY` | `true / false / false / false` |
| `CIS_CONTROLS_V8` | `BLOCKED` | `BLOCKED_ON_LICENSED_SOURCE` | `BLOCKED` | `LEVEL_0_CATALOG_ONLY` | `true / false / false / false` |

---

## 3. Static Catalog Corrections Applied (Isolated Worktree)

- **Type Safety ([frameworkFactoryTypes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/src/types/frameworkFactoryTypes.ts#L114-L122)):** Widened `FrameworkRecord.sourceHash` to `string | null` and added optional `publicStatus` and `sourceIntegrityStatus`.
- **Catalog Records ([frameworkMasterCatalogData.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/src/data/frameworkMasterCatalogData.ts)):** Set all four target frameworks (`NIST_SP_800_53_R5`, `CIS_CONTROLS_V8`, `PCI_DSS_V4_0_1`, `HIPAA_SECURITY_PRIVACY`) to `status: 'SOURCE_UNAVAILABLE'`, `verificationStatus: 'SOURCE_NOT_VERIFIED'`, `maturityLevel: 'LEVEL_0_CATALOG_ONLY'`, `sourceHash: null`, `retrievedAt: 'NOT_RETRIEVED'`, `verifiedAt: 'NOT_VERIFIED'`, `totalRequirementsCount: 0`, `mappedControlsCount: 0`, `automatedChecksCount: 0`, `evidenceCoveragePercent: 0`, `automationCoveragePercent: 0`, `assuranceCoveragePercent: 0`.
- **Fail-Fast Static Validation:** `AuthoritativeFrameworkRegistry.assertNoFalseStaticDeclarations(...)` + `FrameworkFactoryEngine.verifyStaticRegistryIntegrity()` rejects any catalog entry asserting `status: 'ACTIVE'` without `publicStatus === 'AVAILABLE'`, unearned `LEVEL_5`/`LEVEL_6` assurance, or known placeholder SHA-256 hashes (`isPlaceholderSha256`).

---

## 4. 12-Condition Release Governance & Role Segregation

Enforced via `verifyReleaseReadinessConditions(entry)` and `transitionLifecycle(...)`:
1. `1_ENGINEERING_COMPLETION` (`engineeringCompleteRef`)
2. `2_SME_CONTENT_VALIDATION` (`regulatoryContentSmeRef`)
3. `3_SECURITY_VERIFICATION` (`securityVerifiedRef`)
4. `4_QA_APPROVAL` (`qaApprovedRef`)
5. `5_BUSINESS_APPROVAL` (`businessApprovedRef`)
6. `6_HUMAN_PRODUCTION_RELEASE_APPROVAL` (`productionReleaseApprovedRef`)
7. `7_LICENCE_CLEARANCE` (`legalLicenceCleared`)
8. `8_SOURCE_PROVENANCE_AND_RECONCILIATION` (`sourceReconciled` + non-null `importedArtifactSha256`)
9. `9_TENANT_ISOLATION_VERIFIED` (`tenantIsolationVerified`)
10. `10_SHARED_RBAC_CONTAINMENT_AIG_DEC_007` (`rbacContainmentVerified`)
11. `11_REGRESSION_SUITE_GREEN` (`regressionPassed`)
12. `12_PRODUCTION_BUILD_VERIFIED` (`productionBuildVerified`)
13. `12B_SEGREGATION_OF_DUTIES_RELEASE_VS_ENGINEERING` (rejects self-approval where `productionReleaseApprovedRef === engineeringCompleteRef`)

---

## 5. Backend Route Enforcement

- `FrameworkFactoryEngine.assessFrameworkGaps` calls `authoritativeFrameworkRegistry.assertFrameworkActivatable(frameworkCode, tenantId)` before assessing any framework; `POST /api/v1/frameworks/:id/assess` and `GET /api/v1/frameworks/:id/assurance` propagate HTTP `403` (`FRAMEWORK_NOT_RELEASED` / `BLOCKED_ON_LICENSED_SOURCE`) even for `ENTERPRISE`-tier callers.
- `GET /api/v1/frameworks/registry/public-snapshot` exposes authoritative `exportPublicStatusManifest()` + static integrity status.
- `GET /api/v1/frameworks/:id/governance` exposes per-framework lifecycle, licence state, and unmet release conditions.
- **Read-Only Existing DB Activation Audit Query (Not Executed on Authoritative DB):** Provided in `AuthoritativeFrameworkRegistry.getReadOnlyActivationAuditQuerySpec()` (non-PII aggregate query over `cm_applicability_decisions`) for authorized owner execution.
