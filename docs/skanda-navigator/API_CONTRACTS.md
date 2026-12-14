# SKANDA NAVIGATOR: REST API CONTRACTS & ENDPOINT SPECIFICATION
## Endpoint Inventory, DTO Schemas, Idempotency & PolicyRegistry Mapping — Phase NAV-0

---

### 1. API Architecture Conventions

All Navigator endpoints strictly adhere to Skanda API standards:
- **Prefix:** `/api/v1/navigator` (Versioned, enterprise namespace).
- **Authentication:** Mandatory session token (`Bearer` or HTTP-only cookie). Anonymous access is strictly rejected (`401 Unauthorized`).
- **Context Derivation:** Tenant ID, actor ID, and permissions are derived exclusively from verified server session context (`RequestContext`). Client-supplied tenant IDs are rejected.
- **Idempotency:** State-mutating mutations (`POST`, `PUT`, `PATCH`) require an `Idempotency-Key: <UUID>` header.
- **Optimistic Locking:** Entity updates enforce `If-Match: "<version>"` headers; mismatches return `412 Precondition Failed`.
- **Server-Controlled Fields:** DTO validation uses strict allowlists. Submitting server-controlled fields (`tenant_id`, `version`, `approved_by`, `status`) in request payloads triggers `400 Bad Request`.

---

### 2. Complete Endpoint Inventory (14 Governed Routes)

| Method | Endpoint Path | Functional Scope | Required Role / Policy | Idempotency Key? | Audit Event Recorded? |
| :---: | :--- | :--- | :--- | :---: | :---: |
| **GET** | `/api/v1/navigator/preferences` | Retrieve caller experience preferences | `navigator:preferences:read` | No | No |
| **PUT** | `/api/v1/navigator/preferences` | Update caller experience mode & settings | `navigator:preferences:write` | Yes | Yes (`NAV_PREFERENCES_UPDATED`) |
| **GET** | `/api/v1/navigator/tours` | List eligible tours for caller's role/route | `navigator:tours:read` | No | No |
| **GET** | `/api/v1/navigator/tours/:tourCode` | Get full tour definition and steps | `navigator:tours:read` | No | No |
| **POST**| `/api/v1/navigator/tours/:tourCode/progress` | Update tour step progress / completion | `navigator:tours:progress` | Yes | Yes (`NAV_TOUR_PROGRESS_UPDATED`) |
| **POST**| `/api/v1/navigator/tours/:tourCode/reset` | Reset tour progress (re-take tour) | `navigator:tours:progress` | Yes | Yes (`NAV_TOUR_RESET`) |
| **GET** | `/api/v1/navigator/guidance` | Query contextual guidance for route/activity | `navigator:guidance:read` | No | No |
| **GET** | `/api/v1/navigator/guidance/:guidanceCode` | Retrieve specific guidance definition | `navigator:guidance:read` | No | No |
| **POST**| `/api/v1/navigator/guidance` | Draft new guidance definition | `navigator:guidance:admin` | Yes | Yes (`NAV_GUIDANCE_DRAFTED`) |
| **POST**| `/api/v1/navigator/guidance/:id/approve` | Four-Eyes approval & publication | `navigator:guidance:publish` | Yes | Yes (`NAV_GUIDANCE_PUBLISHED`) |
| **GET** | `/api/v1/navigator/recommendations` | List active next-best-actions (filtered) | `navigator:recommendations:read` | No | No |
| **POST**| `/api/v1/navigator/recommendations/:id/dismiss` | Dismiss recommendation with reason | `navigator:recommendations:dismiss` | Yes | Yes (`NAV_RECOMMENDATION_DISMISSED`) |
| **POST**| `/api/v1/navigator/recommendations/:id/postpone`| Postpone recommendation until date | `navigator:recommendations:write` | Yes | Yes (`NAV_RECOMMENDATION_POSTPONED`) |
| **GET** | `/api/v1/navigator/dashboard` | Unified journey summary & metrics | `navigator:dashboard:read` | No | No |

---

### 3. Core DTO Payloads & Validation Schemas

#### 3.1 Update User Preferences (`PUT /api/v1/navigator/preferences`)
```typescript
export interface UpdatePreferencesDto {
  experienceMode: 'GUIDED' | 'PROFESSIONAL' | 'CONSULTANT';
  guidanceDensity?: 'MINIMAL' | 'STANDARD' | 'DETAILED';
  themePreference?: 'LIGHT' | 'DARK' | 'SYSTEM';
  activeFrameworkFilter?: string[]; // Max 20 framework codes
  resumeActivityId?: string; // Valid UUID or activity code
  resumeRoute?: string; // Max 255 chars, relative path only
}
```

#### 3.2 Update Tour Progress (`POST /api/v1/navigator/tours/:tourCode/progress`)
```typescript
export interface UpdateTourProgressDto {
  tourVersion: number;
  currentStep: number;
  isCompleted?: boolean;
  isSkipped?: boolean;
}
```

#### 3.3 Dismiss Recommendation (`POST /api/v1/navigator/recommendations/:id/dismiss`)
```typescript
export interface DismissRecommendationDto {
  reason: string; // Min 10 chars, max 500 chars (mandatory justification)
  riskAccepted?: boolean;
}
```

---

### 4. Standardized Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "NAV_PRECONDITION_FAILED",
    "message": "Resource version conflict: provided ETag does not match current state.",
    "correlationId": "req-98f2b74c-5a91",
    "timestamp": "2026-11-18T19:25:00.000Z"
  }
}
```
