# SKANDA AI GUARDIAN — D7: Security Incident Lifecycle Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D11` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D7 — Security Incident Lifecycle` (Deliverable #11) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Baseline Reality (`FACT`)
Evaluates detection-to-incident correlation, deduplication, investigation workflow, SLA escalation, privacy-preserving evidence capture, and reuse of Skanda's existing platform engines.
- **FACT (`EVD-010`, `EVD-011`, `EVD-016`):** At both `HEAD eaa2b34d` and `WT_ONLY`, **`TelemetryIngestionService.processBatch()` stops completely after inserting rows into `aig_telemetry_events` (`ingestionService.ts:93-145`)**. There is **zero** correlation engine, **zero** incident generation, and **zero** linkage to Skanda's `server/services/CapaLifecycleEngine.ts` or `LiveMonitoringPipeline.ts`!

---

## 2. Verification of 14 Incident Lifecycle Capabilities

| # | Lifecycle Capability | Current State (`HEAD` & `WT`) | Existing Skanda Component to Reuse (`VERIFIED PATH`) | Target Verdict |
|---|---|---|---|---|
| 1 | Event-to-incident threshold & rule correlation | `NOT_IMPLEMENTED` | `server/services/liveMonitoring/controlEvaluationRules.ts` (pattern reuse) | Missing (`AIG-GAP-015`) |
| 2 | Repeat-violation deduplication (sliding window / fingerprint grouping) | `PARTIALLY_IMPLEMENTED` (event-id dedup only in `deduplicationService.ts`, NOT incident grouping) | `LiveMonitoringRepository` findings dedup (`liveMonitoringRoutes.ts`) | Missing (`AIG-GAP-015`) |
| 3 | Incident record persistence & multi-tenant RLS | `NOT_FOUND` (for AIG; `ProductionReadinessService` uses in-mem `incidentLedger` Map!) | Create PG `aig_incidents` or link canonical CAPA/Finding table with `FORCE RLS` | Missing (`AIG-GAP-020`) |
| 4 | Deterministic severity scoring (P1–P4 / Crit–Low) | `NOT_IMPLEMENTED` (extension local score `scoreFindings` only, never mapped to incidents) | Combine pattern class + match volume + override outcome + destination tier | Missing (`AIG-GAP-015`) |
| 5 | Automated evidence sealing (minimised, hash-linked) | `PARTIALLY_IMPLEMENTED` (`payloadPrivacy.ts:88` computes SHA-256 digest only) | `SecureEvidencePipelineService.ts` + `DurableAuditLedger.ts` | Missing (`AIG-GAP-015`) |
| 6 | Privacy-preserving identity attribution (pseudonymised default) | `NOT_FOUND` (`deviceRoutes.ts` leaks `user_id` raw instead) | Pseudonymous actor ID + `aig_privacy_identity_vault` break-glass (`D5`) | Missing (`AIG-GAP-011`) |
| 7 | Triage & analyst assignment queue | `NOT_FOUND` | `CapaLifecycleEngine.ts` + `grcCoreRoutes` assignment workflow | Missing (`AIG-GAP-015`) |
| 8 | SLA timers & breach countdown tracking | `NOT_FOUND` | Extend CAPA due-date & escalation scheduler via `OutboxBrokerService` | Missing (`AIG-GAP-015`) |
| 9 | Multi-channel responder notifications (email/Slack/Teams/webhook) | `NOT_FOUND` | `src/services/brandguard/brandguardNotificationService.ts` + `OutboxBrokerService` | Missing (`AIG-GAP-017`) |
| 10 | Dual-custody break-glass re-identification request from incident | `NOT_FOUND` | `ActivationLockGuard` + `WorkflowService` + Privacy Officer role check | Missing (`AIG-GAP-011`) |
| 11 | Containment action dispatch (policy tighten / device suspend / revoke) | `PARTIAL` (manual `POST /device/:id/suspend` & `/revoke` exist in `deviceRoutes.ts`, un-RBAC'd & unwired) | `deviceRoutes.ts` (once RBAC/PG fixed) & policy publish | Missing (`AIG-GAP-015`) |
| 12 | CAPA remediation & root-cause closure verification | `NOT_WIRED` (`CapaLifecycleEngine.ts` exists at platform layer, zero AIG connection) | `server/services/CapaLifecycleEngine.ts` | Missing (`AIG-GAP-015`) |
| 13 | False-positive feedback loop into rule tuning / suppression | `NOT_FOUND` | `PolicyService` draft exception creation (human-approved) | Missing (`AIG-GAP-014`) |
| 14 | Outbound SIEM / ITSM bidirectional ticket & status sync | `NOT_FOUND` | `OutboxBrokerService` -> `ZtnaWebhook` / SIEM adapters | Missing (`AIG-GAP-017`) |

---

## 3. Assessment Against 9 AI-DLP Incident Categories

| Cat ID | AI-DLP Incident Category | Telemetry Signals Defined (`telemetry/types.ts`?) | End-to-End Incident Flow | Target Primary Engine Reuse |
|---|---|---|---|---|
| `INC-CAT-01` | Credential / Private Key Egress Attempt | `TELEMETRY_BLOCKED` (`private_key`, `api_key`, `credential`) | `NOT_IMPLEMENTED` | Correlation -> Critical CAPA + urgent Slack/SIEM alert |
| `INC-CAT-02` | Regulated PII Egress (`Aadhaar`, `PAN`, `SSN`, `PHI`, `Card`) | `payment_card`, `aadhaar`, `pan` (`SSN/PHI` absent) | `NOT_IMPLEMENTED` | Correlation -> High CAPA + Privacy Officer alert |
| `INC-CAT-03` | Proprietary Source Code / Restricted IP Egress | Absent (`AIG-FND-014`) | `NOT_IMPLEMENTED` | Source-code classifier + High CAPA + SecOps alert |
| `INC-CAT-04` | Repeat Warning Override Pattern (Coaching / Escalation Threshold) | `WARN` click-through overrides lack distinct ack count | `NOT_IMPLEMENTED` | Sliding-window counter (`>= 3` overrides in 24h -> 1 incident) |
| `INC-CAT-05` | Unapproved / Shadow GenAI Tool Discovery | `AI_TOOL_DETECTED` (`telemetry/types.ts`) | `NOT_IMPLEMENTED` | Domain inventory aggregator (`K>=5` cohort) |
| `INC-CAT-06` | Uninspectable Binary Attachment Block Spike | `BLOCK` on `uninspectableCount > 0` (`content.ts:66`) | `NOT_IMPLEMENTED` | Medium severity triage + DLP attachment queue |
| `INC-CAT-07` | Extension Tampering / Policy Rollback / Clock Anomaly | `SECURITY_ANOMALY*`, `AIG_TAMPER_ALERT` (`background.ts` logs locally only!) | `NOT_IMPLEMENTED` | Immediate Security Anomaly incident + device quarantine evaluation |
| `INC-CAT-08` | Device Credential Compromise / DPoP Replay / Signature Abuse | Auth errors in `deviceAuthMiddleware.ts` (unlogged to audit/SIEM!) | `NOT_IMPLEMENTED` | Auto-suspend threshold + `KeyRevocation` runbook + Critical SIEM alert |
| `INC-CAT-09` | Policy Sync Staleness / Offline Grace Expiry (`EXPIRED_STALE`) | `POLICY_ACTIVATED` failures / missing heartbeat | `NOT_IMPLEMENTED` | Endpoint fleet health alert via `DeviceHeartbeatService` |

---

## 4. Correlation, Deduplication, Severity SLAs & Privacy Controls (`RECOMMENDATION`)
- **Deduplication Key Formula:** `SHA-256(tenant_id | category | destination_domain | actor_pseudonym_or_device | window_bucket_1h)` -> 100 repeated blocks on ChatGPT within 1 hour consolidate into **1 incident** with `occurrence_count = 100` rather than flooding SOC with 100 tickets.
- **Proposed SLA Matrix:** Critical (`INC-CAT-01`, `08`) = Ack `15 min`, Contain `1h`, Close `24h` -> Escalate to CISO; High (`02`, `03`, `07`) = Ack `1h`, Close `72h` -> Escalate to SecOps Lead & DPO; Medium (`04`, `06`, `09`) = Ack `24h`, Close `7d`; Low (`05`) = Weekly Digest.
- **Findings / Gaps:** `AIG-FND-018` (High / P1) -> Gap **`AIG-GAP-015`**.
- **Domain Maturity:** Raw Assessed Level **0 (Not Implemented)** -> **Final Maturity: Level 0** (`Minimum domain level = 0`).
- **Open Questions:** None beyond `OQ-03`, `OQ-05`.
