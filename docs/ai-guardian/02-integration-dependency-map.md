# SKANDA AI GUARDIAN — 02 Integration & Dependency Map (Gate 1)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | Proposed attachment points, based on `01-capability-assessment.md`. Nothing has been built. |

## 1. Where AI Guardian attaches

Solid lines show existing services that are reused or extended. Dashed lines show the AI Guardian components proposed for Gates 3–5. Red labels mark existing components that must **not** be used as-is.

```mermaid
flowchart LR
  subgraph Sources["Authorised integrations (proposed)"]
    GW["SKANDA AI Gateway PEP\n(extends server.ts executeGeminiWithFallback\n+ geminiAiChatRoutes)"]
    BX["Managed browser extension (Gate 6)"]
    SWG["SWG / CASB / Endpoint DLP / SaaS audit APIs (Gate 6)"]
  end

  subgraph Ingest["Ingestion (extend)"]
    VER["Signed-event verifier\n(reuse ZtnaSecurityEventPipeline pattern;\nper-integration, per-tenant keys — G-08)"]
    NORM["Signal normalisation + idempotency + DLQ\n(extend liveMonitoring/signalNormalization.ts\n& LiveMonitoringPipeline.ts)"]
  end

  subgraph AIG["AI Guardian bounded contexts (new code, existing stores)"]
    REG["AI Application Registry\n(extends AISystemRecord, iso42001Routes.ts)"]
    CLS["Classification engine\n(new — no detector exists)"]
    PDP["Data-policy PDP\n(reuses ZtnaPolicyEngine design:\ndeny/most-restrictive, trace, simulation)"]
    ENF["Enforcement result tracker\n(reuses ZtnaEnforcementService state machine)"]
    EVT["AI Guardian event store\n(new tables; minimised; no raw payload — G-13)"]
  end

  subgraph Platform["Existing SKANDA platform services"]
    AUTH["authMiddleware + rbac/permissions\n(+ ai_guardian.* permissions)"]
    FLAG["Per-tenant feature flags\n(ZtnaFeatureFlagService pattern)"]
    AUD["EnterpriseAuditService → DurableAuditLedger"]
    ISO["ISO 42001 master data\n(src/data/iso42001MasterData.ts only — G-05)"]
    SIA["AI-SIA records (iso42001Routes.ts)"]
    RISK["Risk register\n(EnterpriseRiskIntelligenceEngine → needs persistence)"]
    FIND["Live-monitoring findings + CAPA\n(CapaLifecycleEngine, SQLite)"]
    EVD["Evidence (SecureEvidenceService + canonical evidence)"]
    POL["Policy governance (AI usage policy document)"]
    UI["navConfig 'AI Governance' destination,\nPageLayout/StateView, Recharts"]
    JOBS["Job runner\n(ZtnaBackgroundJobs pattern — G-12)"]
  end

  subgraph DoNotUse["Do not use as-is"]
    X1["FEATGenAIRiskSentinel.tsx (fake BLOCKED) — G-03"]:::bad
    X2["iso42001 red-team (always BLOCKED) — G-04"]:::bad
    X3["IntegrationFabricService / SDK adapters (simulated) — G-17"]:::bad
    X4["OutboxBrokerService / TelemetryIngestionPipeline (simulated)"]:::bad
    X5["/api/persistence/* global blob — G-01"]:::bad
    X6["EnterpriseSecretsManager literal key — G-09"]:::bad
  end

  GW --> VER
  BX -.-> VER
  SWG -.-> VER
  VER --> NORM --> CLS --> PDP --> ENF --> EVT
  GW <-- "inline decide (p95 < 150 ms)" --> PDP
  REG --> PDP
  EVT --> FIND --> RISK
  EVT --> AUD
  PDP --> AUD
  FIND --> EVD
  REG --> SIA --> ISO
  POL --> PDP
  AUTH --> AIG
  FLAG --> AIG
  JOBS --> CLS
  EVT --> UI
  classDef bad fill:#fde8e8,stroke:#b91c1c,color:#7f1d1d;
```

## 2. Entities to extend rather than duplicate

| Concept | Existing entity / service (evidence) | Extension (to be specified at Gate 2) | Why not new |
|---|---|---|---|
| AI application / AI system | `AISystemRecord` (`server/iso42001Routes.ts:63-78`), `/ai-systems` API | Add the AI application fields (identifiers, category, approval status, owner, permitted classifications, data-handling attributes with source and date, discovery fields), and persist it. A discovered application enters as `DISCOVERED_UNCLASSIFIED` | Rule: one registry. Today it is in memory only, so persistence is needed anyway (G-07) |
| AI risk | `AISIARecord` (`:119-137`) + `EnterpriseRiskIntelligenceEngine` risks | Link application → AI-SIA → risk; no new risk type | Avoids a parallel AI-risk register |
| AI usage policy (human-readable) | Policy governance engine / `PolicyRepository` | Policy document type "AI acceptable use" linked to machine policies | Reuses versioning and approval |
| Machine-enforceable data policy | ZTNA policy model (`ztna_policies`, `ztna_policy_versions`, `ZtnaPolicyEngine.ts`) — **pattern only** | New `ai_guardian` policy tables that follow the same versioning, rule priority, trace and simulation semantics | ZTNA rules model network access (identity/device/app), not data classifications; reusing its tables would mix two domains. **Reuse the code shape, not the rows** (ADR at Gate 2) |
| Enforcement outcome | ZTNA enforcement state machine (`ZtnaEnforcementService.ts:2-15`, `ztna_enforcement_actions`) | Same states, mapped to the AI Guardian result set (`CONFIRMED_*`, `ENFORCEMENT_REQUESTED_UNCONFIRMED`, `ENFORCEMENT_FAILED`, `NOT_ENFORCEABLE_MONITOR_ONLY`) | Proven truthful-enforcement semantics with reconciliation |
| Integration / connector | ZTNA adapter contract + capability manifest (`adapters/IZtnaProviderAdapter.ts`); live-monitoring `IntegrationBinding` (`signalNormalization.ts:32`); real GitHub connector shape (`server/connectors/GitHubMonitoringConnector.ts`) | AI Guardian adapter interface (`ingest`, `decide`, `enforce`, `confirm`, `health`) with the coverage manifest as data | Avoids a third adapter framework |
| Ingested signal | `SecuritySignal` + jobs + dead letters (`LiveMonitoringRepository.ts`) | New AI Guardian event type with a **minimised** schema; reuse the job, retry, DLQ and replay mechanics | The raw-payload behaviour (G-13) makes the existing signal table unsuitable for prompt-derived data |
| Security event → incident | Live-monitoring findings (dedup key, retest, verified closure) + CAPA | **Decision required (G-11):** extend findings into a platform incident entity, used by AI Guardian and later by other modules | No incident engine exists to extend |
| Audit trail | `EnterpriseAuditService` → `DurableAuditLedger` | New action types: `aig.decision`, `aig.reveal`, `aig.policy.*`, `aig.exception.*`, `aig.capture.*` | Already append-only and hash-chained |
| Evidence artefact | `SecureEvidenceService`, canonical evidence | Generated artefacts (policy history, simulation reports, coverage snapshots) with a SHA-256 digest | Single evidence store |
| ISO 42001 controls | `src/data/iso42001MasterData.ts` | Reference by `controlCode` only; mapping status `PROPOSED_REQUIRES_GRC_REVIEW` until verified | Avoid the conflicting copy in `iso42001Routes.ts` (G-05) |
| Permissions | `server/rbac/permissions.ts` | `ai_guardian.read`, `.policy.manage`, `.policy.approve`, `.investigate`, `.reveal`, `.reveal.approve`, `.capture.manage`, `.integration.manage`, `.access_log.review` | Single permission model |
| Feature enablement | `ZtnaFeatureFlagService` pattern (default OFF per tenant) | `ai_guardian` flags per tenant (enabled, per-integration, content capture OFF) | Deny-by-default rollout |
| Navigation / UI | `src/navigation/navConfig.ts` "AI Governance" destination; `PageLayout` | Nine AI Guardian workspaces under AI Governance | One navigation config |

## 3. New components that will need an ADR and your approval at Gate 2

| Component | Reason it cannot be reused |
|---|---|
| Classification engine (detectors, dictionaries, EDM / fingerprint indexes) | Not found in repository |
| Data-policy PDP service | The ZTNA PDP is specific to network access; only its design is reused |
| AI Guardian event store (minimised schema, retention classes) | The existing signal store keeps raw payloads |
| Platform security-incident entity | None exists (G-11) |
| Notification delivery | None exists (G-14) |
| KMS / secret store integration | The current manager is simulated (G-09) |
| Durable job runner | Jobs currently run inline on HTTP requests (G-12) |
