# SKANDA ENTERPRISE GRC — SECURITY ARCHITECTURE (OWASP ASVS L2)

**Document ID:** `SKD-CF-P1-010`  
**Target Standard:** **OWASP ASVS Level 2** + **OWASP API Security Top 10 (2023)**  
**Critical Dependency:** Authoritative `server/rbac/permissions.ts:636-637` remains **`OPEN_AWAITING_AIG-DEC-007`**. Sprint 1 routes fail closed via [`Phase1PermissionContract.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/Phase1PermissionContract.ts) (`PROPOSED_UNMERGED`), while platform-wide RBAC merge remains a release blocker.

---

## 1. Platform Auth & Isolation Integration

1. **Authentication Consumption:** Consumes `authenticateTenant` (`HMAC-SHA256` JWT validation: `iss`, `aud`, `exp`, `nbf`, revocable session check `isSessionActive`). Zero parallel login/session code introduced.
2. **Authoritative Tenant Binding (`API1 BOLA / IDOR`):** `/api/v1/frameworks/v2/*` derives `tenantId` solely from `req.tenantContext.tenantId`. Cross-tenant resource probes (`/v2/activations/:id`) return `404 NOT_FOUND` identical to missing UUIDs. Backed by SQLite composite `(tenant_id, id)` FK + triggers (`phase-1-sprint-1-foundation.test.ts`).
3. **Separation of Duties (`API5 BFLA`):** `RELEASE_AUTHORITY !== operational actor` and `AI_*` identity rejection enforced at service + SQLite trigger `trg_ufe_release_sod_enforce`.
4. **Licence & Tier Non-Bypass (`API3 / API5`):** `tenantTier: 'ENTERPRISE'` and tenant admin flags cannot override `BLOCKED_ON_LICENSED_SOURCE`, `COMMERCIAL_LICENSE_REQUIRED`, or missing `permittedUses`.
5. **Input Validation, SQLi & Export Safety (`ASVS V5`):** Parameterized SQLite queries (`?` / `@name`), allowlisted `sortBy` dictionary (`CATALOG_SORT_ALLOWLIST`), placeholder SHA-256 rejection (`isPlaceholderSha256`), and non-reproducible error messages (`503`/`422`/`403`/`404`).
6. **SSRF Defences (Future Official Fetches — `ASVS V12.6 / API7`):** Outbound source retrieval (currently disabled in Sprint 1; offline synthetic fixtures only) must restrict schemes to `https://` and allowlisted official hosts (`ecfr.gov`, `csrc.nist.gov`, `eur-lex.europa.eu`, `mas.gov.sg`, `meity.gov.in`) without following redirects to private RFC1918/link-local CIDRs.
7. **Encryption at Rest Disclaimer:** SQLite uses host filesystem encryption controls (`data/skanda.sqlite` never touched); application-level KMS/CMK encryption remains unimplemented (`CF-DEC-09`).
8. **Sensitive Data & Evidence Pipeline (`CF-DEC-08`):** `RegulatedDataScreener` blocks PAN/ePHI/SSNs offline; live route upload screening (`UNIT-05`) awaits Quarantine Owner & workflow authorization.

---

## 2. OWASP API Top 10 & ASVS L2 Traceability

| Control | Mechanism & Verification Evidence |
| :--- | :--- |
| **ASVS V2 / V3 & API2:** Auth & Sessions | `authenticateTenant` (`authMiddleware.ts`), `401` on missing/tampered token (`phase-1-sprint-1-foundation.test.ts`) |
| **ASVS V4 & API1/API5:** Access Control & BOLA | `requirePhase1Permission` fail-closed on unknown roles + SQLite composite FK/triggers + uniform `404` |
| **ASVS V5:** Input Validation & Provenance | Strict SHA-256 regex + `isPlaceholderSha256` block + parent DAG order enforcement |
| **ASVS V10 / Integrity:** Tamper-Evident Logs | Append-only triggers on `ufe_audit_log`, `ufe_domain_outbox`, `ufe_requirement_history` |
