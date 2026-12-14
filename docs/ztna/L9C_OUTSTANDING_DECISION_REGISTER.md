# L9C Workstream G: Outstanding Decision Register (delta)

- **Authoritative register:** `docs/ztna/L9_HUMAN_DECISION_GOVERNANCE.md` (SHA-256 prefix `8147f18d02e4a3b6`). Its identifiers, wording and history are unchanged; this record is a delta with a pointer.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **HA records received in this Invocation:** **NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED.**
- **Open decisions:** **16.** The premise of 15 is CONTRADICTED. ZDR-10 has only the in-session answer "Apply the guard", which is not an HA record, so it stays open.

| ID | Decision | Category | Authority to close | Evidence required to close | Owner (as recorded) | State |
|:--|:--|:--|:--|:--|:--|:--|
| ZDR-01 | ADR-010 and the permission model | Architecture / authorization | Programme / product owner | HA acceptance of ADR-010 (`3f941646…`) and the permission matrix | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-02 | ZTNA migration path and numbers | Data / migration | Migration Owner (CF-DEC-07) | Allocated numbers plus a runner path | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-03 | Retention, erasure, legal hold, subject access | Privacy / legal | DPO plus owner | HA decision | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-04 | Webhook ownership and legacy mode (ZTNA-020) | Ownership / integration | Webhook team plus `server.ts` owner | HA agreement; legacy mode with sunset, or none | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-05 | Performance targets | Product / operations | Product plus platform | HA targets and tolerance | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-06 | Production engine (ADR-001) | Architecture | Platform | HA decision on ADR-001 (`231776a5…`) | Recorded as "KarthicK" in ADR-001's "Decision owner" field (Proposed) | OPEN |
| ZDR-07 | Staging environment owner | Environment | Platform | Named environment plus owner | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-08 | Independent assessor | Assurance | Security | Named assessor | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-09 | Release approver | Release | Management | Named release authority | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-10 | Real-tree containment guard | Security / change | Repository owner | HA record | — (in-session "Apply the guard", not HA) | OPEN (the guard is applied; authorization not in HA form) |
| ZDR-11 | Authorized copy of `data/skanda.sqlite` | Data access | Repository owner plus DPO | HA record naming the test | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-12 | Audit-service change (L8) | Ownership / change | Audit-service owner | HA authorization or revert instruction | OWNER_NOT_ESTABLISHED (in-session "Item 7 owns it", not HA) | OPEN |
| ZDR-13 | ASA-02 owner; development secret and literal exposure | Security | Platform-authentication owner | HA record plus exposure confirmation | OWNER_NOT_ESTABLISHED | OPEN |
| ZDR-14 | Node 22 runtime | Runtime | Repository owner | HA decision on `engines` and the supported runtime | OWNER_NOT_ESTABLISHED | OPEN (a Node 22 runtime exists and was used; the decision is not recorded) |
| ZDR-15 | Viewer narrowing interpretation | Privacy / authorization | Owner | HA record | — (in-session "Yes, as stated", not HA) | OPEN |
| ZDR-16 | Shared RBAC (AIG-DEC-007) | Shared dependency | Platform Engineering Owner | HA per AI Guardian records | Per AI Guardian records: role designated, individual unassigned | OPEN (`PENDING_HUMAN_DECISION`) |

## New L9C decision candidates (additions, numbered after the existing register)

| ID | Decision | Authority | Evidence required |
|:--|:--|:--|:--|
| ZDR-17 | `SKANDA_ENV` environment rule (approve patch L9C-A) | Platform-authentication owner | HA approval |
| ZDR-18 | Remove the silent driver fallback (patch L9C-C), given the Node 26 environments | Shared-database-module owner plus repository owner | HA approval |
| ZDR-19 | NDA key, seal design and patch L9C-B; data-owner count of NDA events; legal meaning | Trust-center owner, data owner, legal reviewer | HA records |
| ZDR-20 | Protected-path rule for the ZTNA guard (patch L9C-D) | ZTNA owner | HA approval |
| ZDR-21 | Repository-wide committed fallback literals outside ZTNA (7 locations; see the integrated assessment) | Each module owner | Owner assessment |
