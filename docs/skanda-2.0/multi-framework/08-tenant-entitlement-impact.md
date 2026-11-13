# 08 — Tenant Entitlement Impact

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Rule | Commercial entitlements control **what a tenant may buy and use**. They never grant or remove a security permission, and never delete compliance history. |
| Precedence | Permission (authorisation) > entitlement (commercial) > framework applicability > mode. |

---

## 1. What exists

| Element | Evidence | State |
|---|---|---|
| Entitlement contract | `src/types/saasTypes.ts:24-45` — `SaaSEntitlements`: `maxFrameworks`, `maxUsers`, `maxAuditorSeats`, `storageQuotaGb`, `monthlyTelemetryEventsQuota`, `aiStudioMonthlyTokens`, plus feature booleans | Real |
| Tier values | `src/services/saas/enterpriseSaaSService.ts:29` Starter `maxFrameworks: 1`; `:48` Growth `3`; `:67` Enterprise `10`; `:86` APEX `-1` (unlimited) | Real |
| Tenant profile | `tenant.saasProfile.entitlements` used by `EnterpriseTenantAdminWorkspace.tsx:381`, `tenantAdministrationService.ts:457,707` | Real |
| Enforcement | `TenantProvisioningWizardModal.tsx:89-100` rejects a selection above `maxFrameworks` **in the browser** | **Client-side only** |
| Billing service | `server/services/BillingEntitlementsService.ts` (JSON-backed, demo defaults at `:74-78`), `server/billingRoutes.ts` | Real but stub-grade |
| Known finding | `docs/skanda-2.0/01-existing-architecture-assessment.md:119,156` — "Stripe webhook **unsigned** (`billingRoutes.ts:20-31`); entitlements **never enforced** (no caller outside billing routes); no usage metering" (F-14, High) | **Open** |

**Consequence:** today a tenant's plan limits are advice, not controls. That is acceptable only while every tenant is a pilot. It is not acceptable once framework selection is customer-driven, because `maxFrameworks` becomes the only thing stopping a Starter tenant from running ten standards.

---

## 2. Enforcement points (all server-side)

| # | Point | Check | On failure |
|---|---|---|---|
| E1 | Framework selection | `count(active) + 1 <= maxFrameworks` (or `-1`) | 402/403 `PLAN_FRAMEWORK_LIMIT` with the limit and upgrade path; selection not saved |
| E2 | Activation approval | Re-check E1 inside the approval transaction (TOCTOU) | Activation → `REJECTED` with `PLAN_LIMIT_CHANGED` |
| E3 | Module access | Feature booleans (`allowBrandGuardEASM`, `allowSsoSamlScim`, …) | Module shows "Not in your plan"; route explains |
| E4 | User invitation | `activeUsers < maxUsers` | Invite blocked with the count shown |
| E5 | Storage write | `storageUsedGb < storageQuotaGb` | Upload rejected; existing files untouched |
| E6 | AI usage | `aiTokensUsedThisMonth < aiStudioMonthlyTokens` | Copilot answers "limit reached", does not degrade to a fabricated answer |
| E7 | Auditor seats | `activeAuditorSeats < maxAuditorSeats` | Seat request blocked |
| E8 | Telemetry events | monthly quota | Ingestion paused with a stated reason, events not silently dropped |

Rules: every check is a **server** check with the tenant from the verified token; the client copy exists only to explain the limit before the click.

---

## 3. Upgrade / downgrade

| Event | Behaviour |
|---|---|
| Upgrade | New limits take effect immediately; the features become available on next request; nothing is pre-enabled |
| Downgrade above limits | **Never deletes records.** Frameworks above the new limit become `SUSPENDED` (read-only), the tenant chooses which remain `ACTIVE`; data stays queryable, export stays available |
| Downgrade below user limit | No user is deleted; new invites blocked; admin must deactivate seats |
| Grace period | 14 days (proposal) after a failed payment or downgrade: everything keeps working, a persistent banner states the end date |
| Grace expiry | Tenant becomes read-only: reads and exports allowed, writes and AI blocked, with a stated reason. No data deletion. |
| Suspension (non-payment, abuse) | Read-only + export; support contact shown; reactivation restores the same state |
| Cancellation | Export window stated in the contract; deletion only on explicit request, with the retention policy of `docs/ai-guardian/adr/ADR-009-retention-and-deletion.md` applied |

**Hard rule:** a subscription change may change *availability*, never *permission*. A downgraded CISO keeps `CISO` permissions; the screens those permissions reach may be unavailable for plan reasons, and the UI must distinguish the two ("your role allows this; your plan does not include it").

---

## 4. Entitlement ledger (proposal)

| Field | Purpose |
|---|---|
| `tenant_id`, `feature_key`, `limit_value`, `source` (`PLAN`, `ADD_ON`, `OVERRIDE`), `effective_from`, `effective_to` | One row per limit, so the number in the UI can cite its origin |
| `usage_events` (`tenant_id`, `feature_key`, `delta`, `at`, `ref`) | Metering; required to enforce E5–E8 truthfully |

Both are additive. This supersedes the "billing entitlements JSON" pattern (`docs/skanda-2.0/09-database-impact-assessment.md:15,76`) for the limits that must be enforced.

---

## 5. Impact on the framework feature specifically

| Scenario | Without enforcement (today) | With §2 |
|---|---|---|
| Starter tenant selects ISO 27001 + ISO 42001 | Both "activate"; 2 frameworks on a 1-framework plan | Second selection blocked at E1 with upgrade path |
| Enterprise tenant on 10 adds #11 | Allowed | Blocked, limit stated |
| APEX (`-1`) | Unlimited intended | Unlimited enforced consistently |
| Downgrade Enterprise → Growth with 6 active frameworks | Nothing happens | 3 stay active, 3 suspended read-only; tenant chooses |
| Framework deactivated to free a slot | No slot concept | Slot freed only at `DEACTIVATED`, with history intact |

---

## 6. Gaps

| ID | Gap | Severity |
|---|---|---|
| E-01 | `maxFrameworks` enforced in the browser only | **Critical** |
| E-02 | Entitlements never enforced on the server (F-14) | **Critical** |
| E-03 | Unsigned Stripe webhook (`billingRoutes.ts:20-31`) | **Critical (security)** |
| E-04 | No usage metering for storage/AI/telemetry | High |
| E-05 | No grace/suspension state model | High |
| E-06 | Demo default entitlements created in `BillingEntitlementsService.ts:74-78` | Medium (must be dev-only) |
| E-07 | Tier `maxFrameworks` values are not exposed to the customer before selection | Medium |

## 7. Decisions needed

- **C-14** — approve server-side enforcement of `maxFrameworks` (E1/E2) as part of this programme; full entitlement enforcement (E3–E8) can follow.
- **C-15** — approve the grace period length (proposed 14 days) and the read-only suspension behaviour.
- **C-16** — confirm no record is ever deleted on downgrade (recommended: never; export-only).
