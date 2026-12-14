# PHASE 0: Architecture and Governance Findings, REV2

> **Supersession:** this revision supersedes `PHASE_00_ARCHITECTURE_GOVERNANCE_FINDINGS.md` (SHA-256 `7623cfdecbd21454…`), which is unchanged. **Rows PF-01…PF-19 and the ADR table of the original remain valid except as amended below.**

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.
- **Rules:** no re-rating; secret values never shown.

## 1. Amendments to existing rows

| Row | Amendment | Evidence |
|:--|:--|:--|
| PF-10 (ASA-02) | Severity: **P2 in the origin record** (`docs/ztna/advanced-security-assessment.md:38`, `a95934d4…`); **P1 in the L9C register**. Both kept. **Behaviour (VBE):** with patch L9C-A applied, 15 suites refuse to start under the default test environment ("JWT_SECRET is not set … SKANDA_ENV resolved to production"), as designed. A test and development environment setting must accompany the fix. **Desktop edition:** `electron/main.ts:102` sets `NODE_ENV=production` without supplying `JWT_SECRET` (VBI), so the current code already refuses there. That gap is outside the six authorized files. | `v3/runs/L4_cur3_A/results.tsv`; `electron/main.ts` |
| PF-11 (start-up DDL) | **Now VBE on a disposable database:** a restart against an existing schema missing the 4 HIPAA tables silently re-created them and 4 indexes (47/31 → 51/35). Effect on the real database: INFERRED. | `v3/runs/startup/M5_*.schema.json` |
| PF-14 (ZTNA guard) | VBE: default lazy access is refused (`PERSISTENCE_UNAVAILABLE`, 19 objects missing). With opt-in on an allowlisted scratch path: 8 tables, 16 indexes, 8 triggers. Patch L9C-D closes the repository-data-directory gap (L3 4/4). | `v3/runs/startup/M4_*` |
| PF-15 (driver) | Active driver in every run: `better-sqlite3` 11.10.0 / SQLite 3.49.2 on Node v22.23.5 (VBE). Silent fallback to `node:sqlite` remains possible in code (`sqliteManager.ts:19–48`). ADR-007 line 19 states that production ZTNA writes are refused on the experimental driver. | `v3/runs/*/driver.json` |
| PF-19 (webhook) | VBE end to end: current tree 16/20 (fails W03, W04, W06, W19); with v2, 20/20; no secret or signature in the server log | `v3/runs/v3e2e_*/client.json` |

## 2. New findings

| ID | Finding | Evidence | Owning platform / module | Severity at source | Status |
|:--|:--|:--|:--|:--|:--|
| PF-20 / **GOV-CSS-01** | ZTNA modified the shared platform stylesheet `src/index.css` (45 lines, 15 dark-surface scope rules) without a platform UI owner's approval. Other unattributed edits in the same file continue (Layer U, 325 lines). | `v3/css/origin_summary.txt` (`e021b960…`); conflict register F1 | ZTNA (Layer Z); platform UI | Not rated (new) | OPEN |
| PF-21 / **TEST-SAFETY-01** | Five suites read, copy or open `<cwd>/data/skanda.sqlite`, so running them in the real tree reads the authoritative database. The probe cannot see plain file copies; only SQLite opens are captured. | Conflict register F3 | AI Guardian; control mapping; onboarding | Not rated (new) | OPEN |
| PF-22 / **DEP-22** | Unassessed registry dependency `22@0.0.0` added to `package.json` and the lockfile (unstaged), installed in the real `node_modules` since 2026-11-17 | `git diff HEAD -- package.json package-lock.json` | Platform (`package.json`) | Not rated (new) | OPEN |
| PF-23 | **`.dev-jwt-secret` record.** The real `data/.dev-jwt-secret`: 96 B, mtime 2026-10-30 12:22, created on disk 2026-11-16. **PRE_EXISTING, IGNORED** (`.gitignore:18` `data/.*secret*`), **LOCAL**: tracked 0, staged 0, commits in any ref 0 (VBE). Written by `authMiddleware.ts:85–93` with `mode: 0o600`; on Windows that mode does not restrict access, and ACLs are inherited from the user profile (VBE, `icacls` on a disposable copy). **Disposable environments:** 10 separate files were generated, one per environment; none equals the real file (`cmp` exit 1); no two are identical. Separation is by path only. **Leakage:** `grep -rqF -f <secret>` against all evidence, the deliverables and the build outputs returned exit 1 (no match) for all 11 secret files (`v3/secret_checks.out`, `SECRET_CHECK_EXPORT_REV2.txt`). | As stated | Platform authentication | Linked to ASA-02 | Recorded; no change made |

## 3. Database and runtime limitations (v3 §6)

| Item | Verified code behaviour | Inferred effect on real databases |
|:--|:--|:--|
| Runtime | Node v22.23.5 (intended: Node 22, `engines >=22 <24`); the host default is Node 26.13.0, outside the range | — |
| Driver | `better-sqlite3` active; silent fallback possible in code | A host where `better-sqlite3` fails to load would run on `node:sqlite` without warning (INF) |
| PostgreSQL tests | `migration-013.pg` SKIPPED itself: **NOT_EXECUTED** (no PostgreSQL) | No PostgreSQL compatibility claim |
| Migration 013 | Not executed against any database in this session | — |
| Start-up DDL | M1–M5 results (conflict register §A) | Start-up adds platform and HIPAA objects to any database the server opens (INF) |
| ZTNA guard vs ADR-010 | The guard refuses the ADR-010 runtime path by default (VBE) | ADR-010 has no approved production creation path |
| Migration ownership | ZTNA schema: ZTNA (no governed path, Z7P-F-05). Platform start-up DDL: platform database. HIPAA/PCI DDL and migration 017: HIPAA/PCI. Onboarding 018: onboarding. Proposed 019 (`ztna_webhook_credentials`): AI Guardian proposal. Numbering: CF-DEC-07 (platform). | — |

## 4. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- platform security owner (PF-01…PF-10, PF-23);
- platform database owner (PF-11, PF-15);
- platform UI owner (PF-20);
- TEST-SAFETY-01 owners;
- the `package.json` owner (PF-22);
- ADR-010 disposition.

**External dependencies:** KMS; PostgreSQL; WORM storage; independent review; browser permission for visual checks.

**Assumptions:** as marked INF.

**Residual risk:** start-up schema mutation on the real database (INF); TEST-SAFETY-01 if those suites are run in the real tree.
