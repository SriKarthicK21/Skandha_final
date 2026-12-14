# SKANDA AI GUARDIAN — D9: Enterprise Integrations Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D13` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D9 — Enterprise Integrations` (Deliverable #13) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Rule Compliance (§7 D9)
Assesses all 11 enterprise integration targets named in Directive §7 D9. Under the Evidence Rule (*"No integration counts as existing without code and test evidence"*), only verified code + executed test paths receive `IMPLEMENTED_TESTED`, and `OPERATIONAL_VERIFIED` cannot be awarded without external operational evidence (`ASM-03`).

---

## 2. Integration Verification Matrix (`FACT` Inventory)

| Integration Target | Verified Status | Auth Method & Code Presence | API / Protocol Requirements & Min Data Flow | Tenant Isolation, Error Handling & Dependencies |
|---|---|---|---|---|
| **1. Skanda AI Gateway** (`server/services/ai/gateway/*`) | `CODED_UNTESTED` (for AIG; `IMPLEMENTED_TESTED` in isolation for `GeminiProviderAdapter`) | Internal DI (`ProviderRouter`), `ModelRegistry`, `OutboundDataProtection`. Zero AIG callers today (`EVD-011`). | Receives only redacted/classified metadata if AIG opts in (`D8`). | Uses `RequestContext.tenantId` & `Mode P` fail-closed. Missing AIG integration tests (`AIG-GAP-016`). |
| **2. Skanda ZTNA** (`server/services/ztna/*`, `ZtnaWebhookVerificationService.ts`) | `DESIGNED` (minimal schema/lock overlap only) | `ZtnaWebhookVerificationService` imports `ActivationLockGuard` (`EXTERNAL_INTEGRATIONS`); `020_device_registry.sql:22` defines nullable `ztna_device_id` FK placeholder. | Intended linkage: correlate browser `aig_device_id` with ZTNA device posture (`ZtnaDeviceTrustService`). | **Zero code** links `ZtnaDeviceTrustService` or `ZtnaPolicyEngine` to AIG device enrolment/telemetry. |
| **3. Skanda Evidence Management** (`SecureEvidencePipelineService.ts`, `DurableAuditLedger.ts`) | `NOT_STARTED` (for AIG; `IMPLEMENTED_TESTED` for GRC platform) | Target: SHA-256 metadata + WORM block sealing on policy publish & high-severity incidents. | Minimised Class B event digests & JWS policy signatures -> immutable audit binder. | Zero calls from `PolicyService` or `TelemetryIngestionService` into `SecureEvidencePipelineService`. |
| **4. Microsoft Entra ID (Azure AD)** | `NOT_STARTED` | Requires OAuth2 Client Credentials / OIDC (`scimRouter` exists for core platform SCIM user sync, NOT AIG group policy scoping). | Read user-group & department membership (`Graph API /groups`) to resolve group-targeted AIG policies without storing full PII directory cleanly. | Requires Entra tenant consent, incremental delta sync, & mapping table under PostgreSQL RLS (`AIG-GAP-018`). |
| **5. Endpoint Management (Intune / GPO / Jamf)** | `NOT_STARTED` | Chrome/Edge ADM/OMA-URI policy templates (`ExtensionInstallForcelist`, `ExtensionSettings`, Chrome Enterprise Core). | Zero `.admx` / Intune JSON / OMA-URI deployment profiles exist in `extension/` or `docs/` ready for customer deployment. | Critical prerequisite (`ASM-02`): unmanaged install allows trivial user removal (`AIG-GAP-001`, `AIG-GAP-018`). |
| **6. Microsoft Sentinel / SIEM Platforms** | `NOT_STARTED` | Target: Data Collection Rule REST API (OAuth2) or Syslog/CEF/Signed HTTPS Webhook (`ZtnaWebhook` pattern). | Stream pseudonymised Class B `BLOCK`/`TAMPER`/`AUTH_FAIL` alerts (zero raw prompt text). | Requires `OutboxBrokerService` retry backoff + DLQ + tenant rate cap (`AIG-GAP-017`). Note: `telemetryMonitoringRoutes.ts:390-404` Jira/Slack entries are placeholder sensor statuses (`NOT_CONNECTED`), not outbound AIG delivery. |
| **7. Microsoft Defender (MDE / Defender for Cloud Apps)** | `NOT_STARTED` | Target: MDE Custom Indicator / Defender XDR API (OAuth2 Graph Security API). | Signal exchange: push risky compromised browser/endpoint status or consume unmanaged GenAI URL network events. | Zero code present (`NOT_STARTED`). Optional Enterprise Wave (`Roadmap Phase 5+`). |
| **8. Other SIEM / SOC Tooling (Splunk / QRadar / Datadog)** | `NOT_STARTED` | Target: Per-tenant Splunk HEC / Signed Webhook HMAC-SHA256 (`ZtnaWebhookVerificationService` outbound mirror). | Structured JSON Class B events (`ECS`/`OCSF` schema). | Requires `EnterpriseSecretsManager` vault-encrypted per-tenant webhook/HEC tokens (`AIG-GAP-017`). |
| **9. ServiceNow / ITSM** | `NOT_STARTED` | Target: OAuth2 / mTLS Table API. | Create security incident tickets on correlated critical AIG violations (`CAPA -> ITSM`). | Bidirectional status sync, retry/429 handling, and tenant field filtering (`AIG-GAP-017`). |
| **10. Jira (Atlassian)** | `NOT_STARTED` | Target: Jira Cloud OAuth2 / API Token (`telemetryMonitoringRoutes.ts:400` explicitly confirms `NOT_CONNECTED` placeholder). | Issue creation for SecOps/DLP policy violations & remediation SLA tracking. | Token stored via Vault/KMS `KeyProvider` (never plaintext `akv-wrap:hex`, `AIG-FND-003`). |
| **11. Slack & Microsoft Teams** | `NOT_STARTED` | Target: Signed Slack App / Teams Adaptive Card Webhook. | Near-real-time alert notifications for `BLOCK` spikes & `TAMPER_ALERT` (`no PII/prompts in channel messages!`). | Extend `brandguardNotificationService.ts` + tenant opt-in channel registry (`AIG-GAP-017`). |

---

## 3. Findings (`AIG-FND-*`), Gaps (`AIG-GAP-*`), Target Design & Maturity
- **Linked Findings & Gaps:** `AIG-FND-012` (`Intune/MDM`), `AIG-FND-018` (`Evidence/CAPA/Alerting`), `AIG-FND-023` (`AI Gateway`) -> Gaps **`AIG-GAP-016`**, **`AIG-GAP-017`**, **`AIG-GAP-018`**.
- **Target Design (Reuse First):** Leverage Skanda's `OutboxBrokerService.ts` for reliable delivery, `EnterpriseSecretsManager` / fixed Cloud KMS `KeyProvider` for connector credentials, `ZtnaDeviceTrustService` (`ztna_device_id`) for unified device posture, and `SecureEvidencePipelineService` for audit evidence export.
- **Required Tests:** Contract tests against local mock HTTP servers (`wiremock`/Express stub) covering 429 rate-limit `Retry-After` backoff, DLQ persistence after N failures, zero-PII payload schema verification, and tenant credential isolation.
- **Domain Maturity:** Raw Assessed Level **0 (Not Implemented)** (zero coded AIG external integrations; ZTNA & Gateway links unimplemented). -> **Final Maturity: Level 0**.
- **Open Questions:** `OQ-02` (customer SIEM/MDM priority matrix for GA vs Enterprise Wave).
