# L9 Human Decision Governance: ZTNA Decision Register (Workstream E)

- **Rule:** technical results are never approvals.
- **Fail-closed rule:** any decision that is unknown, or not in canonical form, counts as **NOT DECIDED**.
- **Canonical intake fields:** decision id, authorized individual, authority, timestamp, scope, artifact (path plus SHA-256), conditions, evidence, outcome.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Shared dependency (not duplicated here)

The AI Guardian programme owns the shared RBAC unknown-role decision **AIG-DEC-007**. Its status in those records is `PENDING_HUMAN_DECISION`.

| Record | SHA-256 (prefix) |
|:--|:--|
| `docs/ai-guardian/SECURITY_CONTAINMENT_SC01/SC01_DECISION_REQUEST.md` | `f67c26bc3e6e9a06` |
| `docs/ai-guardian/SECURITY_CONTAINMENT_SC01/SC01_AUTHORIZATION_VERIFICATION.md` | `67606de9f9cbbb51` |
| `docs/ai-guardian/SECURITY_CONTAINMENT_SC01_HR01/HR01_FINAL_READINESS_DECISION.md` | `dce5968a4af0a4e7` |
| `docs/ai-guardian/SECURITY_CONTAINMENT_SC01_HR01/HR01_HUMAN_DECISION_HANDOFF.md` | `6fa630f119ae3883` |
| `docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` | `1d972d2e719bf9af` |

**ZTNA dependency:** the shared RBAC fallback governs which principals reach ZTNA routes. ZTNA routes fail closed for unknown roles in the tested tree, but gate **G03** cannot pass while AIG-DEC-007 is pending.

## 2. ZTNA decision register

| ID | Decision | Owner role | State | Recorded input (verbatim, in session) |
|:--|:--|:--|:--|:--|
| ZDR-01 | ADR-010 acceptance and the permission model (`ztna.decision.*`) | Programme / product owner | **NOT DECIDED** (`ADR-010-access-decision-intelligence.md` `3f941646…` is PROPOSED) | — |
| ZDR-02 | ZTNA migration path and Migration Owner allocation | Migration Owner | **NOT DECIDED** | — |
| ZDR-03 | Retention, erasure, legal hold, subject access | DPO plus owner | **NOT DECIDED** | — |
| ZDR-04 | Webhook ownership agreement (ZTNA-020) and legacy mode | Webhook team (WS-1) plus `server.ts` owner | **NOT DECIDED** | — |
| ZDR-05 | Performance targets and tolerance | Product plus platform | **NOT DECIDED** | — |
| ZDR-06 | Production engine (ADR-001 is AI Guardian's, Proposed `231776a5…`) | Platform | **NOT DECIDED** | — |
| ZDR-07 | Staging environment owner | Platform | **NOT DECIDED** | — |
| ZDR-08 | Independent assessor (G13) | Security | **NOT DECIDED** | — |
| ZDR-09 | Release approver (G15) | Management | **NOT DECIDED** | — |
| ZDR-10 | Authorization to apply the database safety guard to the real working tree | Repository owner | **NOT DECIDED** (default: patch only, restart notice in force) | — |
| ZDR-11 | Authorized copy of `data/skanda.sqlite` for a named test | Repository owner plus DPO | **NOT DECIDED** (no copy made) | — |
| ZDR-12 | Audit-service change: owner review | Audit-service / platform owner | **NOT DECIDED in canonical form** | "Item 7 owns it"; "Apply it" (not canonical: no named individual, authority or date) |
| ZDR-13 | ASA-02: platform-authentication owner; whether the development secret or the literals were used beyond local development | Platform authentication | **NOT DECIDED** | — |
| ZDR-14 | Node 22 runtime for validation | Repository owner | **NOT DECIDED** | — |
| ZDR-15 | Viewer narrowing interpretation (WS-E) | Owner | Recorded in session, not canonical | "Yes, as stated" |
| ZDR-16 | Shared RBAC (AIG-DEC-007) | Platform Engineering Owner | `PENDING_HUMAN_DECISION` (AI Guardian records) | — |

**Count pending:** 16 of 16 are not decided in canonical form.
