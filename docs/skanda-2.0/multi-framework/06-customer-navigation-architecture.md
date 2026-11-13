# 06 — Customer Navigation Architecture

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Rule | **One registry.** `src/navigation/navConfig.ts` stays authoritative (10 destinations, 65 links). Framework selection filters and labels it; it never creates a second tree. |
| Rule | **Framework selection is not authorisation.** Permission decides *may*; entitlement and framework applicability decide *offered*. |

---

## 1. Required primary navigation, mapped to what exists

| Brief's nav (§9) | Existing destination | Links surfaced in Guided mode |
|---|---|---|
| 1 Home | `home` | `command_center` replaced by the Journey view (CX pack `05`), `my_work`, `next_best_action` |
| 2 My Compliance | `compliance` | `frameworks`, `implementation_journey`, active-framework modules only |
| 3 My Organisation | `organisation` | `org_scope`, `organizational_discovery`, `departments`, `assets`, `vendors`, `data_information` |
| 4 Documents | `risks_controls` (policies) + `evidence` | `policies`, `evidence_centre`, `evidence_upload`, `evidence_requirements` |
| 5 Risks & Security | `risks_controls` | `risk_register`, `risk_treatment`, `control_library`, `exceptions` |
| 6 Audits & Reviews | `audits` | `internal_audit`, `findings_capa`, `management_review`, `readiness_cert`, `external_audit` |
| 7 AI Governance | `ai_governance` | `iso42001` — **only if ISO 42001 is active** |
| 8 Reports | `reports` | `reports_analytics`, `ciso_executive_summary`, `security_questionnaire` |
| 9 Administration | `admin` | `settings`, `user_access_management`, `saas_hub` |

The nine-item nav is therefore a **view over existing destinations**, not a new hierarchy. Two destinations merge visually (Documents draws from `risks_controls` and `evidence`) without merging data.

---

## 2. What exists today, and why it must change

| Element | Evidence | Problem |
|---|---|---|
| Registry with plain labels, `pathForModule`, breadcrumbs | `src/navigation/navConfig.ts:19-46,199-231,249-256` | Sound — keep |
| Sidebar filtered by framework | `src/components/layout/Sidebar.tsx:118` calls `isModuleAllowed(...)` | **Client-side only** |
| Route guard also client-side | `src/App.tsx:626` | A user who knows the URL is gated by the same client function; nothing server-side enforces framework scope |
| Framework gating logic | `src/utils/frameworkVisibility.ts:622-700+` — hand-written arrays (`iso27001Modules`, `iso42001Modules`, MAS, DPDP…) | Hard-coded lists drift from master data; adding a framework requires a code change |
| Default when nothing selected | `isFrameworkSelected` returns `true` for ISO 27001 on an empty array (`:472-475`) | A tenant with no selection silently sees ISO modules |
| Entitlement input | `maxFrameworks` (`src/services/saas/enterpriseSaaSService.ts:29,48,67,86`) | Not consulted on the navigation path at all |

**Security reading:** because framework gating is client-side, it currently behaves as *hide*, not *restrict*. Data endpoints are protected (or not) by their own permission checks, so this is a presentation defect today — but it becomes a real risk the moment anyone treats "hidden" as "blocked". The proposals below separate the two concerns explicitly.

---

## 3. Visibility model (four inputs, fixed precedence)

```
visible(module) = permission(user, module)            ← authorisation, server-side, authoritative
                ∧ entitlement(tenant, module)          ← commercial availability
                ∧ frameworkApplicable(tenant, module)  ← at least one ACTIVE framework needs it
                ∧ modeOffers(module, mode)             ← presentation only (A/B/C)
```

| Layer | Grants? | Hides? | Where computed |
|---|---|---|---|
| Permission (RBAC/ABAC) | **Yes — the only layer that grants** | Yes | Server, per request |
| Entitlement | No | Yes | Server (cached per tenant) |
| Framework applicability | No | Yes (navigation + framework-scoped queries) | Server; client mirrors for rendering |
| Experience mode | No | Yes (presentation) | Client; mode is a user preference |

Fixed rules:

1. **A hidden module remains reachable by URL for a user who holds the permission *and* whose tenant has the entitlement**, unless the module is framework-scoped and the framework is not active — in that case the route returns a named, explanatory state (`06` §5), not a silent redirect.
2. Framework gating **never** blocks a permission the user holds on data that is not framework-scoped (e.g. their own tasks, audit trail of their actions).
3. Entitlement never overrides permission (`§12` of the brief): an upgrade cannot grant a permission, and a downgrade cannot remove one.

---

## 4. Replace hard-coded module lists with applicability data

Proposal, no new service:

1. Add `applicableFrameworks: string[]` to each nav link in `navConfig.ts` (data, not logic), populated from the same master-data mapping used by `03`.
2. `moduleFrameworkApplicability(moduleId)` becomes a lookup; the 300-plus lines of arrays in `frameworkVisibility.ts:622-865` collapse into that data plus one function.
3. Unknown/unmapped modules default to **visible when entitled** (backward compatible), and are logged as `MODULE_APPLICABILITY_UNKNOWN` so the gap is visible rather than silent.
4. Server computes `GET /api/v1/tenants/me/navigation` returning `{ destinations: [...], hidden: [{moduleId, reason}] }`. The Sidebar renders that response; it no longer decides.

`reason` values are the four inputs above plus `FRAMEWORK_NOT_ACTIVE`, `NOT_IN_PLAN`, `NO_PERMISSION`, `NOT_IN_MODE` — so a hidden item can always be explained.

---

## 5. Route behaviour for framework-scoped modules

| Situation | Response |
|---|---|
| Framework active, permission held | Normal render |
| Framework not active, permission held, entitlement available | Named state: "**AI Governance** is part of ISO 42001, which is not in your plan yet. [See what it involves] [Add ISO 42001] [Go to Home]" — never a redirect to the Command Centre |
| Framework not active, no entitlement | "Not included in your plan. [See plans]" |
| No permission | Standard `no-permission` state (`PageLayout` `StateView`) |
| Unknown module | "This screen does not exist or has moved." + search |

The current silent fallback (`src/App.tsx:626` returns the Command Centre) must be removed; it is already logged as a defect in the CX pack and is directly in the way of framework-scoped navigation.

---

## 6. Professional access preserved

| Mode | Effect on navigation |
|---|---|
| A — Guided | Nine destinations; framework-specific links only; advanced links hidden but URL-reachable |
| B — Professional | All entitled destinations and links; framework chips shown on each module so the user knows which programme it serves |
| C — Continuous | All entitled; `monitoring` and audit/readiness links ordered first |

A professional user with ISO 27001 + SOC 2 sees both programmes' modules and an "All frameworks" filter. Deactivating SOC 2 removes its links from **A** immediately and from **B/C** after the deactivation is confirmed — the routes then explain the state; they do not 404.

---

## 7. Gaps and decisions

| ID | Gap | Severity |
|---|---|---|
| N-01 | Framework gating is client-side only | **High** |
| N-02 | Hard-coded per-framework module arrays drift from master data | High |
| N-03 | Empty selection defaults to ISO 27001 | **High (truthfulness)** |
| N-04 | Entitlement not consulted in navigation | Medium |
| N-05 | Silent redirect on unavailable module | High |
| N-06 | No explanation of *why* a module is hidden | Medium |

- **C-11** — approve `applicableFrameworks` as nav data + the server-computed navigation endpoint.
- **C-12** — confirm the visibility precedence in §3 (permission > entitlement > framework > mode).
