# 14 — Acceptance Criteria & Testing Strategy

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |

## 1. Test pyramid (target)

| Layer | Tooling (proposed) | Scope |
|---|---|---|
| Static | `tsc --noEmit`, ESLint (no raw `fetch` to `/api`, no literal secrets), schema lint | Every commit |
| Unit | Existing `tsx` suites → migrate to Vitest (keeps TS, faster, coverage) **[decision]** | Engines (risk, SoA, CAPA, roadmap DAG, metrics formulas) |
| Integration | Supertest against Express app with SQLite temp DB and PostgreSQL container | Repositories, migrations up/down, RLS |
| Authorisation & isolation | Generated suite from the route registry: every route × {no token, tenant B token, wrong department, wrong role, auditor outside window} | Must fail closed |
| AI | Golden sets, canary leakage, injection corpus (doc 11 §7) | Copilot releases |
| E2E | Playwright: scenarios A–F | Nightly + release |
| Non-functional | k6 load, ZAP DAST, dependency audit, restore test | Release |

## 2. Baseline (actual run, 2026-11-13)

Run on a disposable Linux copy of the working tree (Node 22.23.4, `npm ci --ignore-scripts` + `npm rebuild better-sqlite3`, no `.env`, empty `data/`).

| Suite | Result |
|---|---|
| brandguard-regression | 12/12 |
| map-visualization | 26/26 |
| cross-framework-compliance-engine | 13/13 |
| rbac-authorization | 47 passed |
| multilingual-localization-engine | 16/16 |
| implementation-orchestration-engine | 39/39 |
| risk-intelligence-reconciliation | 104/104 |
| iso42001-compliance-revalidation | 73/73 |
| ztna-policy-engine | 18/18 |
| ztna-cae-pipeline | 30/30 |
| ztna-security-verification | 16/16 |
| ztna-storage-policy | 5/5 |
| platform-audit-ledger | 5/5 |
| governance-foundation (not in `npm test`) | 5/5 |
| **Total** | **409 assertions, 0 failures** |
| `tsc --noEmit` | **152 errors** (64 in `PolicyDocxGenerator.ts`, 43 in `MySqlGrcRepository.ts`, rest spread) |
| Production build / bundle size | **Not run** in Phase 1 (time-boxed) — baseline to be captured at start of Phase 1.5 |

Gaps: no HTTP-level isolation tests outside ZTNA/ISO 42001; no E2E; no CI.

## 3. Acceptance criteria per phase

| Phase | Acceptance criteria (all must pass) |
|---|---|
| 1.5 | F-01–F-07, F-11, F-12, F-16 closed with tests; 0 undeclared routes; two-tenant suite green on every router; `tsc` 0 errors; CI green; existing 409 assertions green |
| 2 | Design tokens and components documented; WCAG 2.2 AA automated checks pass on component library; journeys signed off by product owner |
| 3 | New tenant can register, verify email, enrol MFA, choose mode, invite users; mode changes presentation only (permission tests unchanged) |
| 4 | Discovery persists across restart; every question offers "I'm not sure"; recommendations cannot affect records until approved (test) |
| 5 | No framework active without applicability confirmation; roadmap DAG blocks activities with unmet prerequisites; override requires permission + reason and appears in ledger |
| 6 | Status changes only via server-validated completion criteria and approvals; upload never changes control status; SoD enforced on approvals |
| 7 | All 375 legacy keys resolve; every sidebar capability reachable; Home metrics trace to records (formula endpoint) |
| 8 | 0 cross-tenant/department leaks on canary suite; 0 state changes from AI on adversarial suite; every answer has sources or states none; all interactions logged |
| 9 | Department Head cannot read/write other departments via API or DB; auditor access expires at engagement end |
| 10 | Expiry, review and reassessment jobs create tasks per tenant; escalation SLAs fire; drift creates draft findings only |
| 11 | No High/Critical open from pen-test; secrets manager in use; Stripe/webhooks verified; entitlements enforced |
| 12 | Scenarios A–F pass end-to-end; restore test within RTO; regression suite green |

## 4. Tenant-isolation & authorisation tests (must fail closed)

| Test | Expectation |
|---|---|
| Request without token to any non-public route | 401 |
| Tenant A token, resource ID from tenant B | 404 (no existence leak) |
| Tenant A token + `x-tenant-id: B` / `?tenantId=B` / body `tenantId: B` | 403 or ignored, never B data |
| Department Head (Finance) reads HR risk by ID | 404 |
| Auditor token after engagement end | 401 |
| Approve own submission | 422 SoD |
| SSE subscriber tenant A receives tenant B event | Never |
| Copilot query in tenant A for tenant B canary | Not returned |
| Evidence upload with `../` in any field | 400; no file outside tenant prefix |
| Webhook unsigned / wrong signature | 401 |

## 5. Progress-metric definitions (defensible calculations)

| Metric | Formula | Counts only |
|---|---|---|
| Framework implementation progress | approved roadmap activities ÷ applicable activities for that framework | Activities in `approved` state |
| Control implementation | controls with implementation attested **and** required evidence approved ÷ applicable controls (per SoA) | Approved evidence, unexpired |
| Control effectiveness | controls with passing effectiveness test in period ÷ implemented controls | Tests recorded by authorised tester |
| Evidence health | approved & unexpired ÷ required evidence items | — |
| Risk posture | count of risks above appetite (residual) by severity | Approved assessments |

No blended cross-framework percentage is shown without its formula; empty data shows "Not enough data yet", never a default.

## 6. Scenario validation (A–F)

| Validation item | A Startup | B SME/IT | C Enterprise | D Certified | E 27001+27701+42001 | F Multi-dept |
|---|---|---|---|---|---|---|
| Onboarding completion | Mode A full flow | Mode A + import | Mode B + SSO/SCIM | Mode C + certificate | Mode B multi-select | Mode B + departments |
| Workflow dependencies | 14-step gating | gating + override denied for analyst | override with reason | maintenance plan | shared clauses de-duplicated | dept-scoped activities |
| Permissions | 3 roles | 4 roles | all roles | auditor engagement | GRC roles | Dept Head ABAC |
| Tenant isolation | two-tenant suite in every scenario | ✓ | ✓ | ✓ | ✓ | ✓ + department |
| Evidence access | own uploads | reviewer SoD | bulk review | expiry/re-approval | one evidence → 3 frameworks | dept-only |
| AI retrieval security | canary | canary | canary | canary | canary | department canary |
| Approval workflows | policy, risk acceptance | SoA exclusion dual custody | all | CAPA effectiveness | per-framework SoA | dept evidence approval |
| Framework mapping | n/a | n/a | review flow | n/a | overlap view & review | n/a |
| Dashboard accuracy | formula endpoint vs fixture | ✓ | ✓ | ✓ | per-framework | per-department |
| Audit trail completeness | ledger verify | ✓ | ✓ | ✓ | ✓ | ✓ |
| Regression | full suite | ✓ | ✓ | ✓ | ✓ | ✓ |

## 7. Regression approach

1. Freeze current behaviour with characterisation tests for the 37 rendered components (smoke render per legacy key) and for API contracts of `/api/v1` before changes.
2. Every phase runs: static → unit → integration → isolation → E2E smoke; any red blocks merge.
3. Feature flags per phase; rollback = flag off + migration down script.
