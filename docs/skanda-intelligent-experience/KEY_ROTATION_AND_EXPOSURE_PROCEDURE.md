# SKANDA GUIDED GRC EXPERIENCE (AGX) — Master Key Rotation & Exposure Mitigation Procedure

| Field | Value |
|---|---|
| Document ID | `AGX-4-ROT-001` |
| Title | HMAC Master Secret Rotation, Exposure Containment & Operator Procedure |
| Phase | `[AGX-4]` Security Architecture |
| Governing Directive | `AGX-MASTER-EXEC-001` (Section 8.6) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Status | Authoritative Operator Procedure |

---

## 1. Immediate-Exposure Assessment

### 1.1 Root Cause & Exposure Context
Prior to Phase AGX-4, `server/services/PolicyAcknowledgementSecurityService.ts` contained a hardcoded fallback string literal (`'skanda-enterprise-ack-hmac-master-key-2026'`) in source code. 

Because this string literal was present in git history and public source code:
* **Any signature generated using the fallback secret is forgeable by anyone with repository access.**
* Such signatures cannot provide mathematical non-repudiation during an external ISO 27001 or SOC 2 audit.
* In accordance with the Immediate-Exposure Rule (Section 3.5 & Section 8.6), all historical signatures signed under the fallback must be treated as `VERIFIED_LEGACY_KEY` (Low Assurance).

---

## 2. Operator Checklist & Environment Hardening (Owner Actions)

The following actions are reserved strictly for human operators and deployment administrators:

1. **Verify Environment Master Secret:**
   - Ensure every deployment environment (development, staging, production) has an explicit, high-entropy 32+ character master secret configured in the environment variable:
     ```bash
     export SKANDA_POLICY_ACK_HMAC_SECRET="<generate-random-32-byte-hex-or-base64-secret>"
     ```
2. **Audit Legacy Record Population:**
   - Execute an authorized database query on production read-replicas to count how many acknowledgement records exist in `policy_acknowledgements`.
   - Records created with missing key versions should be flagged for re-attestation during the next annual policy review cycle.
3. **Configure Legacy Key Support (If Historical Records Exist):**
   - If historical records must remain verifiable under low assurance, configure the legacy key in environment:
     ```bash
     export LEGACY_POLICY_ACK_HMAC_KEYS='{"v1-legacy": "<legacy-secret-value>"}'
     ```
   - Crucially: Never restore the hardcoded literal in source code.

---

## 3. Zero-Downtime Master Key Rotation Procedure

When rotating active master secrets (e.g. from `v1` to `v2` or following an annual rotation schedule):

1. **Step 1: Generate New High-Entropy Master Secret**
   ```bash
   openssl rand -hex 32
   ```
2. **Step 2: Stage New Key in Keyring Configuration**
   Deploy configuration containing both the active key and the new key version:
   ```bash
   SKANDA_POLICY_ACK_KEY_VERSION="v2"
   SKANDA_POLICY_ACK_HMAC_SECRET_V2="<new-secret>"
   SKANDA_POLICY_ACK_HMAC_SECRET_V1="<previous-secret>"
   ```
3. **Step 3: Service Automatic Version Dispatch**
   - The refactored `PolicyAcknowledgementSecurityService.ts` signs all net-new records using `currentKeyVersion` (`v2`).
   - Verification requests inspect the `keyVersion` embedded in the record metadata and dispatch to the corresponding master key in the keyring.
4. **Step 4: Retirement Schedule**
   - After the statutory retention period (or after all active campaigns under `v1` are superseded), retire the older key version from the keyring.
