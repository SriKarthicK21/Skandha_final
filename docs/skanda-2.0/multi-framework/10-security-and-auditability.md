# 10 — Security and Auditability

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Priority order | Tenant isolation → authorisation → truthful status → auditability → usability. |

---

## 1. Threat model for the multi-framework feature

| ID | Threat | Likelihood | Impact | Mitigation | Test |
|---|---|---|---|---|---|
| T-01 | **Framework selection treated as authorisation** — a user gains a module by activating a framework | High | Critical | Selection/entitlement only *offer*; `permissions` remain the only grant (`06` §3); server checks permission independently | SEC-01 |
| T-02 | **Cross-tenant activation read/write** by guessing an activation id | Medium | Critical | Tenant from token; id lookup always `WHERE tenant_id = :tenant`; foreign id → 404 | ISO-01 |
| T-03 | **Body-supplied tenant** on selection/activation | High | Critical | `tenantId` in body/query rejected `403 TENANT_MISMATCH`; repository guard | ISO-02 |
| T-04 | **Entitlement bypass** — client-side `maxFrameworks` check skipped by direct API call | High | High | Server-side check at selection *and* inside approval transaction (`08` E1/E2) | ENT-01 |
| T-05 | **Compliance inflation via mapping** — mark a mapped control `VERIFIED` to imply all mapped requirements are met | Medium | Critical | Mapping status ≠ requirement status; requirement status only from assessment records (`03` §5) | MAP-01 |
| T-06 | **Mass-assignment** on activation (client sets `status: ACTIVE`, `approved_by` itself) | High | Critical | Server-controlled fields; allowlist inputs; approval transition requires an approver identity | SEC-02 |
| T-07 | **Self-approval** of an activation | Medium | High | SoD: approver ≠ submitter where tenant has >1 user; exception recorded for single-user tenants | SEC-03 |
| T-08 | **Audit-scope hiding** — deactivating a framework to remove failed requirements from readiness denominators | Medium | Critical | Deactivation requires reason + disposition; readiness shows scope changes with dates; history retained | AUD-01 |
| T-09 | **Silent framework default** — empty selection means ISO 27001, so a tenant audits a standard it never chose | High | High | Remove default-on; empty selection is empty (`01` S-05) | SEL-01 |
| T-10 | **Client-side gating mistaken for restriction** | High | High | Server-computed navigation; route-level checks; framework-scoped queries validate activation | NAV-01 |
| T-11 | **Template import / custom framework injects malicious content** | Low | High | Imported frameworks land in `PROPOSED` state, require GRC review, sanitised rendering, no script execution | MAP-02 |
| T-12 | **Cross-framework cache leakage** — framework-scoped response cached across tenants | Medium | Critical | `private, no-store`; cache keys include tenant + framework + permission hash | ISO-03 |
| T-13 | **Entitlement check race** (two activations approved concurrently) | Low | Medium | Check inside the same transaction with a row lock; unique partial index (`09` §2.1) | ENT-02 |
| T-14 | **AI-authored business objective** presented as the customer's own | Medium | Medium | Objectives are drafts until a human confirms; provenance stored and shown | AI-01 |

---

## 2. Authorisation model

| Rule | Detail |
|---|---|
| Identity | Session token → `requestIdentity`; framework endpoints never read tenant from body/query/header |
| Permission names | `frameworks.read`, `frameworks.select`, `frameworks.activate`, `frameworks.approve`, `frameworks.deactivate`, `billing.read` — added to the existing role map (`server/rbac/permissions.ts:152-160`), not a parallel system |
| ABAC attributes | Framework applicability and entitlement are **attributes**, evaluated after permission; they can only narrow |
| Scope | Department-scoped users see activities in their scope; activation itself is tenant-wide |
| Deny by default | Unknown module → no visibility; unknown framework code → 400; unknown permission → 403 |
| Audit of denials | `TENANT_MISMATCH`, `INSUFFICIENT_PERMISSIONS` on framework endpoints, `PLAN_FRAMEWORK_LIMIT` are audited |

---

## 3. Audit events (append-only)

| Event | Payload (no secrets, no personal data beyond ids) |
|---|---|
| `framework_catalog_viewed` | tenant, user, filters |
| `framework_selection_changed` | tenant, user, framework, from → to status, reason, at |
| `framework_selection_rejected` | tenant, user, framework, reason |
| `framework_activation_submitted` | tenant, user, framework, version, objective digest, scope digest |
| `framework_activation_approved` / `.rejected` | tenant, approver, framework, decision, SoD exception flag |
| `framework_deactivated` | tenant, user, framework, reason, disposition of open activities |
| `framework_suspended` / `.resumed` | tenant, system actor, cause (entitlement) |
| `framework_mapping_proposed` / `.reviewed` | tenant, reviewer, approver, mapping id, status change |
| `requirement_assessment_recorded` | tenant, requirement, framework, provenance, evidence refs |
| `plan_regenerated` | tenant, delta counts, triggers |
| `entitlement_limit_hit` | tenant, feature, limit, attempted value |

Every event is tenant-scoped, immutable, and readable by the tenant's auditor role. No event contains evidence content or personal data.

---

## 4. Separation of duties

| Action | Rule |
|---|---|
| Activate a framework | Submitter ≠ approver (where >1 user); the approver must hold `frameworks.approve` |
| Verify a mapping | Reviewer ≠ approver; neither may be the person who authored the control |
| Verify a requirement | Verifier ≠ the person who completed the activity (`09` §5 of the CX pack) |
| Deactivate a framework | Requires `frameworks.deactivate` + reason; the user who failed an audit item cannot unilaterally remove the framework from scope — an approver confirms |
| Custom framework import | Importer ≠ approver; lands `PROPOSED` |

---

## 5. Data protection

- Scope, objectives and mapping rationales are business content, stored with tenant isolation and no cross-tenant aggregation.
- No customer framework selection is used in marketing analytics without explicit consent (it reveals business strategy).
- Deactivation preserves evidence and assessments; retention follows the existing classes (`docs/ai-guardian/adr/ADR-009-retention-and-deletion.md`).
- Exports (framework pack, audit binder) carry the tenant's watermark and are logged as `export.created`.

---

## 6. Residual risks

| Risk | Why it remains |
|---|---|
| Client-side navigation still renders faster than the server response | The server remains authoritative; the client list is a cached projection with an expiry |
| Third-party attestations (SOC 2) are often treated by buyers as "certification" | Copy must state the difference; product cannot control how buyers read it |
| Shared-mapping quality depends on GRC review capacity | Mappings default to `PROPOSED`; nothing is asserted until reviewed |

## 7. Acceptance

1. Every threat above has a test id and a negative test.
2. Two-tenant tests prove no read, write, inference or replay across tenants for selections, activations, mappings, plans and navigation.
3. An activation cannot reach `ACTIVE` without an approver identity, and that identity is audited.
4. No endpoint accepts a tenant from the request body.
5. Deactivation never reduces visible history.
