# SKANDA AI GUARDIAN — Data Inventory and Flow Map (DPIA Input Material)

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D23` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#23 — AIG_DATA_INVENTORY_AND_FLOW_MAP.md` (§10) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

> [!NOTE]
> This artefact supplies factual data-flow and asset-inventory inputs to the Privacy Officer and Legal Counsel for formal Data Protection Impact Assessment (DPIA) completion. It makes zero statutory compliance claims (§7 D5).

---

## 1. Target Privacy-Minimised Data Flow Diagram

```mermaid
flowchart TB
  U["Employee Browser Tab (Class A Raw Prompt - Memory Only, Zero Disk/Network Egress)"] -->|"Local Regex + Checksum (<15ms)"| CS["Content Script Sensor"]
  CS -->|"Notice / Redact / Block locally"| U
  CS -->|"Class B Decision Metadata ONLY (Domain FQDN, Category, Count, Policy ID, SHA-256 Digest)"| SW["Service Worker IndexedDB Outbox"]
  SW -->|"HTTPS POST /events/batch (DPoP + Body Digest)"| GW["Skanda API Gateway (PrivacyGuard Allowlist + Rate Limit)"]
  GW -->|"Store Metadata (actor_pseudonym_hmac)"| PG["PostgreSQL aig_telemetry_events (FORCE RLS, 90d TTL)"]
  GW -->|"Correlate Repeated Blocks (No Raw Content)"| CAPA["CapaLifecycleEngine + OutboxBroker -> SIEM"]
  U -. "Break-Glass Identity Mapping (Separate Vault Table)" .-> IDV["aig_privacy_identity_vault (KMS-Wrapped, DPO Dual Custody Only)"]
```

---

## 2. Comprehensive Data Element Inventory

| Data Element | Data Class | Purpose of Processing | Collected / Generated Where | Current Storage vs Target Storage (`HEAD` / `WT` -> Target) | Proposed Retention (`RECOMMENDATION`) | Permitted Access Roles |
|---|---|---|---|---|---|---|
| Raw Prompt Text & Response Content (`Class A`) | **High Risk / PII / IP** | Real-time local DLP pattern scan & masking | Browser Tab DOM (`content.ts` in-memory only) | **Never persisted/sent by extension (`GOOD`);** `FEATGenAIRiskSentinel.tsx` has mock array (`AIG-FND-015` -> remove!) | `0 seconds` (GC in browser RAM) | Automated browser local runtime ONLY |
| Document Bytes & Extracted Text (`<=2MB`) | **Class A** | Attachment sensitive-data scan | Browser FileReader (`documents.ts`) | Browser RAM only today (`binary PDF/DOCX` uninspected -> target ephemeral sandboxed worker) | `0 seconds` | Ephemeral local scanner / isolated stateless parser |
| Content SHA-256 Fingerprint & Byte Length | **Class B Metadata** | Correlation & deduplication without storing raw text | Extension -> `telemetryRoutes` | IndexedDB outbox -> SQLite `021` (proposed) -> Target PG `aig_telemetry_events` | `90 days` (rolling partition drop) | `CISO`, `GRC_ADMINISTRATOR` (aggregate), `INTERNAL_AUDITOR` |
| Destination Domain (FQDN) & Path Digest | **Class B Metadata** | Shadow AI governance & policy match | Extension `platforms.ts` -> `PrivacyGuard` | `aig_telemetry_events.destination_domain` (`021` unapplied) | `90 days` | Same aggregate/incident roles (`K >= 5`) |
| Finding Category, Match Count, Policy/Rule ID, Action | **Class B Metadata** | Enforcement evidence, posture metrics & CAPA triggers | Extension `content.ts` -> Telemetry | `aig_telemetry_events` (Target PG + `CapaLifecycleEngine`) | `365 days` (incidents) / `90 days` (events) | SecOps, `CISO`, `INTERNAL_AUDITOR` |
| Enrolled Device ID & WebCrypto Public Key (`SPKI`) | **Device Identity** | Cryptographic device authentication & revocation | Extension `deviceKey.ts` -> `aig_device_registry` | Extension IndexedDB / `aig_device_registry` (`020` unapplied) | Device lifecycle + `1 yr` revoked tombstones | Device Gateway, `GRC_ADMINISTRATOR`, `CISO` |
| Employee Attribution (`user_id`, Entra Subject) | **Personal Data (`PII`)** | Break-glass investigation attribution only | `deviceRoutes` (`020`) | **EXPOSED TODAY** on `GET /device` (`AIG-FND-008`) -> Target: KMS-encrypted `aig_privacy_identity_vault` | Account active + `90d` post-offboard | Privacy Officer + Dual-Approval `CISO` ticket ONLY |
| Pseudonymous Actor Token (`HMAC(salt, user_id)`) | **Pseudonymous Data** | Repeat-violation incident correlation & coaching threshold without naming individual | Ingestion / Backend Service | Target PG `aig_telemetry_events.actor_pseudonym` (Absent today -> `AIG-GAP-011`) | `90 days` (epoch salt rotation quarterly) | SecOps Analytics (`>= 5` cohort floor on dashboards) |
| Signed JWS Policy Packages & Trust Manifests | **Config / Governance** | Endpoint policy enforcement & version pinning | `PolicyService` -> `aig_policy_packages` | Proposed `021` + Extension IndexedDB `skanda_guardian_policy_db` | `3 years` (audit/version archive) | `CISO`, `GRC_ADMINISTRATOR`, Extension `GET` |
| DPoP Replay `jti` Nonces | **Security Telemetry** | Prevent HTTP proof replay attacks | `DeviceTokenService` -> `aig_device_dpop_replays` | RAM fallback / Proposed `020` -> Target PG short-TTL table / Redis | `2 hours` (automated TTL purge) | Auth Middleware only |
| Immutable Audit Ledger (`auth`, `policy`, `break-glass`) | **Audit Evidence** | Non-repudiation for admin & privacy actions | `EnterpriseAuditService` / `DurableAuditLedger` | Target PG + WORM SHA-256 Merkle chain | `7 years` (enterprise compliance archive) | `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `CISO` |
| Redacted Incident Summary (`Opt-In AI Triage`) | **Advisory Payload** | Optional executive summary / triage suggestion via `ProviderRouter` | Server AI Gateway (if enabled) | Sent via `ProviderRouter` (`Mode P` fail-closed today -> zero external egress) | Ephemeral external inference (`ZDR` DPA required); local summary `1 yr` | Explicit Opt-In Tenants only |
