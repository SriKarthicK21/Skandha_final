# L9C Workstream H: Integrated Security Assessment

**Label:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. Mappings are self-assessment labels, not certification.

**References:** OWASP API Security Top 10 (2023); OWASP ASVS v4.0.3.

**Runtime:** Node 22.23.5 + better-sqlite3 11.10.0, disposable databases.

## 1. Scope

**ZTNA and the paths it depends on** (authentication middleware, audit service, database module, trust-center NDA tokens, webhook ingestion).

**Outside ZTNA**, recorded with owners and not assessed as ZTNA:

- platform MFA and identity provider (absent; ZTNA-011);
- the shared RBAC middleware (AIG-DEC-007);
- secret fallbacks in other modules (§4).

## 2. Results by area

| Area | Evidence (Node 22) | Result |
|:--|:--|:--|
| 1 Identity / authentication | JWT suite (20) plus adversarial (10) plus route security (16) | Algorithm confusion, issuer, audience, `nbf`, expiry and dev-key tokens rejected. **Open:** development trust under `npm start` (ASA-02, P1); no `exp` required (ASA-01); header key material ignored rather than rejected. Fixed by L9C-A (patch). |
| 2 Authorization | Route inventory, 403 matrix, unknown and malformed roles fail closed on decision routes | ZTNA PASS. Shared RBAC fallback: dependency (AIG-DEC-007). Four interim permission mappings (ZDR-01). |
| 3 Tenant isolation (two or more synthetic tenants) | Cross-tenant 404 byte-identical on every `:id` route; lists isolated; body `tenantId` ignored; analytics, evidence and decision isolation; cross-tenant replay NOT_FOUND; 0 cross-tenant references in concurrency runs | PASS. Timing measured in earlier runs (200 pairs, Δp50 −0.017 to +0.009 ms), not claimed equal. |
| 4 Data protection / cryptography | NDA suite (9) | **NDA seal: committed key on the `npm start` path (P0 criterion); JWT key reuse; delimiter collision; no `kid`; seal never verified.** Fixed by L9C-B (patch). |
| 5 Database safety | Guard (12) plus guard premise (3) | Default configuration and production refuse. **The opt-in with an allowlist covering the repository data directory is allowed (L9C-F-01, P1).** Fixed by L9C-D (patch). |
| 6 Integrity / concurrency | Ledger concurrency, integrity, audit double | PASS (0 duplicates; no phantom success) |
| 7 Ingestion (webhook) | 20 + 1 end to end | Current tree 16/20; v2 patch 20/20 (ZTNA-020, BLOCKED_ON_OWNER) |

## 3. OWASP mapping

| Risk / requirement | Status | Finding |
|:--|:--|:--|
| API1 BOLA / ASVS V4.2.1 | PASS (LOCAL) | — |
| API2 Broken authentication / ASVS V3.5.3, V6.4.1 | **FAIL** (current tree) | ASA-02, ASA-01 |
| API3 BOPLA / V4.2.1 | PASS (viewer allowlist in the tree) | — |
| API4 Resource consumption / V13.1.3 | Partial | Webhook parse before verification (ZTNA-020) |
| API5 Function-level authorization / V4.1.1 | PASS | — |
| API6 Sensitive business flows | PASS (replay step-up, idempotency, separation of duties) | NDA issuance is immediate and unauthenticated by design of the trust center (owner design; not assessed) |
| API7 SSRF / V12.6.1 | PASS by inspection | — |
| API8 Misconfiguration / V14.1.1, V14.2, V6.4.1 | **FAIL** | Silent experimental driver fallback (L9C-C); committed NDA key fallback; guard opt-in on the repository data directory; development JWT trust |
| API9 Inventory | PASS (route inventory test); duplicate mount ZTNA-025 (Low) | — |
| API10 Unsafe consumption | N/A (no providers) | — |

## 4. Repository-wide secret scan (presence only; `evidence/l9c/tree_scan.txt`)

**61 pattern hits in source** (docs and `node_modules` excluded).

| Pattern | Count | Locations / classification |
|:--|:-:|:--|
| Committed `process.env.*SECRET/KEY/TOKEN* ‖ '<literal>'` fallbacks | **8** | `server/trustCenterRoutes.ts:26` (assessed above, P0 criterion); `server/repositories/PolicyRepository.ts:274`; `server/services/aiGuardian/crypto/KeyProvider.ts:188`; `server/services/AuditorCleanRoomService.ts:60`; `server/services/EnterpriseSecretsManager.ts:117`, `:152`; `server/services/SecureEvidenceService.ts:44`; `tests/tenant-isolation/tenant-records.test.ts:47`. **The 6 outside ZTNA are not assessed here.** Owners: OWNER_NOT_ESTABLISHED. Each may meet the P0 criterion if reachable on a production path (ZDR-21). |
| AWS-key-shaped strings | 8 | Same-line example markers in `server/apiV1Routes.ts` (3), `server/repositories/JsonGrcRepository.ts` (2), `extension/tests/characterization.test.ts` (3). REVIEWER_JUDGEMENT: sample fixtures. |
| PEM private-key header | 1 | `extension/tests/characterization.test.ts` (test fixture) |
| Secret-like assignments | 44 | Mostly `scripts/` (20) and tests; plus `src/services/saas` (demo webhook secret, in the client bundle: L9-C-02) and `src/services/brandguard` (3). Not individually assessed. |

**Client bundle:** the L9 production-bundle scan (Node 26 build; carried forward) found no JWT or NDA signing material. Not rebuilt on Node 22 (see `L9C_NODE22_COMPATIBILITY.md`).
