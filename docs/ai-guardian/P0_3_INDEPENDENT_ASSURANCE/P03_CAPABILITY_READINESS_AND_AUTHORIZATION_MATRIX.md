# SKANDA AI GUARDIAN — INCREMENT 4
## P0.3 INDEPENDENT GOVERNANCE ASSURANCE & AUTHORIZATION READINESS
### MASTER CAPABILITY READINESS & AUTHORIZATION MATRIX

**Document Reference:** `SKD-AIG-P0.3-DOC-009`  
**Document Version:** `1.0`  
**Execution Date:** `2026-11-24`  
**Parent Directive:** `SKANDA-AIG-P0.3 (v2)` Phase H  
**Predecessor Document:** `SKD-AIG-P0.2-DOC-011` (`CAPABILITY_AUTHORIZATION_FREEZE.md`)  
**Total Cataloged Capabilities:** **23** (`AIG-CAP-01` through `AIG-CAP-23`)  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING`  
**Effective Programme Authorization Level:** **`NOT_AUTHORIZED (0% UNLOCKED)`**  

---

## 1. Governance Boundary & Authorization Rules

In accordance with Phase H of Directive SKANDA-AIG-P0.3:
1. **The Matrix Reads Authority and Grants Nothing:** The existence of source code, unit tests, or feature flags is never permission to execute or deploy.
2. **Universal Technical Dependency:** Every capability in this matrix depends directly on platform authentication and authorization integrity. Because Critical Finding `P03-F-001` (unknown-role fallback in RBAC) remains unremediated in core source, all live routing capabilities carry an automatic **`BLOCKED`** status.
3. **Permitted Next Actions:** Permitted next actions are strictly limited to documentation, governance, and architectural refinement. The word "implement" is prohibited.

---

## 2. Master Capability Readiness & Authorization Table

| Capability ID | Capability Name & Description | Technical Dependencies | Implementation State | Current Authorization State | Required Human Approvals | Permitted Next Action |
| :---: | :--- | :--- | :---: | :---: | :--- | :--- |
| **AIG-CAP-01** | **Local DLP Engine:** Client regex & keyword evaluator | RBAC Integrity, Browser Worker | `DESIGN_ONLY` | **`BLOCKED`** | `DEC-001`, `DEC-007` | Await AIG-DEC-007 RBAC approval |
| **AIG-CAP-02** | **Sensitive-Data Classification:** PII/PCI evaluator | RBAC Integrity, Pattern Lib | `DESIGN_ONLY` | **`BLOCKED`** | `DEC-001`, `DEC-007` | Await AIG-DEC-007 RBAC approval |
| **AIG-CAP-03** | **Browser AI Adapters:** DOM mutation hooks | Extension Framework | `DESIGN_ONLY` | **`BLOCKED`** | `DEC-007`, `DEC-008` | Await AIG-DEC-008 Sponsor approval |
| **AIG-CAP-04** | **Submission Interception:** Synchronous form halts | Local DLP Engine | `DESIGN_ONLY` | **`BLOCKED`** | `DEC-007`, `DEC-008` | Await AIG-DEC-008 Sponsor approval |
| **AIG-CAP-05** | **Attachment Inspection:** WebWorker PDF/DOCX parse | Local DLP Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-001`, `DEC-008` | Refine memory boundary specs |
| **AIG-CAP-06** | **Clipboard Inspection:** Paste event intercept | Local DLP Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-001`, `DEC-008` | Refine privacy boundary specs |
| **AIG-CAP-07** | **Policy Enforcement Engine:** Action orchestrator | Core DLP Framework | `DESIGN_ONLY` | **`BLOCKED`** | `DEC-005`, `DEC-007` | Await AIG-DEC-005 Activation criteria |
| **AIG-CAP-08** | **Action: ALLOW:** Transparent pass-through | Enforcement Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-008` | Refine telemetry metadata spec |
| **AIG-CAP-09** | **Action: WARN:** User prompt dialogue | Enforcement Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-006`, `DEC-008` | Refine UX notice guidelines |
| **AIG-CAP-10** | **Action: BLOCK:** Hard cancellation of submit | Enforcement Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-001`, `DEC-008` | Refine false-positive override flow |
| **AIG-CAP-11** | **Action: REDACT:** In-memory client scrubbing | Enforcement Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-001`, `DEC-008` | Architectural review of regex engine |
| **AIG-CAP-12** | **Action: UNAVAILABLE:** Fail-closed fallback | Enforcement Engine | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-005`, `DEC-008` | Refine fail-closed state matrix |
| **AIG-CAP-13** | **Device Proof-of-Possession:** DPoP binding | Cryptographic Core | `IMPLEMENTED_DEV_ONLY` | `DESIGN_ONLY` | `DEC-004`, `DEC-005` | Review key lifecycle documentation |
| **AIG-CAP-14** | **Policy Distribution:** Synchronous signed sync | Activation Lock, RBAC | `IMPLEMENTED_DEV_ONLY` | **`BLOCKED`** | `DEC-004`, `DEC-007` | Await AIG-DEC-007 RBAC approval |
| **AIG-CAP-15** | **Policy Signing Service:** Cryptographic signing | Production KMS/HSM | `NOT_IMPLEMENTED` | `DESIGN_ONLY` | `DEC-004`, `DEC-008` | Await production KMS key ceremony |
| **AIG-CAP-16** | **Telemetry Schema v2:** Pseudonymous events | Normalization Service | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-002`, `DEC-003` | Await DPO Telemetry approval |
| **AIG-CAP-17** | **Real-Time Monitoring:** Live SOC aggregation | Telemetry Pipeline | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-001`, `DEC-008` | Refine SOC data access controls |
| **AIG-CAP-18** | **Alerting & Incident Management:** SOC alerts | RTM Dashboard | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-008` | Refine webhook signing protocol |
| **AIG-CAP-19** | **Employee Monitoring:** Keystroke/user tracking | Out of Scope | `NOT_IMPLEMENTED` | **`BLOCKED`** | `DEC-001`, `DEC-006` | **PERMANENTLY PROHIBITED BY PRIVACY BOUNDARY** |
| **AIG-CAP-20** | **GRC Platform Integration:** Control binding | Core GRC Schema | `DESIGN_ONLY` | `DESIGN_ONLY` | `DEC-007`, `DEC-008` | Await GRC schema reconciliation |
| **AIG-CAP-21** | **Enterprise Deployment:** Intune/GPO extension | Packaging Tools | `NOT_IMPLEMENTED` | `DESIGN_ONLY` | `DEC-006`, `DEC-008` | Refine deployment guide specs |
| **AIG-CAP-22** | **Production Cryptographic Activation:** Root unlock | Production HSM/KMS | `NOT_IMPLEMENTED` | **`BLOCKED`** | `DEC-004`, `DEC-005` | **BLOCKED BY MISSING KEY CEREMONY** |
| **AIG-CAP-23** | **Extension Store Publication:** Chrome Web Store | Final Extension Build | `NOT_IMPLEMENTED` | `DESIGN_ONLY` | `DEC-008` | Deferred to Pilot exit phase |

---

## 3. Audit of Specifically Governed Named Capabilities

1. **`EMPLOYEE_MONITORING` (`AIG-CAP-19`):**  
   - **Evaluated State:** **`BLOCKED`**.  
   - **Governance Posture:** Permanently barred by the Skanda Platform Privacy Boundary. The platform strictly prohibits capturing user keystrokes, application dwell time, productivity scores, or non-AI browser surveillance.
2. **`LIVE_DETECTION_ON_CUSTOMER_DATA` (`AIG-CAP-01`, `02`, `04`):**  
   - **Evaluated State:** **`BLOCKED`**.  
   - **Governance Posture:** Blocked by Critical Finding `P03-F-001` (RBAC unknown-role vulnerability) and pending DPO charter approval (`AIG-DEC-001`). Zero customer data may be ingested or evaluated.
3. **`ENFORCEMENT_AND_BLOCKING` (`AIG-CAP-07`, `10`):**  
   - **Evaluated State:** **`BLOCKED` / `DESIGN_ONLY`**.  
   - **Governance Posture:** Blocked by Activation Lock Choke Point and pending CISO disengagement criteria (`AIG-DEC-005`). No active blocking or form interception may occur in client environments.

---

## 4. Feature Flag & Activation Lock Audit

Inspection of configuration files and server choke points confirmed:
- `AIG_ACTIVATION_LOCKED = true` in `server/services/aiGuardian/activationLock.ts`.
- All 8 governed capabilities default strictly to **`LOCKED`**.
- Zero feature flags default to enabled or active.
- **Authorization Summary:** **0 of 23 Capabilities Authorized (100% Prohibited)**.
