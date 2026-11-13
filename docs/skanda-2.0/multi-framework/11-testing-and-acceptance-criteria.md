# 11 — Testing and Acceptance Criteria

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Plan only.** No test written or executed. Targets are proposals. |
| Scope | Framework selection, activation, mapping, integrated roadmap, expansion, navigation, dashboard, entitlements. |

---

## 1. Acceptance criteria

| ID | Criterion (from the brief) | Test | Pass condition |
|---|---|---|---|
| AC-01 | One framework only | Select ISO 27001; activate; open the plan | Only ISO 27001 activities; no ISO 42001/SOC 2 references anywhere in the plan payload |
| AC-02 | Two frameworks | ISO 27001 + ISO 27701 | One plan; shared activities carry both references; no duplicate (template, artefact) pair |
| AC-03 | ISO 42001 only | Select ISO 42001 alone | AIMS activities only; no ISMS-only module links in Guided mode |
| AC-04 | ISO 27001 + SOC 2 | Select both | Shared controls listed once; SOC 2-specific evidence additions shown |
| AC-05 | ISO 27001 + ISO 42001 + GDPR | Select three | Plan counts reconcile: shared + partial + specific = total |
| AC-06 | SOC 2 only | Select SOC 2 alone | No ISO clause numbering used as if it were SOC 2 |
| AC-07 | Add a framework later | ISO 27001 active → add ISO 42001 | No re-onboarding; delta plan only; prior records unchanged |
| AC-08 | Reject / defer a recommendation | Reject ISO 27701, defer DPDP | No tasks generated; both remain visible with their status; not re-recommended without new evidence |
| AC-09 | Deactivate with history | Deactivate SOC 2 | Status `DEACTIVATED`, reason recorded, all evidence/assessments retained and queryable |
| AC-10 | No automatic activation | Select a framework, then stop | No activities, no requirement scope, no audit scope until approval |
| AC-11 | Activation record completeness | Approve an activation | Record has tenant, framework, version, date, owner, objective, scope, status, stage projection, review date |
| AC-12 | Truthful activation result | Approve with no mapped controls | Response contains computed zeros or `null` + reason; never `18`/`5`/`88` |
| AC-13 | Task completeness | Open any generated task | All eleven fields present (`04` §2) |
| AC-14 | No duplicate controls | Add a framework reusing 11 controls | Control count increases only by genuinely new controls; reused ones keep one record |
| AC-15 | Independence | Map one control to two frameworks | Each requirement has its own assessment and provenance; verifying one does not verify the other |
| AC-16 | Navigation by framework | Guided mode, ISO 42001 not active | AI Governance hidden; direct URL shows named explanation, not a redirect |
| AC-17 | Permission is not framework | User without `risk.read` in a tenant with ISO 27001 | Risk register blocked regardless of framework |
| AC-18 | Entitlement limit | Starter plan (1 framework) selects a second | Blocked server-side with the limit and upgrade path |
| AC-19 | Dashboard honesty | Two frameworks active | Each shows its own denominator; combined figure shows its formula |
| AC-20 | Status vocabulary | Complete a task | Requirement stays `Customer Declared`/`Evidence Pending` until verified; never auto-"Compliant" |

---

## 2. Automated suites

### 2.1 Unit

| Area | Cases |
|---|---|
| Selection state machine | Legal/illegal transitions; reject needs no reason, deactivate does; re-select after reject |
| Framework key resolution | All three vocabularies resolve to one catalog entry (`01` §3); unknown key → error, no default |
| Recommendation | Deterministic output for fixed discovery answers; rejected frameworks suppressed |
| Shared-activity classification | Shared/partial/specific assignments; conflict → `PROPOSED` |
| Plan dedupe | `(template, artefact)` key collapses duplicates; reuse bumps reference count |
| Activation result builder | Never emits a fallback number; missing data → `null` + reason |
| Entitlement limit | `-1` unlimited; boundary at exactly `maxFrameworks` |

### 2.2 Integration

| Area | Cases |
|---|---|
| Activation approval | Submit → approve → plan generated → audit events in order |
| SoD | Self-approval blocked for multi-user tenants; single-user exception recorded |
| Expansion | Delta plan created; prior assessment rows byte-identical; counts reconcile |
| Deactivation | Activities dispositioned; denominators change with a dated scope event |
| Agentless migration | Backfill produces `ACTIVE_LEGACY` only where owner/date exist; otherwise `DRAFT` |
| Mapping write | Unknown requirement code → 400; unknown framework → 400 |

### 2.3 Two-tenant isolation (every table and endpoint)

1. Tenant B cannot read, write, infer (via counts or ids) or replay Tenant A's selections, activations, mappings, plans or navigation.
2. Foreign activation id → `404`.
3. Body/query `tenantId` → `403 TENANT_MISMATCH`, audited.
4. Framework-scoped caches never cross tenants.

### 2.4 Navigation vs permission

For a matrix of 3 frameworks × 3 modes × 3 roles: hiding changes, effective permissions do **not** (hash comparison), and no write request is issued on mode or framework view change.

### 2.5 Data integrity

- `framework_code` FK/validation holds on every insert path.
- Unique partial index prevents two `ACTIVE` activations for the same framework/version.
- Deactivation never deletes rows (row counts before/after equal).
- Task `framework_references` always resolve to active or historical activations.

### 2.6 Migration

Forward + rollback on a copy: M1–M6 executed, counts reconciled, rollback restores the pre-migration schema and the `selected_frameworks` projection still drives the legacy UI.

---

## 3. Manual and visual checks

| Check | Detail |
|---|---|
| Selection screen | 390/768/1280/1440; long framework names; 26 items performant (virtualised list) |
| Dashboard | Two and three framework cards at 390 px; no horizontal scroll |
| Explanations | Hidden-module state, entitlement limit, deactivation warning |
| Accessibility | Keyboard selection, screen-reader labels on status chips, contrast, focus visible |
| Copy review | No certification claim; SOC 2 described as attestation; "shared" never presented as "no extra work" |

---

## 4. Usability study (proposed, not run)

8 participants (5 first-time, 3 experienced GRC), 60 minutes, tasks:

1. "Your customer asked for security proof — choose what you need." (select one framework)
2. "You also handle personal data — add what fits." (second framework, see reuse summary)
3. "Find out what is shared and what is new."
4. "Add AI governance without starting over."
5. "Find out why a screen is missing."

Targets (proposals): ≥ 90 % unaided task success; 0 participants believing a mapping equals compliance; ≥ 7/8 able to explain "shared vs additional"; SUS ≥ 75; time to select + understand the impact ≤ 6 min.

---

## 5. What is not tested at this gate

- No code exists for any of the above; nothing was executed.
- The three-framework limitation of `cross_framework_mappings` (`03` M-3) means AC-03…AC-06 are **blocked** until the constraint migration is approved.
- Expansion (AC-07) is blocked until framework activation persists (currently in-memory, `CoreComplianceAutomationEngine.ts:340-345`).
- Entitlement tests (AC-18) are blocked until server-side enforcement exists (`08` E-01/E-02; F-14).
