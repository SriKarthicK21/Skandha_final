# 02 — Framework Activation Architecture

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code or schema changed. |
| Rule | An activation is a **tenant-scoped governance record** with an owner, a scope, a date and a status. It is created by a permitted human, never by selection alone. |
| Reuse | Extends `selected_frameworks` (`server/db/sqliteManager.ts:189`), tenant records and the event bus used by `CoreComplianceAutomationEngine.ts:413` — does not add a second programme concept. |

---

## 1. What an activation must contain

Field set from the brief, mapped to where the value comes from. Nothing is defaulted or invented.

| Field | Type | Source | Rule |
|---|---|---|---|
| `id` | uuid | generated | — |
| `tenant_id` | varchar | **verified token only** | never from body/query/header |
| `framework_id` / `framework_code` | varchar | master catalog `frameworkId` (`frameworkMasterCatalogData.ts:34`) | must exist in the catalog, else 400 |
| `framework_version` | varchar | catalog `version` (`:46`) | frozen at activation; a new version needs a new activation |
| `activated_at` | timestamptz | server clock | — |
| `activation_owner_user_id` | uuid FK users | the approving user | must be a named human with `frameworks.activate` |
| `business_objective` | text | customer's Stage 3 answer | required, ≤ 500 chars, not AI-authored without human confirmation |
| `scope` | jsonb | org scope (`org_scope` module) + departments | required; must be non-empty |
| `status` | enum | see §2 | — |
| `implementation_stage` | varchar | derived from the unified roadmap | read-only projection, not stored truth |
| `next_review_date` | date | policy: 12 months, or framework cycle | required |
| `deactivation_at`, `deactivation_reason` | nullable | set only on deactivate | reason required |
| `created_at`, `updated_at` | timestamptz | — | — |

Indexes: `(tenant_id, status)`, `(tenant_id, framework_code)`, unique `(tenant_id, framework_code, framework_version)` where `status <> 'DEACTIVATED'`.

---

## 2. Activation state machine

```
DRAFT ──submit──► PENDING_APPROVAL ──approve──► ACTIVE ──deactivate──► DEACTIVATED
  │                     │                          │                        │
  └──cancel──► CANCELLED└──reject──► REJECTED     └──suspend──► SUSPENDED ──┘
                                                                  (resume → ACTIVE)
```

| Transition | Who | Guard | Audit |
|---|---|---|---|
| DRAFT → PENDING_APPROVAL | owner | objective + scope present; entitlement allows the count | `framework.activation.submitted` |
| PENDING_APPROVAL → ACTIVE | different permitted user | SoD (approver ≠ submitter where the tenant has > 1 user); entitlement re-checked | `framework.activation.approved` |
| → REJECTED | approver | reason required | `framework.activation.rejected` |
| ACTIVE → DEACTIVATED | `frameworks.deactivate` | reason required; open activities must be dispositioned (kept, not silently closed) | `framework.deactivated` |
| ACTIVE → SUSPENDED | system, on entitlement lapse | grace period expired (§`08`) | `framework.suspended` |

**No path exists from `RECOMMENDED` or `SELECTED_PENDING_ACTIVATION` directly to `ACTIVE`.** Activation requires the approval transition, so "do not activate automatically" is structural, not a UI convention.

---

## 3. What activation does and does not do

| On approval | Effect |
|---|---|
| Creates the framework scope | Requirements from verified master data are in scope for the tenant |
| Generates roadmap activities | Through the roadmap engine (`04`), filtered to this framework; no duplicates for existing shared activities |
| Extends the control programme | Shared controls reused; additional controls proposed, each as `PROPOSED_REQUIRES_GRC_REVIEW` (`03` §4) |
| Adds audit scope | The framework appears in internal audit scope and in readiness counts |
| Entitlement consumption | One framework slot from `maxFrameworks` (`enterpriseSaaSService.ts:29,48,67,86`) |
| Audit event | `framework.activation.approved` with framework, scope, owner, objective |

| Never | Why |
|---|---|
| Mark any requirement compliant or "implemented" | Activation is scope, not evidence |
| Create evidence records | Evidence follows activities, never activation |
| Change a user's permissions | Selection and entitlement are not authorisation |
| Approve policies, risks or exceptions | Human decisions only |
| Delete anything on deactivation | History preserved (`05` §5) |

---

## 4. Truthful activation result

The current engine returns invented values (`CoreComplianceAutomationEngine.ts:404-417`). The activation response must instead contain **only counts that were just computed from stored records**, each with its source:

```json
{
  "activationId": "...",
  "frameworkCode": "ISO_42001_2023",
  "status": "PENDING_APPROVAL",
  "requirementsInScope": 42,
  "requirementsSource": "frameworkRequirementsMasterData:fw-iso-42001-2023",
  "controlsReused": 11,
  "controlsNew": 7,
  "activitiesGenerated": 9,
  "existingActivitiesReused": 6,
  "entitlement": { "frameworksUsed": 2, "frameworksAllowed": 3 },
  "computedAt": "2026-11-13T15:00:00Z"
}
```

Rules: no `|| 18`, no `|| 5`, no `initialReadinessScore`, no `initialPosture`, no default owner email. If a count cannot be computed, the field is `null` with `"reason": "NO_DATA"` — never a placeholder.

---

## 5. Persistence and migration (approval required)

| Table | Purpose | Notes |
|---|---|---|
| `tenant_framework_selection` | customer intent: status, reason, decided_by, decided_at | separate from activation so "deferred" is representable |
| `tenant_framework_activation` | the record in §1 | unique per tenant/framework/version while active |

Migration plan (forward):

1. Create both tables with `tenant_id NOT NULL`, composite indexes starting with `tenant_id`, RLS enabled and forced, repository guard.
2. Backfill **only** from evidence: for each tenant, read `selected_frameworks` (`sqliteManager.ts:189`); create selection rows with `status='ACTIVE_LEGACY'`, `activated_at = tenant.created_at`, `activation_owner = tenant.created_by` **where those values exist**. Where they do not, create `DRAFT` rows, not fake activations.
3. Do **not** invent scope or objectives. Missing scope → activation `DRAFT` with `scope: null`, surfaced in a "needs completion" queue.
4. Keep `selected_frameworks` in place as a denormalised projection, written by the activation service only (dual-write for one release).

Rollback: drop the two tables; the projection column is untouched, so the current UI keeps working.

**Backward compatibility:** every existing reader of `selected_frameworks` (`src/App.tsx:626`, `Sidebar.tsx:118`, `Phase3DocGeneration.tsx:162`) continues to work during the transition; they are switched to the activation service behind a flag.

---

## 6. API surface (additive)

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/api/v1/frameworks/catalog` | `frameworks.read` | catalog + classification + recommendation reasons |
| GET | `/api/v1/tenants/me/frameworks` | `frameworks.read` | selections + activations with status |
| POST | `/api/v1/tenants/me/frameworks/selection` | `frameworks.select` | select / reject / defer, idempotent by framework code |
| POST | `/api/v1/tenants/me/frameworks/{code}/activation` | `frameworks.activate` | creates `PENDING_APPROVAL` |
| POST | `/api/v1/tenants/me/frameworks/{code}/activation/decision` | `frameworks.approve` | approve/reject; SoD enforced |
| POST | `/api/v1/tenants/me/frameworks/{code}/deactivate` | `frameworks.deactivate` | reason required |
| GET | `/api/v1/tenants/me/frameworks/{code}/impact` | `frameworks.read` | "what changes if I add this" — reuse, new controls, new activities |

Every handler: tenant from token, `ai`-style permission check, `Cache-Control: private, no-store`, audit action per call, 404 (not 403) for another tenant's ids.

---

## 7. Deactivation and history

Deactivating a framework:

1. Requires a reason and a disposition for open activities: `KEEP_OPEN`, `MARK_NOT_APPLICABLE` (with justification), or `REASSIGN`.
2. Stops generating new activities and removes the framework from readiness denominators — **shown as an explicit scope change**, not as an improved score.
3. Keeps every requirement, control mapping, evidence item, assessment and audit finding forever, labelled `FRAMEWORK_DEACTIVATED` with the date.
4. Never deletes a control or evidence item because it is no longer covered.

## 8. Decisions needed

- **C-2** — approve the two new tables and the backfill rule (no invented activations).
- **C-3** — approve removal of the fabricated response fields and the `ISO27001_2022 / MASTRM_2021 / SOC2_TYPE2` default (`identityGatewayService.ts:1243-1245`).
- **C-4** — confirm the approval requirement: two-person for activation, or single-admin for small tenants (with the single-user exception recorded, as in `09` of the CX pack).
