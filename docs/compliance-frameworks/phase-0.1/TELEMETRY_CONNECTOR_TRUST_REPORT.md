# PHASE 0.1 — TELEMETRY CONNECTOR TRUST CLASSIFICATION REPORT (`CF-F-07`)

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Finding:** `CF-F-07`
- **Boundary Rule Applied:** `server/connectors/TelemetryConnectors.ts` is an other-owner file in this Invocation and remains **UNMODIFIED**; formal Change Request `CR-P01-CONN-01` is issued below.

---

## 1. Connector Classification Matrix (`server/connectors/`)

| Connector Class / File | Lines / Properties Verified | External Network / API Calls | Observed Behaviour | Classification | Production Assurance Eligibility |
|---|---|---|---|---|---|
| `GitHubMonitoringConnector` (`server/connectors/GitHubMonitoringConnector.ts`) | Lines 1–60+ (`GITHUB_API_BASE`, `tokenEnvVar`, ETag checkpoints) | Real HTTPS REST calls (`Link` header pagination, `x-ratelimit-*` headers) | Fails closed (`null` observed state / `AUTHENTICATION_PENDING`) when credential env var is absent | `LIVE_API_CONNECTOR` (`AUTHENTICATION_PENDING` when unconfigured) | Eligible **only** when authenticated, reachable, and non-mocked |
| `AwsSecurityHubConnector` (`TelemetryConnectors.ts`) | Line 97 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Inherits `BaseTelemetryConnector` `Math.random()` latency (`lines 60, 70`); returns local fixture payloads | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** from production compliance / SLA claims |
| `MicrosoftEntraIdConnector` (`TelemetryConnectors.ts`) | Line 218 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Synthetic latency + static fixtures | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `GitHubGateConnector` (`TelemetryConnectors.ts`) | Line 339 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Synthetic latency + static fixtures | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `AzureDefenderConnector` (`TelemetryConnectors.ts`) | Line 458 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Synthetic latency + static fixtures | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `JiraServiceDeskConnector` (`TelemetryConnectors.ts`) | Line 571 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Synthetic latency + static fixtures | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `MicrosoftSentinelConnector` (`TelemetryConnectors.ts`) | Line 682 (`truthStatus: 'CONFIGURED'`) | **0** HTTP / SDK calls | Synthetic latency + static fixtures | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `OktaScimConnector` (`TelemetryConnectors.ts`) | Line 795 (`truthStatus: 'INTEGRATION_READY'`) | **0** HTTP / SDK calls | Synthetic latency + stubbed pull | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `ServiceNowCmdbConnector` (`TelemetryConnectors.ts`) | Line 820 (`truthStatus: 'INTEGRATION_READY'`) | **0** HTTP / SDK calls | Synthetic latency + stubbed pull | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `QualysVulnerabilityConnector` (`TelemetryConnectors.ts`) | Line 845 (`truthStatus: 'INTEGRATION_READY'`) | **0** HTTP / SDK calls | Synthetic latency + stubbed pull | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `TenableIoConnector` (`TelemetryConnectors.ts`) | Line 870 (`truthStatus: 'INTEGRATION_READY'`) | **0** HTTP / SDK calls | Synthetic latency + stubbed pull | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |
| `DefenderForEndpointConnector` (`TelemetryConnectors.ts`) | Line 895 (`truthStatus: 'INTEGRATION_READY'`) | **0** HTTP / SDK calls | Synthetic latency + stubbed pull | **`SIMULATED` (`TEST_FIXTURE_ONLY`)** | **PROHIBITED** |

---

## 2. Structural Integrity Risks Confirmed in `TelemetryConnectors.ts`

- `BaseTelemetryConnector.validateConnection()` (line 60) fabricates `latencyMs = Math.floor(10 + Math.random() * 25)` and returns `{ success: this.credentials.isConfigured, authStatus: 'AUTHENTICATED' }` without performing any remote handshake.
- `BaseTelemetryConnector.healthCheck()` (line 70) fabricates `latencyMs = Math.floor(8 + Math.random() * 20)` and returns `'HEALTHY'` whenever `isConfigured === true`.
- Reporting these 11 classes as `'CONFIGURED'` or `'INTEGRATION_READY'` without distinguishing `SIMULATED` from `LIVE_API_CONNECTOR` misrepresents live monitoring and automated control assurance.

---

## 3. Issued Change Request (`CR-P01-CONN-01`)

- **Target:** `server/connectors/TelemetryConnectors.ts` & `src/types/telemetryTypes.ts`
- **Action Requested:** Add mandatory `executionMode: 'SIMULATED' | 'LIVE_API'` and `sourceClassification: 'TEST_FIXTURE_ONLY' | 'PRODUCTION_TELEMETRY'` on `BaseTelemetryConnector`; guard production assurance calculation and live monitoring UI badges so `SIMULATED` connectors are labeled `SIMULATED / DEMO_ONLY`, cannot emit `'HEALTHY'` live checks from `Math.random()`, and cannot satisfy automated control readiness tests (`CF-F-07`).
