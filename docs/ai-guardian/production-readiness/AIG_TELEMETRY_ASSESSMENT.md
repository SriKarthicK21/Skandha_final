# SKANDA AI GUARDIAN — D2: Telemetry Ingestion Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D06` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D2 — Telemetry Ingestion` (Deliverable #6) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope
End-to-end telemetry ingestion lifecycle, schema validation, deduplication, privacy allowlisting, rate limiting, queue durability, and data minimisation (`server/routes/telemetryRoutes.ts`, `server/middleware/telemetryValidationMiddleware.ts`, `server/services/aiGuardian/telemetry/*`, `extension/lib/telemetry/*`). **FACT (`EVD-001`, `EVD-006`):** All runtime AI Guardian telemetry paths are **absent from `HEAD eaa2b34d`** (`WT_ONLY`).

---

## 2. End-to-End Lifecycle Trace (Baseline `HEAD` vs `WT`)

| Lifecycle Stage | `HEAD (eaa2b34d)` | Working Tree (`WT_ONLY`) Status & Ordering Verification | Evidence |
|---|---|---|---|
| 1. Extension Collection & Queueing | `ABSENT` | `PARTIAL / DISCONNECTED`: `background.ts:135` buffers into `LocalStateStore`; `telemetry/client.ts:34` reads volatile `ExtensionTelemetryOutbox`. | `EVD-011`, `EVD-015` |
| 2. Transport Authentication (Extension -> Server) | `ABSENT` | `OUT OF ORDER / BROKEN`: `telemetry/client.ts:48` sends `Bearer` to `localhost:3000`; `server.ts:185` runs `authenticateTenant` (Human JWT) BEFORE `telemetryRouter`; `deviceAuthMiddleware` rejects `Bearer` with `401 DPOP_SCHEME_REQUIRED`. | `EVD-011`, `EVD-016` |
| 3. Signature Verification before Parsing | `ABSENT` | `ABSENT (HMAC) / PARTIAL (DPoP)`: Zero raw-body HMAC signature check (despite `CLM-03`); `express.json({ limit: '50mb' })` (`server.ts:125`) parses JSON BEFORE `telemetryRouter`; DPoP signs method/URL only (`ath` optional). | `EVD-016`, `EVD-017` |
| 4. Capability Activation Lock & Schema Guard | `ABSENT` | `PRESENT (BUT FAILS CLOSED ON MISSING DB)`: `requireLiveTelemetryIngestionLock` (`createInternalTenantScope` with `isPlatformAdmin: true`) -> `TelemetrySchemaPresenceGuard` queries `sqlite_master` on unassigned `activeDatabase` (`503`). | `EVD-011`, `EVD-016` |
| 5. Envelope Validation | `ABSENT` | `PRESENT`: Validates UUID `batch_id`, ISO `sent_at`, `1 <= events.length <= 50`, payload `<= 256KB` (`telemetryValidationMiddleware.ts:33-92`). | `EVD-016` |
| 6. Tenant Resolution | `ABSENT` | `PRESENT (WHEN DB EXISTS)`: Derived from `req.deviceContext.tenantId` after rejecting client-asserted `tenantId`/`userId` headers/props (`deviceAuthMiddleware.ts:55-84`). | `EVD-016` |
| 7. Privacy Guard & Schema v2 Field Validation | `ABSENT` | `PRESENT`: Per-event allowlist of 13 keys + 26 Class A keyword substrings (`prompt`, `raw_text`, `content`, `ssn`, etc.) + FQDN check + bounds (`privacyGuard.ts:16-240`). | `EVD-013`, `EVD-016` |
| 8. Deduplication / Idempotency | `ABSENT` | `PRESENT`: Canonical SHA-256 digest over `aig_telemetry_deduplication(tenant_id, device_id, event_id)`; returns `DUPLICATE` or `IDEMPOTENCY_CONFLICT` inside SQLite savepoint (`ingestionService.ts:46-90`). | `EVD-013`, `EVD-016` |
| 9. Persistence & Outbox / Alert / Audit | `ABSENT` | `PARTIAL -> ABSENT`: Inserts synchronously into SQLite `aig_telemetry_events`; **zero** PostgreSQL persistence, **zero** audit log per accepted/rejected batch, **zero** downstream alerting/CAPA/incident publication. | `EVD-011`, `EVD-016` |

---

## 3. Protocol, Replay, Rate Limit & Data Minimisation Assessment

- **Schema Drift (`AIG-FND-022`):** `extension/lib/privacy/dataClasses.ts:23-35` produces camelCase `ClassBDecisionPayload` (`eventId`, `platformId`, `decision`, `contentFingerprintSha256`, `timestampCoarse`), whereas backend `TelemetryPrivacyGuard` requires snake_case `TelemetryEvent` (`event_id`, `event_type`, `timestamp`, `sequence_number`, `destination_domain`). No translator bridges the two.
- **Clock Skew & Ordering:** `privacyGuard.ts:138-142` permits `timestamp` up to `+24h` in future and `-60 days` in past; `sequence_number` must be integer `>= 1`, though the server does **not** enforce monotonicity or detect sequence gaps across batches (silently accepts arbitrary sequence numbers).
- **Rate Limiting, DLQ & Backpressure:** Zero per-device or per-tenant HTTP rate limiter exists (`AIG-FND-016`). Rejected events (`PRIVACY_VIOLATION` / `INGESTION_ERROR`) are simply dropped with `error_code` ack and zero dead-letter storage or retry backoff in `background.ts`.
- **Data Minimisation Inventory (`aig_telemetry_events` in `021:17-36`):**
  - Stored columns: `event_id`, `tenant_id`, `device_id`, `event_type`, `timestamp`, `sequence_number`, `destination_domain` (bare FQDN only), `destination_path_hash` (SHA-256), `rule_id`, `action_taken`, `pattern_category`, `match_count`, `content_length`, `entropy_score`, `metadata` (up to 10 scalar K/V pairs <=256 chars), `attestation_level`, `ingested_at`.
  - **Privacy Risk in `metadata` (`privacyGuard.ts:199-237`):** While `privacyGuard` blocks 26 blacklisted substrings in metadata *keys*, metadata string **values** (`<= 256` chars each) are NOT scanned for Class A PII/secrets/emails (`EVD-016`)! An extension bug placing a raw snippet under key `note` passes `PrivacyGuard`.
  - **Minimum Recommended Telemetry Set (On-device DLP):** `event_id`, `tenant_id`, `pseudonymous_actor_id` (salted hash), `device_id`, `event_type`, `timestamp_bucket`, `destination_domain`, `rule_id`, `action_taken`, `pattern_categories[]`, `match_count`, `confidence_band`, `policy_version`, `content_fingerprint_sha256` (zero raw snippet, zero unfiltered metadata strings by default).

---

## 4. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-007` (Critical / P0, `ESC-P0-03`):** Extension-to-server transport, URL, auth (`Bearer` vs `DPoP`), and `server.ts` user-JWT gate collisions prevent all telemetry uploads. -> Gap **`AIG-GAP-004`**.
- **`AIG-FND-016` (High / P1):** No per-device/per-tenant rate limit, no DLQ, synchronous SQLite `SAVEPOINT` coupling, and `sqlite_master` guard breaks on PostgreSQL. -> Gap **`AIG-GAP-005`**.
- **`AIG-FND-022` (Medium / P2):** Schema naming and shape incompatibility (`ClassBDecisionPayload` vs `TelemetryEvent`) + unscanned `metadata` string values (`<=256` chars). -> Gap **`AIG-GAP-004`**.

---

## 5. Target Design (`RECOMMENDATION`), Tests & Domain Maturity
- **Target Design:** Expose telemetry endpoint on a segregated `/api/v1/ai-guardian/device/*` & `/telemetry/*` router bypassing user `authenticateTenant` cleanly (`deviceAuthMiddleware` fail-closed + raw-body digest check if HMAC required); enforce schema v2 JSON Schema + zero freeform metadata strings; ingest asynchronously into PostgreSQL partitioned `aig_telemetry_events` via `OutboxBrokerService` + DLQ + token-bucket rate limits.
- **Required Tests:** Live Express HTTP Supertest end-to-end batch ingestion test (extension mapper -> DPoP + body digest -> PostgreSQL PG RLS), concurrency idempotency race test (`INSERT ... ON CONFLICT DO NOTHING`), rate-limit flood test, and fuzzed `metadata` value privacy leak tests.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (`TelemetryPrivacyGuard` & dedup unit-tested in-process, but transport broken, PostgreSQL absent, no E2E HTTP ingestion). P0 override (`AIG-FND-007`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-03` (mandatory metadata-only telemetry vs opt-in encrypted forensic snippet capture).
