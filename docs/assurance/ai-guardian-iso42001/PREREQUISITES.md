# SKANDA ENTERPRISE PRODUCT ASSURANCE — Prerequisites Register

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-PRQ` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:40:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Status** | `OPEN — 0/10 HUMAN PREREQUISITES SUPPLIED` |
| **Evidence References** | `EVD-001` (`envInfo`), `docs/ai-guardian/remediation/exec-002/AIG_PREREQUISITES.md` |

> **Label Legend:** **`[FACT]`** Verified environmental absence or dependency | **`[ASSUMPTION]`** Impact premise | **`[RECOMMENDATION]`** Owner remediation action.

---

## Prerequisites Register (`PRQ-01` – `PRQ-10`) (`[FACT]`)

| ID | Prerequisite | Suggested Owner | Current Status | Tests / Decisions Blocked or Limited Without It |
|---|---|---|---|---|
| **`PRQ-01`** | **Ephemeral PostgreSQL 15+ instance** with production-equivalent **non-superuser, non-table-owner `skanda_app` role (`NOBYPASSRLS`)** and clean migration database | Database Architect / DevOps | **`MISSING`** (`psql` / `docker` absent on PATH) | Live PostgreSQL `FORCE ROW LEVEL SECURITY` verification (`Phase 2 §7.3`, `Phase 5 §10`) cannot run against real PostgreSQL; AI Guardian & ISO 42001 tenant isolation cannot exceed `NOT_READY`. |
| **`PRQ-02`** | **Clean isolated Test Tenants A & B + canonical credential fixtures** provisioned cleanly without touching repo `data/*.json` | Platform / QA Lead | **`PARTIAL (In-Process Only)`** | Live DB multi-tenant API end-to-end runs across worker processes blocked where HTTP loopback or PG pool is required. |
| **`PRQ-03`** | **Unrestricted loopback / CI test runner environment** (no Windows sandbox `EACCES 127.0.0.1` socket block) | DevSecOps / QA Lead | **`MISSING`** (`connect EACCES 127.0.0.1` observed in `EVD-003`) | Existing 7 un-mocked HTTP `http.createServer` + `fetch` suites (`iso42001-compliance-revalidation.test.ts` Suite 10, `ws2-tenant-isolation`, etc.) fail TCP loopback; agent supplements via in-process Express dispatch for API matrix testing. |
| **`PRQ-04`** | **Licensed ISO/IEC 42001:2023 & ISO/IEC 42005:2025 standard text or authorised clause index** | GRC / Standards Governance | **`MISSING`** (`Provisional Mode` active per §8.1) | ISO/IEC 42001 RTM & functional audit run in **Provisional Mode** (clause/control numbers & titles with `[ISO42001-CONFIRM]` summaries; never reproduces licensed standard text). |
| **`PRQ-05`** | **Non-production Azure Key Vault / Cloud KMS & SDK approval** (`@azure/keyvault-keys`, `@azure/identity`) | CISO / Cloud Infra | **`MISSING`** (EXEC-002 `PRQ-02`/`PRQ-03`) | KMS envelope wrapping (`AIG-FND-003`) and distributed ES256 device signing (`AIG-FND-004`) remain blocked/unimplemented. |
| **`PRQ-06`** | **Approved per-class DLP precision/recall/FPR/FNR thresholds** | CISO & Product Owner | **`MISSING`** (EXEC-002 `PRQ-07`) | Phase 1 measures raw DLP metrics on synthetic corpus; pass/fail threshold comparison stays `PENDING`. |
| **`PRQ-07`** | **Approved Chrome/Edge Enterprise browser test harness (Playwright) & MDM policy profile** | Endpoint Eng / QA Lead | **`MISSING`** (`playwright` not installed) | Live Chrome MV3 extension UI/service-worker E2E and DOM enforcement against real AI web apps stay `NOT_TESTED` (UI screens rendered against Skanda app only where available). |
| **`PRQ-08`** | **Approved low-volume AI provider test accounts** (ChatGPT / Claude / Gemini web & Gemini API test key) | AI Security Lead | **`NOT_SUPPLIED`** | Live third-party AI web checks skipped per §6.1; local static page fixture harness used instead. |
| **`PRQ-09`** | **Named human UX / GRC usability tester** | Product Management | **`NOT_SUPPLIED`** | All subjective UI/UX usability judgements marked `REQUIRES_HUMAN_CONFIRMATION` (§12). |
| **`PRQ-10`** | **CI/CD pipeline logs, SAST/DAST/SCA/SBOM artefacts** | DevSecOps Lead | **`MISSING`** (`.github/` absent in workspace) | CI/CD gate operational status (§15) recorded as **`NOT_VERIFIABLE`**. |
