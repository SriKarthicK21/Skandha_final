# SKANDA-AI-GUARDIAN-EXEC-003 — Phase 0.6 CISO Security Escalations (`A4`)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P06-ESCALATIONS` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.6 (`directive v2.0`, §5 A4 & §12.2) |
| **Timestamp (IST)** | `2026-12-03T09:10:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Escalation Target** | **CISO / Information Security Head** |
| **Trigger Impact** | Unresolved **`High`** A4 patterns trigger **`BLOCKED_BY_REPOSITORY_GOVERNANCE`** (Exit Rule §12.2) |

*(Note: "Unattributed" means working-tree provenance has not yet been confirmed by a human owner; no malicious intent is inferred.)*

---

## `ESC-06-01` — Potential Unauthorised Security-Relevant Change: Unauthenticated Env-Flagged `/dev-unlock` & `/security-config` Endpoints + PII Login Logging (`High`)

- **Affected File:** `server/authRoutes.ts` (`WT SHA-256`: `362c0db8b08d81b01bf68e663de4b4d8e26beae678317f1038b4b01d63e965ad`; `HEAD blob`: `5cc94da`) + paired public allowlist in `server.ts:161-162` (`PUBLIC_API_PATHS`).
- **Evidence Extracts:** [`evidence/authRoutes_unstaged.patch`](./evidence/authRoutes_unstaged.patch) (`sha256: 2acf2d2552ea817e3f756d7d2b294e0dcc8fa753e9deb3afdf807dc3a11c30d9`, `L75-108` / WT `L157-189` & `L51-54` / WT `L88-90`) and `server/services/AuthSessionService.ts:290-324`.
- **Observed Behaviour (`[VERIFIED FACT]`):**
  1. `POST /api/v1/auth/dev-unlock` is registered on `authRouter` and added unauthenticated to `PUBLIC_API_PATHS` (`server.ts:162`). When `NODE_ENV` is neither `'production'` nor `'staging'` AND `SKANDA_ALLOW_DEV_UNLOCK === 'true'`, any unauthenticated caller can clear `failedAttempts`, clear `lockedUntil`, and delete IP rate-limiting state (`loginAttempts.delete(clientKey)`) for any supplied `req.body.email`.
  2. `GET /api/v1/auth/security-config` (`PUBLIC_API_PATHS`, unauthenticated) discloses `devUnlockAllowed`, runtime `NODE_ENV`, KDF configuration, and session lifetime parameters.
  3. `POST /login` stdout logging (`L88-90`) emits user `email`, client `ip`, and partial `sid` prefix.
- **Ratings:** Authentication & Privilege-Escalation Impact: **`High`** (`ENV`/debug-flag unauthenticated lockout/rate-limit bypass + config exposure); Tenant-Isolation Impact: **`Low`**.
- **Required CISO Action & Containment Recommendation (`[PROPOSED DECISION]`):** Confirm whether these unattributed changes are deployed in any host/dev/test instance (confirm zero non-local exposure and that `SKANDA_ALLOW_DEV_UNLOCK` is unset), strip `/dev-unlock` from non-local routes or gate behind local loopback + admin auth before merging, and remove user `email`/IP PII from auth logs.

---

## `ESC-06-02` — Potential Unauthorised Security-Relevant Change: Unattributed `PERMISSION_EQUIVALENCE_MAP` Widening Coarse Permissions (`High`)

- **Affected File:** `server/middleware/rbacMiddleware.ts` (`WT SHA-256`: `4236b0fafc4533cdf8263eb04f0692cb4454106ab20d371c2f1a3c860ea7576b`; `HEAD blob`: `3f57d68`).
- **Evidence Extract:** [`evidence/rbacMiddleware_unstaged.patch`](./evidence/rbacMiddleware_unstaged.patch) (`sha256: 4cb18b15824314fdc3ca21c14ed910451e0a2fafff62a56753bf8ba6fa57c700`, `L14-50` / WT `L47-84`).
- **Observed Behaviour (`[VERIFIED FACT]`):** Adds `PERMISSION_EQUIVALENCE_MAP` inside `requirePermission(permission)`:
  - Maps `'evidence.read'` <- `'external_auditor.evidence.read'`, `'audit.read'` <- `'external_auditor.engagement.read'`, `'report.read'` <- `'external_auditor.report.read'` & `'executive.report.read'`, and `'report.export'` <- `'external_auditor.report.export'`.
  - Maps `'capa.manage'` <- `'ciso.finding.approve'` and `'grc.remediation.execute'` (crossing finding-approval vs remediation-execution Segregation of Duties).
- **Security Risk:** Any backend route enforcing coarse `requirePermission('audit.read')`, `requirePermission('report.read')`, `requirePermission('report.export')`, or `requirePermission('capa.manage')` without independent engagement-assignment or SoD checks permits an `EXTERNAL_AUDITOR`, `EXECUTIVE_VIEWER`, or finding-approver role to pass authorization despite canonical `ROLE_PERMISSIONS` restricting `EXTERNAL_AUDITOR` strictly to scoped `external_auditor.*` access.
- **Ratings:** Authentication & Privilege-Escalation Impact: **`High`** (cross-role coarse permission widening); Tenant-Isolation Impact: **`Low`**.
- **Required CISO Action & Containment Recommendation (`[PROPOSED DECISION]`):** CISO & Engineering Lead to verify provenance and author intent of `PERMISSION_EQUIVALENCE_MAP`, audit every route using coarse legacy strings (`audit.read`, `report.export`, `capa.manage`), and confirm this unattributed WT change is neither deployed nor promoted without scoping/SoD tests.
