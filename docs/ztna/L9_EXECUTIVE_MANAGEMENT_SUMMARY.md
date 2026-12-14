# L9 Executive Management Summary: ZTNA Item 7

**Recommendation: NOT_RECOMMENDED** for production or staging. This is an AI executor's self-review, not an approval or an independent certification.

## Immediate action

**Do not restart the development server or start the application from the working tree** until the database safety guard is applied.

The current code can create tables, indexes and triggers in the live development database `data/skanda.sqlite` without an approved migration. This was confirmed on disposable copies of the code. The fix is ready as a patch and needs your authorization to apply.

## Completed

- **Database safety:**
  - risk confirmed by test;
  - guard built (schema changes only by explicit opt-in on approved paths, never in production; jobs off by default);
  - verified 12/12 against 4/12 without it.
- **Audit-service change (shared module):** compatibility checked. TypeScript is unchanged, and other programmes' 22 test files are unchanged. A related robustness defect was found and fixed in the patch.
- **JWT:** the production start command (`npm start`) was shown to run with a development signing secret. Production mode with `NODE_ENV=production` refuses correctly. The client bundle contains no signing secret.
- **Webhook:** the fix is validated (20/20 plus the missing-secret case) and awaits the owning team.
- **Final validation:** 213/213 tests, three consecutive runs, no flakiness. Production front-end and server builds succeed.

## Unresolved risks

| Risk | Severity | Owner |
|:--|:-:|:--|
| Schema changes on the live database at start or first use (guard not yet applied) | P0 | Repository owner (authorize the guard); Migration Owner |
| Development JWT secret under `npm start`; hard-coded NDA signing fallback | P1 | Platform authentication |
| Experimental database driver used automatically in production code; supported runtime (Node 22) not validated | P1 | Platform |
| Shared audit-service change made without the owner's recorded authorization | P1 | Audit-service owner |
| Webhook verification not integrated | P1 | Webhook team |
| Live database state unknown (possible prior schema changes; baseline mismatch) | P1 | Repository owner |

## Decisions requiring management authorization

| Decision | Owner |
|:--|:--|
| Apply the database safety guard to the working tree (ZDR-10) | Repository owner |
| Permit Node 22 for validation (ZDR-14) | Repository owner |
| ZTNA migration path and Migration Owner (ZDR-02) | Engineering management |
| Audit-service change: accept or revert (ZDR-12) | Audit-service owner |
| ASA-02 remediation and secret rotation; confirm where the development secret was used (ZDR-13) | Platform authentication owner |
| Webhook integration and legacy mode (ZDR-04) | Webhook team |
| AIG-DEC-007 shared RBAC (ZDR-16) | Platform Engineering Owner |
| ADR-010 and permissions; retention; performance targets; production engine (ZDR-01, ZDR-03, ZDR-05, ZDR-06) | Programme, DPO, product and platform |
| Staging owner, independent assessor, release approver (ZDR-07, ZDR-08, ZDR-09) | Management |

**Full report:** `docs/ztna/L9_ENTERPRISE_PRODUCTION_ASSURANCE_REPORT.md`.
