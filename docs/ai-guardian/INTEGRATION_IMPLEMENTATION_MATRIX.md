# SKANDA AI GUARDIAN — Integration Feasibility & Implementation Matrix

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Architectural Design & Vendor Research Baseline |
| Scope | All 14 Authorized Integration Sources Across 5 Architectural Layers |
| Verification Baseline | Official Vendor Documentation, OpenAPI/SDK Specifications, REST API Schemata |

---

## 1. Executive Summary & Integration Architecture

Skanda AI Guardian operates as a **correlation, policy governance, and truth verification platform** rather than an in-house replacement for mature endpoint detection, secure web gateways (SWG), or cloud access security brokers (CASB). To govern enterprise AI adoption comprehensively without blind spots or false claims, Skanda integrates with 14 external systems spanning five distinct architectural layers.

```mermaid
flowchart TD
    subgraph Layer1["Layer 1: Identity & Directory Context"]
        ID1["Microsoft Entra ID"]
        ID2["Google Workspace Identity"]
        ID3["Okta Identity Cloud"]
    end

    subgraph Layer2["Layer 2: Network & Web Egress Telemetry"]
        NW1["Cloudflare One / Gateway"]
        NW2["Zscaler ZIA"]
        NW3["Palo Alto Prisma Access"]
        NW4["Cisco Umbrella / Secure Access"]
    end

    subgraph Layer3["Layer 3: Endpoint & Managed Browser Telemetry"]
        EP1["CrowdStrike Falcon Insight XDR"]
        EP2["Microsoft Defender for Endpoint"]
        EP3["SentinelOne Singularity"]
        EP4["Chrome Enterprise Core"]
    end

    subgraph Layer4["Layer 4: SaaS & CASB Telemetry"]
        SB1["Microsoft Defender for Cloud Apps / Purview"]
        SB2["Netskope Intelligent SSE"]
    end

    subgraph Layer5["Layer 5: Enterprise AI Gateway (Direct PEP)"]
        GW1["Skanda AI Gateway / LLM Proxy"]
    end

    Layer1 -->|"Identity & Department Context"| CORE["Skanda AI Guardian Core Engine"]
    Layer2 -->|"Out-of-Band Network Telemetry"| CORE
    Layer3 -->|"Endpoint Process & Tab Telemetry"| CORE
    Layer4 -->|"SaaS Activity & DLP Verdicts"| CORE
    Layer5 <-->|"Inline Inspection & Policy Enforcement"| CORE
```

### Truth Model Enforcement Across Integrations
1. **Never Confirmed Without Proof:** External integrations provide either **signals** (metadata/URL/verdict) or **posture telemetry**. Skanda never reports an enforcement action as `CONFIRMED_BLOCKED` based on an external signal unless the external controlling system returns an authenticated readback proof.
2. **Minimised Ingestion:** Skanda ingests and stores only minimised metadata, pseudonymised identity hashes, application identifiers, classification labels, and match counts. Raw prompt content is never requested or persisted from external integration APIs.

---

## 2. Comprehensive 14-Source Integration Feasibility Register

### Layer 1: Identity & Directory Context

#### 1. Microsoft Entra ID (Azure AD)
* **Architecture Layer:** Layer 1 — Identity & Directory
* **Integration Purpose:** User identity reconciliation, department/role attributes, group membership for policy assignment, interactive sign-in logs.
* **Ingestion Mechanism:** 
  * Direct Polling / Webhook via Microsoft Graph API (`/v1.0/users`, `/v1.0/groups`, `/v1.0/auditLogs/signIns`).
  * Azure Event Hub streaming for enterprise audit logs.
* **Capabilities & Supported Data:**
  * Retrieves `userPrincipalName`, `id`, `department`, `jobTitle`, `accountEnabled`.
  * Real-time user risk level and conditional access evaluation signals.
* **Limitations & Blind Spots:**
  * Graph API sign-in logs have 2–5 minute latency; not in the inline decision path.
  * Does not observe prompt contents or application interactions directly.
* **Authentication & Prerequisites:**
  * OAuth 2.0 Client Credentials Grant.
  * Permissions: `User.Read.All`, `AuditLog.Read.All`, `GroupMember.Read.All`.
  * Least privilege enterprise app registration in tenant directory.
* **Telemetry Schema Mapping:**
  * `userPrincipalName` $\rightarrow$ Pseudonymised `user_pseudo_id` via tenant HMAC salt.
  * `department` $\rightarrow$ `actor_context.department`.
* **Vendor Reference & Verification Date:**
  * Microsoft Graph API Reference (v1.0 Audit Logs & Users) — [learn.microsoft.com/graph/api/resources/signin](https://learn.microsoft.com/en-us/graph/api/resources/signin?view=graph-rest-1.0)
  * Verified: 2026-11-17.

#### 2. Google Workspace Identity
* **Architecture Layer:** Layer 1 — Identity & Directory
* **Integration Purpose:** Organization unit (OU) hierarchy, user directory metadata, Google Workspace login audit events.
* **Ingestion Mechanism:** 
  * Google Admin SDK Directory API (`admin.directory.user.readonly`) and Reports API (`admin.reports.audit.readonly`).
  * Google Cloud Pub/Sub push subscription for continuous audit log export.
* **Capabilities & Supported Data:**
  * Primary email, OrgUnitPath, department, suspension status.
  * OAuth token authorization events (discovering which employees authorized third-party AI apps with Google SSO).
* **Limitations & Blind Spots:**
  * Reports API audit events delayed 10–30 minutes (SLA up to a few hours for non-critical logs).
  * Out-of-band only; zero inline blocking capability for web traffic.
* **Authentication & Prerequisites:**
  * Service Account with Domain-Wide Delegation.
  * Scopes: `https://www.googleapis.com/auth/admin.directory.user.readonly`, `https://www.googleapis.com/auth/admin.reports.audit.readonly`.
* **Telemetry Schema Mapping:**
  * `primaryEmail` $\rightarrow$ `user_pseudo_id`.
  * `orgUnitPath` $\rightarrow$ `actor_context.org_unit`.
* **Vendor Reference & Verification Date:**
  * Google Workspace Admin SDK Directory API Guide — [developers.google.com/admin-sdk/directory](https://developers.google.com/admin-sdk/directory)
  * Verified: 2026-11-17.

#### 3. Okta Identity Cloud
* **Architecture Layer:** Layer 1 — Identity & Directory
* **Integration Purpose:** Central identity attributes, SSO session tracking, shadow AI discovery via app assignment/SSO logins.
* **Ingestion Mechanism:** 
  * Okta System Log API (`/api/v1/logs`) polling and Event Hook webhooks (push).
* **Capabilities & Supported Data:**
  * `user.authentication.sso` events identifying when a user logs into ChatGPT Enterprise, Claude, Perplexity, etc. via Okta.
  * User profile attributes (manager, department, cost center).
* **Limitations & Blind Spots:**
  * Only observes AI tools authenticated via corporate Okta SSO; unmanaged personal logins on public AI tools remain invisible to Okta.
* **Authentication & Prerequisites:**
  * SSWS API Token or OAuth 2.0 Private Key JWT.
  * Scope: `okta.logs.read`, `okta.users.read`.
* **Telemetry Schema Mapping:**
  * `actor.alternateId` $\rightarrow$ `user_pseudo_id`.
  * `target.displayName` $\rightarrow$ `application_identity.sso_app_name`.
* **Vendor Reference & Verification Date:**
  * Okta System Log Event Types & API Reference — [developer.okta.com/docs/reference/api/system-log](https://developer.okta.com/docs/reference/api/system-log/)
  * Verified: 2026-11-17.

---

### Layer 2: Network & Web Egress Telemetry

#### 4. Cloudflare One / Cloudflare Gateway
* **Architecture Layer:** Layer 2 — Network & Web Egress
* **Integration Purpose:** Out-of-band and inline HTTP/DNS egress monitoring, AI category filtering, CASB DLP match ingestion.
* **Ingestion Mechanism:** 
  * Cloudflare Logpush job streaming HTTP/DNS request logs to an S3/GCS bucket or HTTPS webhook endpoint.
  * Cloudflare Zero Trust API for policy management.
* **Capabilities & Supported Data:**
  * Full URL/domain destination (e.g. `api.openai.com`, `chatgpt.com`).
  * Action taken (`block`, `allow`, `isolate`).
  * Cloudflare DLP detection rule triggers (`DlpMatches`, `RuleId`).
  * Request payload size, client IP, Cloudflare WARP device ID, user identity (via Access).
* **Limitations & Blind Spots:**
  * Logpush operates with 10–60 second latency (asynchronous out-of-band).
  * Cannot inspect TLS payload content inside Skanda without Cloudflare HTTPS Inspection (MITM) enabled on the endpoint WARP client.
* **Authentication & Prerequisites:**
  * Cloudflare API Token with `Account.Zero Trust:Read`, `Account.Logs:Read`.
  * TLS/HTTPS inspection certificate installed on client devices for Layer 7 inspection.
* **Telemetry Schema Mapping:**
  * `Datetime` $\rightarrow$ `timestamp_utc`.
  * `DestinationURL` $\rightarrow$ `destination_url` + domain extraction for AI app identification.
  * `DlpMatches` $\rightarrow$ `vendor_dlp_verdict.matches`.
  * `Action` $\rightarrow$ `vendor_enforcement_action`.
* **Vendor Reference & Verification Date:**
  * Cloudflare Zero Trust Logpush Dataset Documentation — [developers.cloudflare.com/logs/reference/logpush-api-configuration/datasets/gateway](https://developers.cloudflare.com/logs/reference/logpush-api-configuration/datasets/gateway/)
  * Verified: 2026-11-17.

#### 5. Zscaler Internet Access (ZIA)
* **Architecture Layer:** Layer 2 — Network & Web Egress
* **Integration Purpose:** Secure web gateway traffic monitoring, generative AI category inspection, cloud DLP policy verdict ingestion.
* **Ingestion Mechanism:** 
  * Nanolog Streaming Service (NSS) or Cloud NSS via HTTPS feed to Skanda webhook ingestion receiver.
  * ZIA API (`/api/v1/`) for cloud app and category retrieval.
* **Capabilities & Supported Data:**
  * Generative AI application name (ZIA AI & ML cloud app category).
  * DLP rule trigger names, dictionary matches, severity.
  * Egress bytes, user login ID, department, location.
  * Inline blocking proof via ZIA transaction status (`Block: DLP Block`, `Block: Policy Block`).
* **Limitations & Blind Spots:**
  * NSS feed requires SSL inspection active for prompt inspection.
  * Streaming delay is typically 15–45 seconds.
* **Authentication & Prerequisites:**
  * Zscaler API Partner Key + Admin Credentials; NSS feed authenticated with mutual TLS or signed HMAC header.
* **Telemetry Schema Mapping:**
  * `user` $\rightarrow$ `user_pseudo_id`.
  * `appname` $\rightarrow$ `ai_app_record.canonical_name`.
  * `dlpengine` / `dlpdictionaries` $\rightarrow$ `vendor_dlp_verdict`.
  * `action` $\rightarrow$ `CONFIRMED_BLOCKED` if `Block` confirmed by NSS.
* **Vendor Reference & Verification Date:**
  * Zscaler Cloud NSS Configuration & Log Field Formats — [help.zscaler.com/zia/cloud-nss-guide](https://help.zscaler.com/zia/cloud-nss-guide)
  * Verified: 2026-11-17.

#### 6. Palo Alto Prisma Access
* **Architecture Layer:** Layer 2 — Network & Web Egress
* **Integration Purpose:** SASE web egress monitoring, enterprise AI App-ID recognition, Enterprise DLP inspection.
* **Ingestion Mechanism:** 
  * Cortex Data Lake log forwarding or Strata Cloud Manager Log Forwarding API (Syslog over TLS / HTTPS Webhook).
* **Capabilities & Supported Data:**
  * App-ID for generative AI tools (e.g. `chatgpt-web`, `claude-ai`, `copilot`).
  * Palo Alto Enterprise DLP data profiles (PII, Financial, Intellectual Property).
  * Enforcement action (`deny`, `drop`, `reset`, `allow`).
* **Limitations & Blind Spots:**
  * Decryption profile required on firewall/agent for encrypted payload classification.
  * Syslog ingestion requires strict rate limiting and schema normalisation.
* **Authentication & Prerequisites:**
  * Cortex Data Lake OAuth 2.0 Credentials; TSG (Tenant Service Group) ID.
* **Telemetry Schema Mapping:**
  * `app` $\rightarrow$ `application_identity.app_id`.
  * `srcuser` $\rightarrow$ `user_pseudo_id`.
  * `action` $\rightarrow$ `vendor_enforcement_action`.
* **Vendor Reference & Verification Date:**
  * Palo Alto Strata Logging Service & Enterprise DLP Integration Guide — [docs.paloaltonetworks.com/enterprise-dlp](https://docs.paloaltonetworks.com/enterprise-dlp)
  * Verified: 2026-11-17.

#### 7. Cisco Umbrella / Secure Access
* **Architecture Layer:** Layer 2 — Network & Web Egress
* **Integration Purpose:** DNS, SWG, and Cloud App Discovery telemetry; detection of unsanctioned generative AI domains.
* **Ingestion Mechanism:** 
  * AWS S3 Bucket Log Export (Umbrella managed log upload) or Cisco Cloud Security API.
* **Capabilities & Supported Data:**
  * DNS queries to AI domains, proxy HTTP request logs.
  * Cloud app risk ratings and category `Generative AI`.
  * Blocked requests via Umbrella Intelligent Proxy.
* **Limitations & Blind Spots:**
  * S3 log export has a 10–15 minute batch polling latency.
  * DNS logs show domain resolution only, without URL path or prompt content.
* **Authentication & Prerequisites:**
  * Cisco API Key/Secret; AWS IAM read-only role for S3 bucket access.
* **Telemetry Schema Mapping:**
  * `Identity` $\rightarrow$ `user_pseudo_id`.
  * `Domain` $\rightarrow$ `destination_domain`.
  * `Categories` $\rightarrow$ `traffic_category`.
* **Vendor Reference & Verification Date:**
  * Cisco Umbrella Log Export to Amazon S3 Documentation — [docs.umbrella.com/umbrella-user-guide/docs/log-export-to-s3](https://docs.umbrella.com/umbrella-user-guide/docs/log-export-to-s3)
  * Verified: 2026-11-17.

---

### Layer 3: Endpoint & Managed Browser Telemetry

#### 8. CrowdStrike Falcon Insight XDR
* **Architecture Layer:** Layer 3 — Endpoint & Managed Browser
* **Integration Purpose:** Endpoint process execution, network connections to AI IPs/domains, browser process command-line tracing.
* **Ingestion Mechanism:** 
  * CrowdStrike Falcon Streaming API (OAuth 2.0 SSE / Event Streams) or Falcon Data Replicator (FDR).
* **Capabilities & Supported Data:**
  * `ProcessRollup2`, `NetworkConnectIP4` events showing browser or desktop application connecting to AI endpoints.
  * Detection of unmanaged AI developer tools, local LLM binaries (e.g. `ollama`, `llama.cpp`, `localai`).
* **Limitations & Blind Spots:**
  * Does not decrypt TLS browser traffic; cannot inspect prompt text directly.
  * High-volume stream requiring strict event filtering to AI-related processes.
* **Authentication & Prerequisites:**
  * Falcon OAuth 2.0 API Client (`client_id`, `client_secret`).
  * Scopes: `event-streams:read`, `hosts:read`.
* **Telemetry Schema Mapping:**
  * `UserId` / `UserName` $\rightarrow$ `user_pseudo_id`.
  * `FileName` $\rightarrow$ `process_identity.executable`.
  * `RemoteUrl` / `RemoteAddress` $\rightarrow$ `destination_telemetry`.
* **Vendor Reference & Verification Date:**
  * CrowdStrike Falcon Streaming API Reference — [falcon.crowdstrike.com/documentation](https://falcon.crowdstrike.com/documentation)
  * Verified: 2026-11-17.

#### 9. Microsoft Defender for Endpoint (MDE)
* **Architecture Layer:** Layer 3 — Endpoint & Managed Browser
* **Integration Purpose:** Endpoint network protection events, DeviceNetworkEvents, DeviceProcessEvents for AI applications.
* **Ingestion Mechanism:** 
  * Advanced Hunting API (`POST /api/advancedhunting/run`) polling or continuous Event Hub export via Defender Streaming API.
* **Capabilities & Supported Data:**
  * Web protection blocks against unsanctioned AI URLs.
  * Desktop application execution of generative AI clients (e.g. Notion AI, desktop ChatGPT).
  * Machine ID, logged-on user UPN.
* **Limitations & Blind Spots:**
  * Advanced Hunting API has API rate quotas and 5–15 minute data ingestion latency.
  * No prompt payload visibility.
* **Authentication & Prerequisites:**
  * Azure AD App Registration with Microsoft Graph or WindowsDefenderATP permissions (`AdvancedHunting.Read.All`).
* **Telemetry Schema Mapping:**
  * `AccountUpn` $\rightarrow$ `user_pseudo_id`.
  * `RemoteUrl` $\rightarrow$ `destination_url`.
  * `ActionType` $\rightarrow$ `vendor_enforcement_action`.
* **Vendor Reference & Verification Date:**
  * Microsoft Defender for Endpoint Advanced Hunting API — [learn.microsoft.com/microsoft-365/security/defender-endpoint/run-advanced-query-api](https://learn.microsoft.com/en-us/microsoft-365/security/defender-endpoint/run-advanced-query-api)
  * Verified: 2026-11-17.

#### 10. SentinelOne Singularity
* **Architecture Layer:** Layer 3 — Endpoint & Managed Browser
* **Integration Purpose:** Endpoint telemetry, Deep Visibility network connection events, local AI runtime execution detection.
* **Ingestion Mechanism:** 
  * Singularity Cloud Funnel (Kafka / S3 streaming) or Deep Visibility Query API (`/web/api/v2.1/dv/events`).
* **Capabilities & Supported Data:**
  * Identifies network connections to generative AI domains from managed endpoints.
  * Detects installation and execution of desktop AI engines.
* **Limitations & Blind Spots:**
  * Deep Visibility API is query-based and batch-oriented; not real-time inline.
* **Authentication & Prerequisites:**
  * SentinelOne API Token with read access to Deep Visibility and Threat telemetry.
* **Telemetry Schema Mapping:**
  * `user.name` $\rightarrow$ `user_pseudo_id`.
  * `network.url` $\rightarrow$ `destination_url`.
* **Vendor Reference & Verification Date:**
  * SentinelOne Singularity Deep Visibility API Documentation — [sentinelone.com/platform/singularity-xdr](https://www.sentinelone.com/platform/singularity-xdr/)
  * Verified: 2026-11-17.

#### 11. Chrome Enterprise Core / Browser Cloud Management
* **Architecture Layer:** Layer 3 — Endpoint & Managed Browser
* **Integration Purpose:** Managed browser reporting, Chrome extension inventory, real-time URL navigation events, Google Chrome DLP policy triggers.
* **Ingestion Mechanism:** 
  * Google Admin SDK Chrome Browser Reporting API (`admin.directory.device.chromeos` / Chrome Enterprise reporting).
  * Google Cloud Pub/Sub export for real-time security events (Connectors API).
* **Capabilities & Supported Data:**
  * Visited URLs and navigation events in managed Chrome browser instances.
  * Chrome DLP policy triggers: sensitive data pasted into web inputs (credit cards, credentials, custom regex).
  * Real-time warning or blocking at the browser DOM level before HTTP transmission.
* **Limitations & Blind Spots:**
  * Applies only when users browse inside enterprise-managed Chrome profiles. Unmanaged browsers (e.g. personal Firefox, Safari) require Layer 2 or Layer 3 network controls.
* **Authentication & Prerequisites:**
  * Google Cloud Service Account with Chrome Policy & Reporting API permissions.
  * Enterprise Chrome Management enabled via Google Workspace or Google Admin Console.
* **Telemetry Schema Mapping:**
  * `userEmail` $\rightarrow$ `user_pseudo_id`.
  * `url` $\rightarrow$ `destination_url`.
  * `contentRuleTrigger` $\rightarrow$ `vendor_dlp_verdict`.
  * `action` $\rightarrow$ `vendor_enforcement_action` (`BLOCK_PREVENTED`, `WARN_PROCEEDED`).
* **Vendor Reference & Verification Date:**
  * Chrome Enterprise Core Reporting & Data Protection API — [support.google.com/chrome/a/answer/9681204](https://support.google.com/chrome/a/answer/9681204)
  * Verified: 2026-11-17.

---

### Layer 4: SaaS & CASB Telemetry

#### 12. Microsoft Defender for Cloud Apps / Microsoft Purview
* **Architecture Layer:** Layer 4 — SaaS & CASB
* **Integration Purpose:** SaaS application discovery, sanctioning status, Purview Sensitive Information Type (SIT) detection events.
* **Ingestion Mechanism:** 
  * Office 365 Management Activity API (`Audit.General`, `DLP.All`) and Microsoft Graph Security API (`/v1.0/security/alerts_v2`).
* **Capabilities & Supported Data:**
  * Cloud app usage metrics for 400+ known Generative AI SaaS apps (usage hours, upload volume, sanctioning state).
  * Microsoft Purview DLP policy alerts when sensitive files or data are uploaded to unsanctioned AI apps.
* **Limitations & Blind Spots:**
  * Audit logs have 15–60 minute processing latency.
  * Purview alert triggers report file metadata and classifier types, but do not provide raw file streams to third parties.
* **Authentication & Prerequisites:**
  * Azure AD App Registration with `ActivityFeed.Read`, `SecurityAlert.Read.All`.
* **Telemetry Schema Mapping:**
  * `UserId` $\rightarrow$ `user_pseudo_id`.
  * `Application` $\rightarrow$ `ai_app_record.vendor_app_name`.
  * `SensitiveInfoType` $\rightarrow$ `vendor_dlp_verdict.classifier_id`.
* **Vendor Reference & Verification Date:**
  * Office 365 Management Activity API Reference — [learn.microsoft.com/office/office-365-management-api/office-365-management-activity-api-reference](https://learn.microsoft.com/en-us/office/office-365-management-api/office-365-management-activity-api-reference)
  * Verified: 2026-11-17.

#### 13. Netskope Intelligent SSE
* **Architecture Layer:** Layer 4 — SaaS & CASB
* **Integration Purpose:** Inline CASB for generative AI apps, CCI (Cloud Confidence Index) risk scores, Netskope DLP event streaming.
* **Ingestion Mechanism:** 
  * Netskope REST API v2 (`/api/v2/events/data/alert`, `/api/v2/events/data/application`) or Cloud Exchange Webhook plugin.
* **Capabilities & Supported Data:**
  * Granular generative AI controls (e.g. allow ChatGPT prompt, block file attachment).
  * Real-time DLP incident verdicts with matched DLP profiles and confidence.
  * Real-time user notification and inline coaching confirmation.
* **Limitations & Blind Spots:**
  * Requires Netskope Client on endpoints or reverse-proxy architecture for unmanaged devices.
* **Authentication & Prerequisites:**
  * Netskope API v2 Token with scopes: `read_alerts`, `read_application_events`.
* **Telemetry Schema Mapping:**
  * `user` $\rightarrow$ `user_pseudo_id`.
  * `app` $\rightarrow$ `ai_app_record.canonical_name`.
  * `dlp_rule` $\rightarrow$ `vendor_dlp_verdict.rule_name`.
  * `action` $\rightarrow$ `vendor_enforcement_action` (`block`, `alert`, `allow`).
* **Vendor Reference & Verification Date:**
  * Netskope REST API v2 Documentation — [docs.netskope.com/en/netskope-help/integrations-438399/rest-api/v2](https://docs.netskope.com/en/netskope-help/integrations-438399/rest-api/v2)
  * Verified: 2026-11-17.

---

### Layer 5: Enterprise AI Gateway (Direct PEP)

#### 14. Skanda AI Gateway / LLM Proxy
* **Architecture Layer:** Layer 5 — Enterprise AI Gateway (Native Internal PEP)
* **Integration Purpose:** In-process policy enforcement, pre-flight content inspection, real-time warning/blocking before LLM provider dispatch, full truthfulness readback.
* **Ingestion Mechanism:** 
  * Direct in-process interception (`server.ts` LLM handler and `/api/ai/*` router) with synchronous evaluate & decide hook.
  * HTTP forward proxy for external LLM API endpoints (`api.openai.com`, `anthropic.com`, `google.generativeai`).
* **Capabilities & Supported Data:**
  * **Zero Latency Delay:** Synchronous inline decide ($p95 < 100\text{ ms}$).
  * **Full Pre-Flight Content Inspection:** In-memory deterministic detectors (API keys, PII, financial, credentials) executed before any provider network request.
  * **Authoritative Enforcement:** Can directly abort the request, return HTTP 403 Forbidden with user coaching, or redact sensitive tokens before forwarding.
  * **Guaranteed Truthfulness:** Since Skanda executes the block directly before dispatching to the provider, the enforcement state is verified and stored as `CONFIRMED_BLOCKED`.
* **Limitations & Blind Spots:**
  * Covers only applications, scripts, and developers configured to route through the Skanda AI Gateway URL or base proxy. Does not observe unconfigured external tools without Layer 2/3 network steering.
* **Authentication & Prerequisites:**
  * Internal tenant token / service credential verified via `requestIdentity.ts`.
* **Telemetry Schema Mapping:**
  * Direct population of Skanda's canonical `AigEventRecord` without translation.
* **Vendor Reference & Verification Date:**
  * Native Skanda Enterprise Architecture Specification v2 — Verified: 2026-11-18.

---

## 3. Summary Feasibility & Capability Comparison Matrix

| # | Integration Name | Layer | Ingestion Mode | Real-Time Inline? | Content Inspection? | Readback Proof Provided? | Primary Blind Spot |
|---|---|---|---|---|---|---|---|
| 1 | Microsoft Entra ID | 1 (IdP) | Polling / Stream | No (2–5 min) | No | N/A (Directory only) | No prompt/network visibility |
| 2 | Google Workspace IdP | 1 (IdP) | Polling / PubSub | No (10–30 min) | No | N/A (Directory only) | No prompt/network visibility |
| 3 | Okta Identity Cloud | 1 (IdP) | Push Webhook | No (Near-realtime) | No | N/A (Directory only) | Unmanaged AI logins bypass SSO |
| 4 | Cloudflare One | 2 (Net) | Logpush Stream | No (10–60 s) | Yes (with SSL decrypt) | Yes (via Gateway log) | Encrypted traffic without client cert |
| 5 | Zscaler ZIA | 2 (Net) | NSS Stream | No (15–45 s) | Yes (with SSL decrypt) | Yes (via NSS log action) | Unmanaged networks/BYOD |
| 6 | Palo Alto Prisma | 2 (Net) | Syslog / Stream | No (Near-realtime) | Yes (Enterprise DLP) | Yes (Firewall deny log) | Uninspected TLS sessions |
| 7 | Cisco Umbrella | 2 (Net) | S3 Batch / API | No (10–15 min) | No (DNS/URL only) | Yes (Proxy block log) | High polling latency; DNS blind to prompts |
| 8 | CrowdStrike Falcon | 3 (End) | Event Streams | No (1–5 s) | No (Process/Net only) | Partial (Process containment) | Cannot decrypt browser TLS |
| 9 | MS Defender Endpoint | 3 (End) | Hunting / EventHub | No (5–15 min) | No (Process/Net only) | Yes (Network block event) | Batch API delay; no prompt text |
| 10 | SentinelOne Singularity | 3 (End) | Cloud Funnel | No (Near-realtime) | No (Process/Net only) | Partial (Isolation event) | No prompt text visibility |
| 11 | Chrome Enterprise Core | 3 (End) | Connectors API | Near-realtime | Yes (DOM DLP rules) | Yes (Chrome block verdict) | Non-Chrome browsers bypass |
| 12 | MS Defender Cloud Apps | 4 (SaaS) | Mgmt Activity API | No (15–60 min) | Yes (Purview SITs) | Yes (Purview alert record) | 1-hour delay; file/SaaS metadata only |
| 13 | Netskope Intelligent SSE | 4 (SaaS) | REST API v2 / Webhook | Near-realtime | Yes (Granular CASB) | Yes (Netskope block event) | BYOD without steering agent |
| 14 | Skanda AI Gateway | 5 (Gate) | In-Process / PEP | **Yes (Inline <100ms)** | **Yes (Full in-memory)** | **Yes (Direct Gateway readback)** | Only covers gateway-routed traffic |

---

## 4. Ingestion Pipeline & Normalisation Architecture

Every external integration event entering Skanda undergoes strict sanitisation, signature validation, and normalisation:

```mermaid
sequenceDiagram
    participant Ext as External System / Integration
    participant Ingest as Skanda Signed Ingestion Receiver
    participant Norm as Normalisation & Minimisation Engine
    participant Store as AigEvent Repository (Minimised)
    participant Audit as DurableAuditLedger

    Ext->>Ingest: Send Signed Webhook / Event Batch (HMAC / TLS)
    Ingest->>Ingest: Verify Per-Tenant Key & Signature (T-06, T-07)
    Ingest->>Ingest: Verify Timestamp Window (±300 s) & Idempotency Key (T-09)
    alt Signature Invalid or Tenant Mismatch
        Ingest->>Audit: Log Security Failure (403 TENANT_MISMATCH / 401)
        Ingest-->>Ext: 401 / 403 Rejection
    else Valid Telemetry
        Ingest->>Norm: Pass Raw Integration Payload
        Norm->>Norm: Map to Canonical AigEvent Schema
        Norm->>Norm: Drop Raw Content, Passwords, Unsanitised Fields (T-12)
        Norm->>Norm: Pseudonymise User Identity (HMAC-SHA256)
        Norm->>Store: Write Minimised AigEvent Record
        Norm->>Audit: Append Ingestion Proof
        Ingest-->>Ext: 202 Accepted { eventId, duplicate: false }
    end
```

### Mandatory Ingestion Security Rules
1. **Per-Tenant Signing Keys (ADR-004):** No process-wide shared webhook secret. Every integration is issued a unique per-tenant secret stored in KMS.
2. **Strict Payload Stripping:** The normalisation pipeline explicitly extracts mapped columns. Spreading arbitrary JSON objects (`...payload`) into database entities is strictly prohibited.
3. **Idempotency Protection:** Events are de-duplicated by `UNIQUE(tenant_id, idempotency_key)` to prevent replay attacks (T-09) and metric inflation.
