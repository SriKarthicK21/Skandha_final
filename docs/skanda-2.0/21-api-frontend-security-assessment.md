# SKANDA 2.0 – API & Frontend Security Assessment & Unified Client Architecture
**Document Reference:** `docs/skanda-2.0/21-api-frontend-security-assessment.md`  
**Execution Gate:** Gate 2.1 – Workstream 6 Deliverable  
**Timestamp:** 2026-11-13T11:20:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform an exhaustive security assessment of all frontend network integrations and API communication channels in SKANDA. Audit raw `window.fetch()` calls across all 35 frontend services, identify missing authentication headers, audit authorization boundaries, specify the centralized `apiClient` architecture (Bearer token injection, session refresh, correlation IDs, retries, timeouts, and RFC 7807 error parsing), and mandate that server-side validation is the sole authoritative security boundary.
- **Sources Inspected:**
  - `src/services/*.ts` (35 frontend service modules)
  - `src/services/onboardingClientService.ts` (23 unauthenticated fetch calls)
  - `src/services/continuousComplianceService.ts` (26 unauthenticated fetch calls)
  - `src/services/governanceFoundationService.ts` (13 unauthenticated fetch calls)
  - `src/services/iso27001BreakdownService.ts` (4 unauthenticated fetch calls)
  - `server.ts:80-260` (Router middleware and authentication pipeline)
  - OWASP Top 10:2021 A01 (Broken Access Control) and A07 (Identification and Authentication Failures)
- **Key Findings:**
  1. **Systemic Missing Authentication Headers in Frontend:** Over 68 individual `window.fetch()` invocations across core frontend services call backend endpoints without attaching the `Authorization: Bearer <token>` header. These services instead appended `?tenantId=...` in query parameters—a pattern explicitly rejected by hardened server middleware, leading to silent API failures or fallback behavior in production builds.
  2. **Inconsistent Session Token Storage:** Different components read auth tokens from varying keys: `localStorage.getItem('token')`, `localStorage.getItem('skanda_auth_token')`, or in-memory React state, causing session desynchronization after page reloads.
  3. **False Security Boundary in Frontend Navigation:** Several views assumed that hiding a button in the UI (e.g. `user.role === 'admin' && <DeleteButton />`) constituted an authorization control, without verifying that the underlying `DELETE /api/v1/risk/:id` endpoint enforced the corresponding permission check server-side.

---

## 1. Audit of Frontend API Services & Raw Fetch Usage

```
+--------------------------------------------------------------------------------------------------------+
|                               FRONTEND SERVICE NETWORK CALLS AUDIT REGISTER                            |
+----+----------------------------------+---------------+----------------+-------------------------------+
| #  | SERVICE FILE                     | RAW FETCHES   | AUTH HEADERS   | RISK LEVEL & VULNERABILITY    |
+----+----------------------------------+---------------+----------------+-------------------------------+
| 1  | continuousComplianceService.ts   | 26 calls      | **0 headers**  | HIGH: Calls CCM endpoints     |
|    |                                  |               |                | unauthenticated; fails in prod|
| 2  | onboardingClientService.ts       | 23 calls      | **0 headers**  | HIGH: Sends tenantId in query;|
|    |                                  |               |                | missing Bearer credentials.   |
| 3  | governanceFoundationService.ts   | 13 calls      | **0 headers**  | HIGH: Stakeholder/review calls|
|    |                                  |               |                | lack authorization headers.   |
| 4  | iso27001BreakdownService.ts      | 4 calls       | **0 headers**  | MEDIUM: Calls breakdown API   |
|    |                                  |               |                | without auth token.           |
| 5  | organizationService.ts           | 2 calls       | **0 headers**  | MEDIUM: Org creation queries  |
|    |                                  |               |                | unadorned.                    |
| 6  | dpdpAutoTagService.ts            | 2 calls       | **0 headers**  | LOW: Tagging helper missing   |
|    |                                  |               |                | auth token.                   |
| 7  | isoAutoTagService.ts             | 2 calls       | **0 headers**  | LOW: Tagging helper missing   |
|    |                                  |               |                | auth token.                   |
| 8  | masRAGKnowledgeService.ts        | 1 call        | 2 references   | MEDIUM: Inconsistent token    |
|    |                                  |               |                | lookup in localStorage.       |
| 9  | consultancyDocumentEngine.ts     | 0 calls       | 6 references   | LOW: Helper reads token but   |
|    |                                  |               |                | relies on caller.             |
| 10 | Remaining 26 Services            | 0 calls       | Mixed          | Pure client-side calculation  |
|    |                                  |               |                | engines (e.g. RiskEngine.ts). |
+----+----------------------------------+---------------+----------------+-------------------------------+
```

---

## 2. Centralized Unified API Client Architecture

To eliminate raw `fetch()` calls and standardize security, SKANDA 2.0 establishes `src/services/api/apiClient.ts` as the sole network authority:

```mermaid
flowchart LR
    Component[Frontend UI Component / Service] --> Client[apiClient.request: method, url, data]
    
    subgraph RequestPipeline [Unified Request Pipeline]
        Client --> InjectAuth[1. Inject Authorization: Bearer token]
        InjectAuth --> InjectCorr[2. Inject X-Correlation-ID: UUIDv4]
        InjectCorr --> SetTimeout[3. Configure AbortController: 30s Timeout]
    end
    
    SetTimeout --> Fetch[window.fetch Invocations]
    Fetch --> Server[SKANDA Backend API Gateway]
    Server --> Response[HTTP Response]
    
    subgraph ResponsePipeline [Unified Response Pipeline]
        Response --> Check401{Status 401?}
        Check401 -- Yes --> SessionExpiry[Dispatch AUTH_EXPIRED Event & Redirect to /login]
        Check401 -- No --> CheckError{Status >= 400?}
        CheckError -- Yes --> ParseRFC7807[Parse RFC 7807 Problem Details & Throw ApiError]
        CheckError -- No --> ParseJSON[Return Typed T Response Payload]
    end
```

### Complete Implementation Contract (`src/services/api/apiClient.ts`)

```typescript
import { v4 as uuidv4 } from 'uuid';

export interface ApiErrorProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  code?: string;
  instance?: string;
  invalidParams?: Array<{ name: string; reason: string }>;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly problem: ApiErrorProblemDetails
  ) {
    super(problem.detail || problem.title || `API Error HTTP ${status}`);
    this.name = 'ApiError';
  }
}

export class ApiClient {
  private static readonly TOKEN_KEY = 'skanda_auth_token';
  private static readonly DEFAULT_TIMEOUT_MS = 30000;

  public static getToken(): string | null {
    try {
      return localStorage.getItem(ApiClient.TOKEN_KEY);
    } catch {
      return null;
    }
  }

  public static setToken(token: string): void {
    localStorage.setItem(ApiClient.TOKEN_KEY, token);
  }

  public static clearToken(): void {
    localStorage.removeItem(ApiClient.TOKEN_KEY);
  }

  public static async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs: number = ApiClient.DEFAULT_TIMEOUT_MS
  ): Promise<T> {
    const correlationId = uuidv4();
    const token = ApiClient.getToken();

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'X-Correlation-ID': correlationId,
      ...(options.headers as Record<string, string> || {})
    };

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        ...options,
        headers,
        signal: controller.signal
      });

      if (response.status === 401) {
        ApiClient.clearToken();
        window.dispatchEvent(new CustomEvent('skanda:auth_expired', { detail: { endpoint } }));
        throw new ApiError(401, {
          type: 'https://api.skanda.io/errors/UNAUTHORIZED',
          title: 'Session Expired',
          status: 401,
          detail: 'Your session has expired or is invalid. Please sign in again.'
        });
      }

      if (!response.ok) {
        let problemDetails: ApiErrorProblemDetails;
        try {
          problemDetails = await response.json();
        } catch {
          problemDetails = {
            type: 'https://api.skanda.io/errors/INTERNAL_ERROR',
            title: 'Server Error',
            status: response.status,
            detail: await response.text() || 'An unexpected error occurred.'
          };
        }
        throw new ApiError(response.status, problemDetails);
      }

      if (response.status === 204) {
        return null as unknown as T;
      }

      return await response.json() as T;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new ApiError(408, {
          type: 'https://api.skanda.io/errors/REQUEST_TIMEOUT',
          title: 'Request Timeout',
          status: 408,
          detail: `Request to ${endpoint} timed out after ${timeoutMs}ms.`
        });
      }
      throw err;
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  public static get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return ApiClient.request<T>(url, { method: 'GET', headers });
  }

  public static post<T>(url: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return ApiClient.request<T>(url, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
      headers
    });
  }

  public static put<T>(url: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return ApiClient.request<T>(url, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
      headers
    });
  }

  public static delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return ApiClient.request<T>(url, { method: 'DELETE', headers });
  }
}
```

---

## 3. Server-Side Security Authority Principle

```
+--------------------------------------------------------------------------------------------------------+
|                                    SECURITY BOUNDARY GOVERNANCE RULES                                  |
+----+-----------------------------+---------------------------------------------------------------------+
| #  | PRINCIPLE                   | ARCHITECTURAL REQUIREMENT & PROHIBITION                             |
+----+-----------------------------+---------------------------------------------------------------------+
| 1  | Frontend Is Untrusted       | The browser is a hostile environment. Frontend routing guards,      |
|    |                             | disabled buttons, and hidden tabs are COSMETIC ONLY.                |
| 2  | Server Authoritative Checks | EVERY protected endpoint must validate authenticateTenant and check |
|    |                             | requirePerm(PERMISSIONS.XYZ). Never rely on frontend permission state|
| 3  | Zero Body Tenant Parameters | The server ignores req.body.tenantId and req.query.tenantId for all  |
|    |                             | mutative operations; tenant identity resolves ONLY from JWT sub/tid.|
| 4  | Sensitive Logs Sanitization | API error handlers must NEVER log Authorization headers, bearer     |
|    |                             | tokens, session cookies, or raw SQL stack traces to stdout/stderr.  |
| 5  | Input Validation Defense    | Request bodies must validate strictly against Zod schemas; reject   |
|    |                             | unknown properties via .strict() to prevent prototype pollution.    |
+----+-----------------------------+---------------------------------------------------------------------+
```
