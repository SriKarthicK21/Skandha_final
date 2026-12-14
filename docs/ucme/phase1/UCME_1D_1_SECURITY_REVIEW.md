# SKANDA UCME: GOVERNED IMPORT SECURITY & AUDIT REVIEW
**Document Reference:** SKD-UCME-1D-1-SEC-REVIEW  
**Classification:** RESTRICTED — ENTERPRISE APPLICATION SECURITY AUDIT  
**Version:** 1.0.0  
**Release Gate:** **UCME-1D-1**  
**Author:** Principal Application Security Architect, Senior Database Security Engineer  

---

## 1. Executive Summary & Security Objectives

Stage **UCME-1D-1** delivers an ingestion pipeline that handles untrusted, external compliance datasets. The system treats every uploaded file as inherently untrusted, enforcing strict defensive controls before any record reaches validation, review, or publication.

---

## 2. Ingestion Defense-in-Depth Matrix

| Security Threat | Attack Vector / CVE Pattern | Defensive Control Implemented | Verification Evidence |
| :--- | :--- | :--- | :---: |
| **MIME / Extension Spoofing** | Executable renamed to `.json` or `.csv` | Content-based magic bytes detection (`detectContentType`) | Tested in `import-engine.test.ts` (Test 155) |
| **Prototype Pollution** | `{"__proto__": {"admin": true}}` | Recursive key rejection for `__proto__`, `constructor`, `prototype` | Tested in `import-engine.test.ts` (Test 156) |
| **Server-Controlled Field Forgery** | Attacker supplying `approved_by` or `version_number` in file | Immediate rejection via `assertNoServerControlledFields` | Tested in `import-engine.test.ts` (Test 157) |
| **Formula Injection (CSV/XLSX)** | Cells starting with `=CMD|' /C ...'` | Leading-quote escaping via `sanitizeFormulaInjection` | Tested in `import-engine.test.ts` (Tests 158-160) |
| **Denial of Service / Zip Bomb** | Giant or deeply nested JSON payloads | 10MB ceiling, 5,000 max records, max depth 5, bounded memory parse | Enforced in `fileSecurity.ts` |
| **Path Traversal** | Filenames like `../../etc/passwd` | Storage references use `crypto.randomUUID()`; filename is metadata only | Enforced in `importJobRepository.ts` |
| **SQL Injection / Code Eval** | Malicious clause text evaluated as SQL | 100% Parameterized queries; zero `eval()`, zero dynamic SQL interpolation | Verified across repositories |
| **Malware / Virus Evasion** | Silent pass without scanner | `SourceScanner` defaults to `NOT_SCANNED` and surfaces status to approvers | Enforced in `fileSecurity.ts` |

---

## 3. Four-Eyes Segregation of Duties Architecture

The import engine enforces the Four-Eyes principle at both service and repository levels:
1. **Author Set Tracking:** For every job, an immutable `AuthorSet` records:
   - `creatorId`: Actor who instantiated the job.
   - `uploaderId`: Actor who supplied the source payload.
   - `submitterId`: Actor who sealed and submitted the batch.
   - `editorIds`: Actors who revised content.
   - `resolverIds`: Actors who made duplicate/conflict determinations.
2. **Approval Exclusion:** When `approveJob` is called, `PolicyRegistry.assertCanApproveImport` matches `ctx.userId` and `ctx.email` against the author set. If any match occurs, the operation is blocked fail-closed with HTTP 403 `FOUR_EYES_IMPORT_VIOLATION`.
3. **No Break-Glass Bypass:** The engine provides zero bypass or self-approval fallbacks. If only one administrator exists, the job remains in `PENDING_APPROVAL` until an independent authorized reviewer acts.

---

## 4. Cryptographic Hash Binding & Time-Limited Approvals

Approvals do not represent open-ended permissions:
- **Canonical Content Binding:** The approver signs off on a specific SHA-256 hash computed over normalized, key-sorted JSON (`canonicalHasher.ts`). If any staged record is modified post-approval, publication aborts with `HASH_MISMATCH`.
- **Catalogue Version Pinning:** Approval binds to a specific `targetCatalogueVersion`. If the master catalogue advances before publication occurs, publication aborts and the job reverts to `CONFLICT_REVIEW`.
- **Time-to-Live (TTL):** Approvals carry an explicit `approvalExpiresAt` timestamp (default 72 hours). Expired approvals automatically lapse, returning the job to `PENDING_APPROVAL`.

---

## 5. Audit Ledger Cryptographic Hash Chaining

Every lifecycle event records a typed entry in `AuditLedger` (`cm_audit_log`):
- Format: `tenant_id | seq | actor_id | actor_role | action | entity_type | entity_id | before_state | after_state | correlation_id | at | prev_hash`
- Cryptographic Link: Each record’s `hash` incorporates the preceding record’s `hash`, forming an unbroken tamper-evident blockchain.
- Verified in `api-and-services.test.ts` (Test 49-51) and verified across all 10 import transitions.
