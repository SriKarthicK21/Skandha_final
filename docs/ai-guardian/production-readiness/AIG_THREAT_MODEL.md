# SKANDA AI GUARDIAN — Threat Model (STRIDE & Abuse Cases)

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D22` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#22 — AIG_THREAT_MODEL.md` (§10) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Trust Boundaries

```mermaid
flowchart LR
  T0["TB1: Untrusted GenAI Web DOM (chatgpt.com / claude.ai)"] -->|postMessage / DOM Events| T1["TB2: MV3 Extension Content Script"]
  T1 -->|chrome.runtime.sendMessage (Verified Sender + Schema)| T2["TB3: Extension Service Worker & IndexedDB Identity"]
  T2 -->|HTTPS + RFC 9449 DPoP + Body Digest| T3["TB4: Express API Gateway (server.ts)"]
  T3 -->|withTenantScope SET LOCAL app.current_tenant_id| T4["TB5: PostgreSQL + FORCE RLS & KMS/Vault"]
  T3 -->|Admin Session JWT + RBAC + Break-Glass| T5["TB6: GRC Admin & Privacy Officer"]
  T4 -->|Redacted-First Opt-In Only| T6["TB7: External AI Providers (ProviderRouter Mode P)"]
```

---

## 2. STRIDE Matrix Across All 7 Surfaces

| Surface | STRIDE Threat | Specific Attack / Weakness in Baseline or `WT` | Linked Finding | Current Mitigation Status | Target Mitigation (`RECOMMENDATION`) |
|---|---|---|---|---|---|
| **Extension (`D1`)** | **S**poofing / **T**ampering | Malicious host-page script intercepts DOM/monkey-patches `Element.prototype` or sends forged `chrome.runtime` messages | `AIG-FND-012` | Partial (`sender.id` + `event.isTrusted` checked; closed Shadow DOM; zero `declarativeNetRequest`) | Enterprise MDM force-install + `chrome.scripting` isolated world + `declarativeNetRequest` policy rules |
| **Extension (`D1`)** | **E**levation / **I**nformation Disclosure | Unmanaged user disables extension, opens Incognito, or reads unredacted card/bank/secret via `redactText` gap | `AIG-FND-011`, `012` | Open P0 (`redactText` skips cards/bank/unspaced Aadhaar) | Intune `IncognitoModeAvailability=1` + complete shared `redactText` & Verhoeff |
| **Transport (`D2/D3`)** | **S**poofing / **R**epudiation | Replay captured `dpop+jwt`, omit optional `ath`, or intercept tampered body (no raw-body HMAC) | `AIG-FND-005`, `006` | **FAIL** (`ath` optional; RAM replay cache; no payload integrity binding) | Mandatory `ath`, atomic PG `jti` insert, raw-body SHA-256 claim (`bdy`) / HMAC |
| **Ingestion (`D2/D11`)** | **D**enial of Service / **I**nformation Disclosure | Flood `/events/batch` up to 50 events/call across parallel loops saturating synchronous SQLite; sneak PII in 256-char `metadata` value | `AIG-FND-016`, `022` | **FAIL** (no rate limiter; metadata string values unscanned) | Per-device & per-tenant rate limiter + PG async pool + strict schema enum metadata values |
| **Storage & KMS (`D3/D10`)** | **I**nformation Disclosure / **T**ampering | Read plaintext DEK (`akv-wrap:hex`) from wrapped credential store; cross-tenant read on SQLite/un-RLS tables | `AIG-FND-002`, `003` | **FAIL** (P0 `akv-wrap` plaintext; 018–021 unapplied with zero RLS) | Cloud KMS / Azure Key Vault real `wrapKey`/`unwrapKey` + PostgreSQL `FORCE RLS` |
| **AI Gateway (`D8`)** | **T**ampering (Prompt Injection) / **I**nformation Disclosure | Craft GenAI prompt/domain strings containing adversarial instructions targeting Skanda AI incident triage; send raw secret to external LLM | `AIG-FND-023` | `Mode P` blocks external Gemini today (`GOOD`); prompt-injection guards undefined | XML/JSON untrusted data fencing, strict Zod schema validation, zero AI write authority |
| **Admin & Privacy (`D5/D10`)** | **E**levation of Privilege / **I**nformation Disclosure | Low-privilege `EXECUTIVE_VIEWER` queries `GET /device` to harvest employee `user_id` attribution or `POST /:id/revoke` to blind fleet | `AIG-FND-008`, `009` | **FAIL** (`deviceRoutes.ts` has zero RBAC & zero `EMPLOYEE_MONITORING` lock) | Granular RBAC per endpoint + default pseudonyms + Privacy Officer break-glass SoD |

---

## 3. High-Risk Abuse Cases (§10)

| Abuse Case ID | Threat Actor | Attack Path | Current Outcome (`WT` / `HEAD`) | Required Residual Risk Control |
|---|---|---|---|---|
| `ABUSE-01` | Malicious / Curious Insider Admin | Tenant `GRC_ANALYST` or `EXECUTIVE_VIEWER` calls `GET /api/v1/ai-guardian/device` and scrapes employee `user_id -> device` activity logs without DPO approval. | **SUCCEEDS** (`AIG-FND-008`: zero RBAC & zero privacy lock check on `deviceRoutes.ts`). | Remove `user_id` from telemetry/device responses; resolve via `aig_privacy_identity_vault` only under dual-approved timed break-glass ticket. |
| `ABUSE-02` | External Attacker with Stolen / Revoked Token | Reuses stolen access token after admin clicks Revoke Device when API pod lacks DB connection, OR crafts DPoP proof omitting `ath`. | **SUCCEEDS** (`AIG-FND-005`: `else` RAM bypass skips revocation check; `AIG-FND-006`: `ath` optional). | Return `HTTP 503` if DB handle unavailable in `authenticateDevice()`; enforce mandatory `ath` claim & atomic DB replay check. |
| `ABUSE-03` | Rogue Employee Bypassing DLP | Copies proprietary TypeScript repo / confidential doc into Incognito window, uploads a PDF (`documents.ts:80` or drag-drop outside form), or calls ChatGPT API via `curl`. | **SUCCEEDS** on Incognito/`curl`/API (`AIG-FND-012`); PDF blocked at submit `<form>` only. | Intune policy forces extension & disables Incognito + DevTools; ZTNA / SWG egress proxy policy governs API/CLI endpoints. |
| `ABUSE-04` | Compromised Policy Signing / Rollback | Attacker replays older permissive policy JWS or tricks extension into downgrading rules after device clock manipulation. | **MITIGATED IN PROTO** (`lifecycle.ts` checks monotonic `sequence_number` + `performance.now` anchor), **EXCEPT `content.ts` ignores policies anyway (`AIG-FND-010`)!** | Connect `content.ts` strictly to signed `ExtensionPolicyStore` with immutable credential block baseline & monotonic sequence pinning. |
