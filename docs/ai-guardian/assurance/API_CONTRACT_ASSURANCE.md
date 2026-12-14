# SKANDA ENTERPRISE AI GUARDIAN – API CONTRACT ASSURANCE
## Route Namespace Analysis, Endpoint Inventory, Authentication Contracts, and Choke Point Verification

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:32:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Route Namespace Architecture & Consistency Evaluation

### 1.1 Namespace Analysis
The Increment 3 implementation establishes a unified, hierarchical REST API namespace under `/api/v1/ai-guardian/`:
- Device Gateway: `/api/v1/ai-guardian/device/*`
- Telemetry Ingestion Gateway: `/api/v1/ai-guardian/telemetry/*`
- Policy Distribution Authority: `/api/v1/ai-guardian/policy/*`

```
+----------------------------------------------------------------------------------------------------+
|                                AI GUARDIAN ROUTE NAMESPACE ARCHITECTURE                            |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  /api/v1/ai-guardian/                                                                              |
|  ├── device/                                                                                       |
|  │   ├── enroll/initiate (POST)       [Auth: Admin User Session, Choke: EXTERNAL_INTEGRATIONS]    |
|  │   ├── enroll/claim (POST)          [Auth: Public Invitation,  Choke: EXTERNAL_INTEGRATIONS]    |
|  │   ├── enroll/begin (POST)          [Auth: Secret Hash,        Choke: EXTERNAL_INTEGRATIONS]    |
|  │   ├── enroll/complete (POST)       [Auth: Challenge Nonce,    Choke: EXTERNAL_INTEGRATIONS]    |
|  │   ├── token/renew (POST)           [Auth: Device DPoP Token,  Choke: EXTERNAL_INTEGRATIONS]    |
|  │   └── heartbeat (POST)             [Auth: Device DPoP Token,  Choke: EXTERNAL_INTEGRATIONS]    |
|  │                                                                                                 |
|  ├── telemetry/                                                                                    |
|  │   └── events/batch (POST)          [Auth: Device DPoP Token,  Choke: LIVE_TELEMETRY_INGESTION]  |
|  │                                                                                                 |
|  └── policy/                                                                                       |
|      ├── current (GET)                [Auth: Device DPoP Token,  Choke: POLICY_DISTRIBUTION_AND_SYNC]|
|      ├── status (GET)                 [Auth: Device DPoP Token,  Choke: POLICY_DISTRIBUTION_AND_SYNC]|
|      ├── manifest (GET)               [Auth: Device DPoP Token,  Choke: POLICY_DISTRIBUTION_AND_SYNC]|
|      └── acknowledge (POST)           [Auth: Device DPoP Token,  Choke: POLICY_DISTRIBUTION_AND_SYNC]|
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 1.2 Namespace Consistency Decision (DEC-INC3.1-01)
- **Status:** **CONFIRMED & RETAINED**.
- **Rationale:** The implemented `/api/v1/ai-guardian/{subsystem}/*` hierarchy is consistent, avoids collision with generic server routes, and aligns exactly with the browser extension clients (`ExtensionEnrollmentClient`, `ExtensionTelemetryClient`, `ExtensionPolicyClient`).
- **Resolution:** Retain the implemented route namespace across backend and extension. Ensure all documentation strictly reflects these paths. Never run parallel route aliases.

---

## 2. Complete Endpoint Assurance Register

| Method | Path | Target Router | Authentication Scheme | Required Capability | Max Payload | Schema Guard | Status |
|:---|:---|:---|:---|:---|:---|:---|:---|
| `POST` | `/api/v1/ai-guardian/device/enroll/initiate` | `deviceRouter` | Admin Session JWT | `EXTERNAL_INTEGRATIONS` | 16 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/device/enroll/claim` | `deviceRouter` | Public Pre-Auth Secret | `EXTERNAL_INTEGRATIONS` | 16 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/device/enroll/begin` | `deviceRouter` | Public Pre-Auth Secret | `EXTERNAL_INTEGRATIONS` | 32 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/device/enroll/complete` | `deviceRouter` | Nonce + SPKI Sig | `EXTERNAL_INTEGRATIONS` | 32 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/device/token/renew` | `deviceRouter` | Device Access + DPoP | `EXTERNAL_INTEGRATIONS` | 16 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/device/heartbeat` | `deviceRouter` | Device Access + DPoP | `EXTERNAL_INTEGRATIONS` | 32 KB | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/telemetry/events/batch` | `telemetryRouter`| Device Access + DPoP | `LIVE_TELEMETRY_INGESTION` | 256 KB | Table Check | **VERIFIED** |
| `GET` | `/api/v1/ai-guardian/policy/current` | `policyRouter` | Device Access + DPoP | `POLICY_DISTRIBUTION_AND_SYNC`| 0 (GET) | Table Check | **VERIFIED** |
| `GET` | `/api/v1/ai-guardian/policy/status` | `policyRouter` | Device Access + DPoP | `POLICY_DISTRIBUTION_AND_SYNC`| 0 (GET) | Table Check | **VERIFIED** |
| `GET` | `/api/v1/ai-guardian/policy/manifest` | `policyRouter` | Device Access + DPoP | `POLICY_DISTRIBUTION_AND_SYNC`| 0 (GET) | Table Check | **VERIFIED** |
| `POST` | `/api/v1/ai-guardian/policy/acknowledge` | `policyRouter` | Device Access + DPoP | `POLICY_DISTRIBUTION_AND_SYNC`| 16 KB | Table Check | **VERIFIED** |

---

## 3. Choke Point & Async Fail-Closed Verification

1. **Activation Lock Refusal:**
   - Every live entry point is registered with `ActivationLockGuard.registerLiveEntryPoint()`.
   - Verified empirically: when capabilities default to `LOCKED`, endpoints immediately return `HTTP 423 Locked`.
2. **Schema Presence Fail-Closed:**
   - If migration tables are missing, endpoints invoke `TelemetrySchemaPresenceGuard.assertSchemaPresent()` or `PolicySchemaPresenceGuard.assertSchemaPresent()`.
   - Verified empirically: missing tables result in `HTTP 503 Service Unavailable`, preventing unmigrated queries or crashes.
3. **Async Handler Safety in Express 4:**
   - Express 4 cannot catch unhandled promise rejections inside route handlers.
   - All routes are wrapped using `asyncDeviceHandler()`, ensuring rejections are caught and converted to standard fail-closed JSON error responses.
