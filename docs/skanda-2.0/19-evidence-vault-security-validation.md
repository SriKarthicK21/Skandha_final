# SKANDA 2.0 – Evidence Vault Security & Cryptographic WORM Validation
**Document Reference:** `docs/skanda-2.0/19-evidence-vault-security-validation.md`  
**Execution Gate:** Gate 2.1 – Workstream 4 Deliverable  
**Timestamp:** 2026-11-13T11:10:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform an independent technical due-diligence review of the SKANDA evidence ingestion, validation, and storage pipeline. Validate file signature verification, malware scanning integration, archive extraction security, path traversal defenses, partitioned object storage, and authoritative server-side SHA-256 hashing. Critically evaluate the technical limitations of SQLite database triggers and HMAC hash chains, clearly distinguishing between tamper evidence, tamper resistance, true immutability, and regulatory retention, and specify production external anchoring mechanisms.
- **Sources Inspected:**
  - `server/services/SecureEvidenceService.ts:1-260` (Evidence ingestion, MIME, magic bytes, hashing)
  - `server/services/CryptographicWormLedger.ts:1-180` (Merkle tree calculation and WORM blocks)
  - `server/services/EnterpriseAuditService.ts:1-240` (HMAC hash chaining and trigger validation)
  - `server/canonicalGrcRoutes.ts:170-220` (`/upload-secure` endpoint handler)
  - RFC 3161 (Internet X.509 Public Key Infrastructure Time-Stamp Protocol)
  - SEC Rule 17a-4(f) / FINRA Rule 4511 (Requirements for Electronic Storage Media)
- **Key Findings:**
  1. **Authoritative Hash Principle:** The server MUST calculate the authoritative SHA-256 integrity hash from the received binary byte stream. A client-provided hash must be treated strictly as a pre-flight transmission verification parameter to detect network corruption; it can **never** be trusted as proof of evidence integrity.
  2. **The "WORM Trigger" Fallacy:** SQLite triggers prohibiting `UPDATE` and `DELETE` on `audit_ledger` provide **tamper evidence**, not **hardware immutability**. Any administrator with OS-level file access to `data/skanda.sqlite` can open the file using raw SQLite binaries, drop triggers, modify records, or alter the file with a hex editor. True immutability requires hardware-level or cloud-enforced WORM storage (e.g. AWS S3 Object Lock in Compliance Mode).
  3. **Malware Scanning Gap:** `SecureEvidenceService.ts:154` currently checks only for the EICAR test string in memory. Production SaaS deployment mandates integration with an active ClamAV daemon or cloud anti-malware API.

---

## 1. Authoritative Server-Side Hashing & File Ingestion Architecture

```mermaid
flowchart TD
    Client[Client Browser] -->|1. Web Crypto API: Calculate Client Hash| PreHash[Client SHA-256: h_client]
    Client -->|2. Multipart Stream + h_client| API[Express Ingestion Gateway]
    
    subgraph ServerValidation [Authoritative Server Security Pipeline]
        API --> MagicCheck[3. Inspect Magic Bytes vs MIME Type]
        MagicCheck --> MalwareScan[4. ClamAV Daemon Stream Scan]
        MalwareScan --> ServerHash[5. Server Authoritative Hash: h_server]
    end
    
    ServerHash --> HashCompare{h_client == h_server?}
    HashCompare -- No (Corrupted) --> Reject[HTTP 422: Transmission Integrity Failure]
    HashCompare -- Yes (Verified) --> WriteStorage[6. Write to Isolated Tenant S3 Bucket / Disk]
    WriteStorage --> WORMBlock[7. Seal h_server in Cryptographic Audit Ledger]
```

### 1.1 Golden Rule: Server-Side Authoritative Hashing
- **Non-Negotiable Contract:** The server reads the raw binary buffer or stream and computes:
  $$\text{SHA-256}_{\text{authoritative}} = \text{crypto.createHash('sha256').update(buffer).digest('hex')}$$
- The client-provided hash (`req.body.clientSha256`) is used **solely** to verify that transmission corruption did not occur between browser and server. If they differ, the upload is aborted with HTTP 422. The database record `evidence_records.sha256_hash` stores **only** the server-computed hash.

### 1.2 File Signature & Magic Bytes Validation
Relying on file extensions (`.pdf`, `.png`) or client-declared `Content-Type` headers allows trivial spoofing. The server inspects the first 16 bytes of the binary buffer:

```typescript
export function validateMagicBytes(buffer: Buffer, declaredMime: string): boolean {
  if (buffer.length < 4) return false;
  
  // PDF: %PDF- (0x25 0x50 0x44 0x46)
  if (declaredMime === 'application/pdf') {
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
  }
  // PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (declaredMime === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
  }
  // JPEG: 0xFF 0xD8 0xFF
  if (declaredMime === 'image/jpeg') {
    return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  }
  // Reject executables disguised as documents (MZ header: 0x4D 0x5A)
  if (buffer[0] === 0x4D && buffer[1] === 0x5A) {
    return false; // Windows PE/EXE binary rejected immediately
  }
  return true;
}
```

### 1.3 Path Traversal & Partitioned Storage Security
- **Path Traversal Defense:** Filenames are sanitized via `path.basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_')`.
- **Storage Isolation:** Files are written strictly inside `STORAGE_ROOT/{tenant_id}/{year}/{hash_prefix}/{evidence_id}.bin`.
- The storage path is asserted using `path.resolve(targetPath).startsWith(path.resolve(STORAGE_ROOT, tenantId))`. Any attempt to escape the tenant directory (e.g. via `../../etc/passwd`) throws a `SecurityException` and terminates the request.

---

## 2. Rigorous Differentiation: Tamper Evidence vs Immutability

It is vital to maintain engineering accuracy regarding what database mechanisms can and cannot guarantee:

```
+--------------------------------------------------------------------------------------------------------+
|                               FOUR LEVELS OF DATA INTEGRITY & IMMUTABILITY                             |
+---------------------+-----------------------------------------+----------------------------------------+
| LEVEL               | TECHNICAL MECHANISM                     | GUARANTEES & VULNERABILITIES           |
+---------------------+-----------------------------------------+----------------------------------------+
| **Level 1:**        | SHA-256 HMAC Hash Chains,               | Detects if data was altered after the  |
| Tamper Evidence     | Merkle Tree Roots, Audit Ledger Hashes  | fact. Vulnerability: Does not prevent  |
|                     |                                         | an attacker from deleting the entire   |
|                     |                                         | database or recalculating the chain.   |
+---------------------+-----------------------------------------+----------------------------------------+
| **Level 2:**        | SQLite Triggers, PostgreSQL RLS         | Blocks application users and standard  |
| Tamper Resistance   | Prohibiting UPDATE/DELETE, RBAC Gates   | API queries from mutating records.     |
|                     |                                         | Vulnerability: OS root administrator   |
|                     |                                         | or DB superuser can bypass triggers.   |
+---------------------+-----------------------------------------+----------------------------------------+
| **Level 3:**        | AWS S3 Object Lock in Compliance Mode,  | Enforced by storage kernel / hardware. |
| True Immutability   | WORM Optical Disks, Hardware Security   | Even root cloud administrators CANNOT  |
| (Hardware / Cloud)  | Modules (HSM), Write-Once Storage Units | delete or overwrite files until the    |
|                     |                                         | retention period expires.              |
+---------------------+-----------------------------------------+----------------------------------------+
| **Level 4:**        | Legal Hold Engines, SEC Rule 17a-4,     | Business & legal policy layer. Suspends|
| Regulatory Retention| FINRA 4511, Automated Expiry Deletion   | automated deletion schedules during an |
|                     |                                         | active litigation or regulatory audit. |
+---------------------+-----------------------------------------+----------------------------------------+
```

### Architectural Statement:
SKANDA 2.0's SQLite triggers and HMAC chains provide **Level 1 (Tamper Evidence)** and **Level 2 (Tamper Resistance)** within the application boundary. It must **never** be marketed to regulated customers (e.g. SEC-regulated brokers, healthcare providers) as Level 3 (Hardware Immutability) without configuring external cloud WORM object storage.

---

## 3. Production External Anchoring Architecture

To achieve independently verifiable tamper evidence that satisfies accredited ISO/IEC certification auditors without trusting the SKANDA database itself, the production architecture specifies **External Integrity Anchoring**:

```mermaid
flowchart LR
    Ledger[SKANDA WORM Audit Ledger] --> Merkle[Calculate Daily Merkle Root: Root_D]
    Merkle --> Anchor1[Anchor A: RFC 3161 Certified Time-Stamp Authority e.g. DigiCert / Sectigo]
    Merkle --> Anchor2[Anchor B: AWS S3 Object Lock Compliance Mode Daily Manifest]
    Anchor1 --> Cert[Signed Public Timestamp Token .tsr]
    Anchor2 --> S3Lock[Locked Immutable Object: Retain 7 Years]
```

1. **Daily Merkle Root Calculation:** Every 24 hours at 00:00:00 UTC, the system walks all evidence and audit records logged that day, generating a canonical SHA-256 Merkle root ($R_{\text{day}}$).
2. **RFC 3161 Timestamp Authority (TSA) Token:** The root is submitted via standard HTTP TSP protocol to an accredited external Time-Stamp Authority (e.g. DigiCert, Sectigo, or Swisscom). The TSA signs the hash with its public key and returns an RFC 3161 Time-Stamp Response (`.tsr`) token containing a legally binding, cryptographically verified date and time.
3. **Auditor Verification:** An external auditor can independently verify the `.tsr` token using OpenSSL (`openssl ts -verify -in root.tsr -queryfile root.tsq -CAfile tsa_root.pem`) without having to trust SKANDA's internal servers.

---

## 4. Evidence Retention, Expiry & Legal Hold Lifecycle

```
+--------------------------------------------------------------------------------------------------------+
|                                    EVIDENCE RETENTION STATE MACHINE                                    |
+---------------------+----------------------------------------------------------------------------------+
| LIFECYCLE STATE     | SYSTEM BEHAVIOR & REGULATORY ACTION                                              |
+---------------------+----------------------------------------------------------------------------------+
| **1. ACTIVE FRESH** | Artifact valid; linked control evaluates as OPERATING_EFFECTIVELY.               |
| **2. EXPIRING SOON**| T-30 / T-15 days before expiry: System alerts Control Owner and logs task.       |
| **3. STALE EXPIRED**| T-0 days: Artifact marked STALE; linked control downgraded to ATTENTION_REQUIRED.|
| **4. LEGAL HOLD**   | Overrides all deletion schedules; artifact cannot be deleted or purged even      |
|                     | if tenant is offboarded until Legal Hold flag is formally lifted by General      |
|                     | Counsel with electronic signature.                                               |
| **5. REGULATORY**   | 7-Year Statutory Archive (ISO 27001 Clause 7.5.3, SOC 2 CC6.8): Retained in     |
|    **ARCHIVE**      | cold storage before zero-fill cryptographic purge.                               |
+---------------------+----------------------------------------------------------------------------------+
```
