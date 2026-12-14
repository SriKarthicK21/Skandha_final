# SKANDA AI GUARDIAN — Cryptographic & Governance Owner Action Register

| Metadata Field | Value |
|---|---|
| Program | SKANDA Enterprise AI Guardian (v2) |
| Phase | `[AIG-DLP-1.1]` Independent Security Verification & Remediation Closure |
| Document ID | `SKD-AIG-1.1-OAR-001` |
| Governing Directive | `SKANDA-AIG-DLP-1.1-VERIFY-001` (Section 2, WS-2.5) |
| Author | Principal Security Verification Engineer (Lineage: SAME_SESSION_AGENT) |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE OWNER ACTION REGISTER & TIMING CLASSIFICATION** |

---

## 1. Operating Rules & Classification Taxonomy

In strict compliance with Directive Section 2 WS-2.5:
1. **Completion Rule:** No item in this register may be marked `COMPLETED` without explicit documentary evidence supplied by the human user. All items default strictly to **`NOT_STARTED`**.
2. **Timing Classes:** Every owner action is assigned an enforceable timing gate:
   * `BEFORE_AIG_DLP_2_START`: Must be resolved before Phase AIG-DLP-2 begins.
   * `BEFORE_MERGE`: Must be completed before branch `ai-guardian/gate-3b` is merged to `master`.
   * `BEFORE_DEPLOYMENT`: Must be completed before staging or production deployment.
   * `BEFORE_ACTIVATION`: Must be completed before any capability is transitioned from `LOCKED` to `UNLOCKED`.

---

## 2. Authoritative Owner Action Matrix

```
+-----------------------------------------------------------------------------------------------------------------------------------------+
| OWNER ACTION REGISTER FOR CRYPTOGRAPHIC EXPOSURE, INFRASTRUCTURE & GOVERNANCE                                                           |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| Action  | Credential Category /  | Potential Exposure            | Authoritative        | Rotation /       | Timing        | Status     |
| ID      | Domain                 | Footprint                     | Issuer               | Remediation      | Class         |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-001 | KMS Master Key         | Commits 4be8d30, 2de8295,     | Corporate KMS / HSM  | Provision Cloud  | BEFORE_MERGE  | NOT_STARTED|
|         | Infrastructure         | eaa2b34 in git history        | (AWS / Azure KV)     | KMS Key ARN      |               |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-002 | Git History Cleanse    | Public/Private clones & forks | Repository Host      | Executive sign-off| BEFORE_MERGE | NOT_STARTED|
|         | Decision               | of Skandha repo               | (GitHub / GitLab)    | on git filter-repo|              |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-003 | Authoritative DB       | Ciphertext rows encrypted     | Database Admin       | Execute read-only| BEFORE_DEPLOY | NOT_STARTED|
|         | Legacy Record Count    | under legacy CBC key          | (DBA)                | counting query   |               |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-004 | Cloud Provider Secrets | Cloud connector credentials   | AWS / Azure / GCP    | Rotate all cloud | BEFORE_DEPLOY | NOT_STARTED|
|         | Rotation               | potentially stored in DB      | Identity Portals     | IAM keys at issuer|             |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-005 | Webhook Ingestion      | Inbound webhook signing       | IdP / EDR / SIEM     | Re-issue signing | BEFORE_ACTIV. | NOT_STARTED|
|         | Signing Secrets        | secrets across integrations   | (Okta, CrowdStrike)  | secrets per tenant|              |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-006 | PostgreSQL RLS         | Database multi-tenant RLS     | Cloud Database Team  | Provision PG 16  | BEFORE_DEPLOY | NOT_STARTED|
|         | Instance Provisioning  | policies offline in sandbox   | (RDS / Azure DB)     | disposable instance|             |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-007 | Legacy Key Config      | Deprecation & cleanup of      | Infrastructure Ops   | Unset legacy env | BEFORE_ACTIV. | NOT_STARTED|
|         | Decommissioning        | SKANDA_LEGACY_KMS_KEY         | Deployment pipeline  | after re-encrypt |               |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
| OAR-008 | Named Human Validator  | Gate 1-7 final production     | Executive Leadership | Appoint named    | BEFORE_MERGE  | NOT_STARTED|
|         | Appointment            | release authorization         | (CISO / Audit Lead)  | human validator  |               |            |
+---------+------------------------+-------------------------------+----------------------+------------------+---------------+------------+
```

---

## 3. Detailed Action Specifications

### `OAR-001`: Cloud KMS Provisioning & Key Hierarchy Integration
* **Credential Category:** Enterprise Master Key Encryption Key (KEK).
* **Potential Exposure:** The historical static literal in git history compromises all local dev encryption. Production requires a verified Cloud KMS key ARN.
* **Authoritative Issuer:** AWS KMS or Azure Key Vault.
* **Remediation Requirement:** Provision an asymmetric or 256-bit symmetric KMS key, assign a Managed Identity or IAM Role with `kms:GenerateDataKey` and `kms:Decrypt` permissions, and set `KMS_KEY_ARN` and `KMS_PROVIDER=AWS_KMS`.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** KMS Key Policy JSON, IAM Role ARN, and successful connectivity probe logs from deployment environment.
* **Timing Class:** `BEFORE_MERGE`
* **Status:** `NOT_STARTED`

### `OAR-002`: Repository Git History Remediation Strategy
* **Credential Category:** Repository Metadata & Historical Commits.
* **Potential Exposure:** Commits `4be8d30`, `2de8295`, and `eaa2b34` contain the static master key literal in commit history.
* **Authoritative Issuer:** GitHub / GitLab Repository Administrator.
* **Remediation Requirement:** Determine whether to rewrite history using `git-filter-repo` and force-push across all remotes, or to accept historical exposure and rely on total secret revocation at authoritative issuers.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Executive risk acceptance memorandum signed by CISO, or sanitized repository commit log verifying eradication of commit objects.
* **Timing Class:** `BEFORE_MERGE`
* **Status:** `NOT_STARTED`

### `OAR-003`: Authoritative Database Legacy Ciphertext Inventory
* **Credential Category:** Application Data at Rest.
* **Potential Exposure:** Undetermined volume of ciphertext stored in `data/skanda.sqlite` under the legacy AES-256-CBC format.
* **Authoritative Issuer:** Production DBA.
* **Remediation Requirement:** Execute the read-only counting script defined in `AIG_DLP_1_1_CRYPTOGRAPHIC_EXPOSURE_ASSESSMENT.md` Section 4 against a snapshot of the authoritative database. Record the exact number of rows across `tenant_integrations` and `connector_configs`.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Signed query output log showing counts per tenant.
* **Timing Class:** `BEFORE_DEPLOYMENT`
* **Status:** `NOT_STARTED`

### `OAR-004`: Third-Party Cloud Credential Rotation at Issuers
* **Credential Category:** External Cloud API Keys & Service Account Credentials.
* **Potential Exposure:** Any external API token or service account key that was encrypted and stored prior to Phase AIG-DLP-1.
* **Authoritative Issuer:** AWS, Microsoft Azure, Google Cloud, Salesforce, Slack, Jira.
* **Remediation Requirement:** Log into each external service console, generate new API keys/secrets, update the application records with the newly re-wrapped secrets, and immediately deactivate/revoke the old credentials at the issuer.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Deactivation timestamps and audit logs from external cloud provider security consoles.
* **Timing Class:** `BEFORE_DEPLOYMENT`
* **Status:** `NOT_STARTED`

### `OAR-005`: ZTNA Webhook Ingestion Credential Re-issuance
* **Credential Category:** Inbound Webhook Signing Secrets.
* **Potential Exposure:** Shared secret `ZTNA_WEBHOOK_SECRET` potentially known to multiple parties.
* **Authoritative Issuer:** Upstream IdP / EDR vendors (Okta, CrowdStrike, Azure AD, Cloudflare Access).
* **Remediation Requirement:** Re-issue unique, high-entropy 256-bit HMAC signing secrets per tenant. Configure upstream webhook dispatchers with per-tenant endpoint URLs or `X-ZTNA-Key-Id` headers.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Tenant integration registration records confirming independent signing secrets.
* **Timing Class:** `BEFORE_ACTIVATION`
* **Status:** `NOT_STARTED`

### `OAR-006`: Managed PostgreSQL Instance for RLS Validation
* **Credential Category:** Database Infrastructure.
* **Potential Exposure:** PostgreSQL Row-Level Security policies (RLS) remain unverified against a live database engine due to sandbox offline port 5432.
* **Authoritative Issuer:** Platform Cloud Infrastructure Team.
* **Remediation Requirement:** Provision a disposable PostgreSQL 16 container or managed instance; execute the DDL verification queries (`rolsuper`, `rolbypassrls`, `FORCE ROW LEVEL SECURITY`).
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Test execution log showing zero cross-tenant query leakage with non-owner role.
* **Timing Class:** `BEFORE_DEPLOYMENT`
* **Status:** `NOT_STARTED`

### `OAR-007`: Decommissioning of Legacy Decryption Configuration
* **Credential Category:** Legacy Runtime Decryption Key.
* **Potential Exposure:** Continued presence of `SKANDA_LEGACY_KMS_KEY` in environment variables.
* **Authoritative Issuer:** DevOps / Release Management.
* **Remediation Requirement:** Once all legacy ciphertexts are verified re-encrypted under the new envelope format, permanently delete `SKANDA_LEGACY_KMS_KEY` from all deployment manifests and remove legacy decryption code.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Deployment configuration diff showing removal of environment variable.
* **Timing Class:** `BEFORE_ACTIVATION`
* **Status:** `NOT_STARTED`

### `OAR-008`: Formal Appointment of Named Human Independent Validator
* **Credential Category:** Release Governance & Compliance Certification.
* **Potential Exposure:** Production release cannot be approved solely by automated agent reports or provisional defaults.
* **Authoritative Issuer:** Skanda Executive Board / Chief Information Security Officer.
* **Remediation Requirement:** Formally name an independent qualified human assessor (e.g. Lead Information Security Auditor or external QSA) with authority to review evidence and sign off on Gate 1.
* **Responsible Owner:** *[Pending Human Assignment]*
* **Verification Evidence Required:** Written executive appointment memorandum identifying the validator by name, role, and qualifications.
* **Timing Class:** `BEFORE_MERGE`
* **Status:** `NOT_STARTED`
