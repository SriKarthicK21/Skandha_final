# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### POLICY–PROCEDURE RELATIONSHIP INTELLIGENCE REPORT (WS-05)

**Document Reference:** SKANDA-PPG-REL-003  
**Workstream:** WS-05 (Policy–Procedure Relationship Intelligence & Drift Analysis)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  
**Evaluation Status:** **MET** (Relationship Entities & Outdated Detections VERIFIED)  

---

## 1. PERSISTED RELATIONSHIP DATA MODEL

In accordance with Section 4 (WS-05.1), relationships between policies and procedures are first-class, tenant-scoped entities managed by `PolicyGovernanceEngine.ts`:

```typescript
export interface PolicyProcedureRelationship {
  id: string;                                                        // REL-{policyCode}-{procedureCode}-{timestamp}
  tenantId: string;                                                  // Scoped multi-tenant boundary
  policyId: string;                                                  // Parent policy UUID
  policyCode: string;                                                // e.g. "POL-AC-01"
  policyVersion: string;                                             // Version bound at relationship creation (e.g. "1.0.0")
  policyHash: string;                                                // SHA-256 digest of policy version
  procedureId: string;                                               // Child procedure UUID
  procedureCode: string;                                             // e.g. "SOP-IAM-01"
  procedureVersion: string;                                          // Active procedure version
  procedureHash: string;                                             // SHA-256 digest of procedure version
  relationshipType: 'IMPLEMENTS_POLICY' | 'SUPPORTING_SOP' | 'SUB_PROCEDURE';
  status: 'CURRENT' | 'OUTDATED' | 'IMPACTED_BY_POLICY_CHANGE' | 'ORPHAN';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
```

---

## 2. DETERMINISTIC DETECTION ENGINES

In accordance with WS-05.2:
The engine provides four deterministic inspection algorithms to ensure operational coherence across documentation:

### 2.1 Policies Without Supporting Procedures
Identifies high-priority governance policies (`type === 'POLICY'`) that lack an operational implementation procedure.
- **Method:** `policyGovernanceEngine.detectPoliciesWithoutProcedure(tenantId)`
- **Formula:** $\text{PoliciesWithoutProcedure} = \{ p \in \text{Policies} \mid \nexists r \in \text{Relationships} : r.\text{policyId} = p.\text{id} \}$

### 2.2 Orphan Procedures
Identifies procedures (`type === 'PROCEDURE'` or `'SOP'`) that operate in a vacuum without binding to an approved policy mandate.
- **Method:** `policyGovernanceEngine.detectOrphanProcedures(tenantId)`
- **Formula:** $\text{OrphanProcedures} = \{ s \in \text{Procedures} \mid \nexists r \in \text{Relationships} : r.\text{procedureId} = s.\text{id} \}$

### 2.3 Outdated Procedures (Policy Version Drift)
Detects procedures whose parent policy has evolved to a new version or modified its cryptographic content hash since the relationship was established.
- **Method:** `policyGovernanceEngine.detectOutdatedProcedures(tenantId)`
- **Detection Logic:** A relationship is flagged as `OUTDATED` whenever:
  $$\text{parentPolicy}.\text{currentVersion} \neq r.\text{policyVersion} \quad \lor \quad \text{parentPolicy}.\text{sha256Digest} \neq r.\text{policyHash}$$
- **Verification Evidence:** Executed in `tests/policy-procedure-completion.test.ts` (Test 5). Bumping `POL-AC-PPG3-01` from version `1.0.0` to `1.1.0` immediately triggered an `OUTDATED` finding for child procedure `SOP-IAM-PPG3-01`.

---

## 3. HEURISTIC CONTRADICTION DETECTION

In accordance with WS-05.2:
In addition to deterministic version tracking, `detectPolicyVsProcedureContradiction()` evaluates semantic alignment between parent policy mandates and child procedure steps.
- **Contradiction Condition:** Policy specifies imperative mandates (`mandatory`, `shall`, `100%`) while procedure specifies discretionary loopholes (`optional`, `discretionary`, `may bypass`).
- **Seeded Defect Corpus:**
  - *Policy:* "Multi-factor authentication (MFA) shall be mandatory for all remote access."
  - *Procedure:* "MFA enrollment is optional for contractor accounts."
  - *Result:* Emits `DocumentConflictRecord` with `severity: 'CRITICAL'`, `conflictType: 'POLICY_VS_PROCEDURE'`, and assigns resolution to the GRC Lead.

---

## 4. DOCUMENTED COVERAGE INDICATORS

In accordance with WS-05.3:
Coverage metrics are computed with explicit mathematical formulas and strictly labeled **Documented Coverage** (never presented as control compliance or operational effectiveness):

$$\text{Procedure Coverage Rate} = \left( \frac{\text{Policies With Linked Procedure}}{\text{Total Policies}} \right) \times 100\%$$

$$\text{Documented Coverage Ratio} = \frac{2 \times \text{Policies With Linked Procedure}}{\text{Total Policies} + \text{Total Procedures}}$$

- **Integrity Guarantee:** The presence of a policy or procedure document provides proof of formalization, not control effectiveness. Control effectiveness requires verified telemetry evidence and operational testing.
