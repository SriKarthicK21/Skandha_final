# SKANDA AI GUARDIAN — INCREMENT 4
## CRITICAL RBAC SECURITY CONTAINMENT (HR01)
### HR01 HUMAN DECISION HANDOFF BRIEF

**Document Identifier:** `SKD-AIG-HR01-DOC-005`  
**Execution Reference:** `SKANDA-AIG-SC01-HR01`  
**Parent Directive:** `SKANDA-AIG-SC01-HR01 (v2)` Section 10 & Section 11  
**Operating Mode:** `MODE D (Executive Handoff & Governance Brief – Read-Only)`  
**Target Decision Identifier:** `AIG-DEC-007` (dependent on `AIG-DEC-008`)  
**Target Stakeholders:** Executive Sponsor, Platform Engineering Owner, Chief Information Security Officer  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Execution Date:** `2026-11-25`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Decision Status:** `PENDING_HUMAN_DECISION`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. PURPOSE & FINAL DOCUMENT-ONLY PASS DECLARATION

This brief delivers the executive and technical handoff for the containment of Critical Finding **`P03-F-001`** (Permissive Unknown-Role Fallback) and High Finding **`P03-F-004`** (Role Fallback Asymmetry).

> [!IMPORTANT]
> **FINAL DOCUMENT-ONLY PASS DECLARATION (Section 0.5):**  
> This document marks the **final document-only governance pass** in this assurance chain. All technical scoping, call-site analysis, test planning, and hash baselines are fully established. No further AI document-only passes should be executed unless new empirical findings emerge or human authorization is formally supplied. The next actions belong entirely to human stakeholders.

---

## 2. SUMMARY OF THE SECURITY DEFECT & OPERATIONAL IMPACT

1. **The Source Defect (`server/rbac/permissions.ts:637`):**  
   The canonical legacy role mapping function defaults unmapped, malformed, or unrecognized role strings to `ROLES.GRC_ANALYST`. This confers **24 active permissions**, including **12 write and operational permissions** (e.g., `grc.risk.create`, `grc.control.manage`, `evidence.upload`, `ai_system.manage`).
2. **Exploitability Reality:**  
   Edge JWT authentication (`authMiddleware.ts:404`) filters out unmapped roles on standard external HTTP routes. However, internal services and direct callers of `authorizationService.ts` query `mapLegacyRoleToCanonical` directly, leaving internal paths vulnerable.
3. **Operational Impact of Remediating:**  
   Any user account currently configured with an unmapped string (e.g. legacy typo or unmapped IdP group) will lose access that the fallback silently permitted. They will receive **HTTP 403 Forbidden**. A pre-flight database query is provided to identify any affected accounts.

---

## 3. GOVERNANCE DEPENDENCY ORDER

To establish legitimate authority without procedural bypass, decisions must be executed in the following order:

```mermaid
flowchart TD
    D008["1. Decision AIG-DEC-008\n(Executive Sponsor: VP Eng / CTO)\nRatifies Authority Delegation & Governance Charter"]
    D007["2. Decision AIG-DEC-007\n(Platform Engineering Owner)\nFormally Approves Remediation Scope & Source Edits"]
    IMPL["3. Mode I Implementation Directive\nUnlocks Scratch Worktree for Source Code Containment"]

    D008 --> D007
    D007 --> IMPL
```

---

## 4. REFRESHED ASSET HASHES & SCOPE SELECTION

All asset hashes have been re-verified in the active working tree:

| Asset Description | File Path | Current SHA-256 Checksum |
|---|---|---|
| **Authoritative Proposal** | `docs/ai-guardian/P0_2_.../UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` | `1D972D2E719BF9AFF69398D9F27D1BBC95634BD2EC020E9907AA2D8CA4A7AAC4` |
| **Core RBAC Permissions** | `server/rbac/permissions.ts` | `F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C` |
| **RBAC Middleware** | `server/middleware/rbacMiddleware.ts` | `4236B0FAFC4533CDF8263EB04F0692CB4454106AB20D371C2F1A3C860EA7576B` |
| **Auth Middleware** | `server/middleware/authMiddleware.ts` | `E5FF8AF039F5277F7F40C90B0D70B9DCEB649CB04D68943BE8C3A7A2B6BF81A1` |
| **Frontend Resolver** | `src/utils/rbacFrontend.ts` | `4171A84C73ABB917F9751E362478E1CB7309A077F5DCFEBA59CBD4A417BBB434` |
| **Live Monitoring Client** | `src/services/liveMonitoring/liveMonitoringApiClient.ts` | `E6B2E030AB9FEACE847772E48A26D244492268C5EDDB9C5971A961DD7C90E95B` |
| **Primary Test Suite** | `tests/rbac-authorization.test.ts` | `5F82142B28B47C594CD0E331484C32DC02B51F9B9DFB531C824FE48892EC4A20` |

### Recommended Scope Option:
**Option 2 (Full Backend & Service Containment):** Remediates `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, and updates test suites. Leaves client side unchanged since `liveMonitoringApiClient.ts` already avoids sign-out loops on HTTP 403.

---

## 5. HUMAN DECISION INVOCATION FORM

To unlock remediation, the Platform Engineering Owner must complete and submit the following in-session block:

```text
## INVOCATION – AIG-DEC-007 (canonical form)

HA-1 Signatory (the Platform Engineering Owner's name as recorded): [ ]
HA-2 Authority (designation, source that establishes it, status of AIG-DEC-008): [ ]
HA-3 Artifact identity: `UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` SHA-256 `1D972D2E719BF9AFF69398D9F27D1BBC95634BD2EC020E9907AA2D8CA4A7AAC4`: [ ]
HA-4 Approval date and any expiry: [ ]
HA-5 Decision (APPROVE, APPROVE_WITH_CONDITIONS, REJECT, DEFER): [ ]
HA-6 Conditions (including rollout and alias conditions): [ ]
HA-7 Authorized scope, tick each: 
     backend role resolution and its callers [ ]; 
     permission-equivalence property tests [ ]; 
     test files [ ]; 
     frontend role fallback [ ]; 
     Live Monitoring client 401 and 403 handling [ ]; 
     other: [ ]
HA-8 Authoritative programme record (path and SHA-256) and a statement that I entered this block: [ ]
Repository location and branch: [ c:\Users\karthikeyan.j\Downloads\Skandha on branch ai-guardian/gate-3b ]
Scratch copy of the working tree with Section 3.5 exclusions and lockfile-based install: [ allowed ]
Commit permission: [ none, patch export only ]
Normalization ambiguity ruling: [ as found in the code ]
Session notes from me: [ ]
```

---

## 6. NEXT STEPS (ASSIGNED HUMAN OWNERS)

1. **Executive Sponsor:** Formally execute decision `AIG-DEC-008` to ratify authority delegations.
2. **Database Owner:** Execute read-only audit query against `users` table to verify zero legitimate accounts depend on the fallback.
3. **Platform Engineering Owner:** Sign decision `AIG-DEC-007` using the canonical block above.
4. **Engineering Team:** Receive signed warrant and launch implementation directive in isolated worktree.
