# SKANDA INTELLIGENCE — STAGE SI-3B-2: SECRET MANAGEMENT & GOVERNANCE DIRECTIVE
**Document Reference:** SKD-INTEL-SI-3B-2-SECRETS  
**Classification:** RESTRICTED — SECURITY & SECRET GOVERNANCE  
**Version:** 1.0.0  
**Effective Date:** 2026-11-18  
**Author:** Cloud Security Architect, Chief AI Architect, Senior Backend Engineer  

---

## 1. Executive Summary

In compliance with Section 4 (Step 2) of the SI-3B-2 specification, this document details the implementation of Skanda's centralized secret management architecture, zero-leak auto-redaction primitives, and the mandatory rotation runbook for provider API keys.

---

## 2. The Auto-Redacting `SecretValue` Wrapper

The `SecretValue` class (`server/services/ai/secrets/SecretValue.ts`) wraps all cryptographic tokens, bearer keys, and provider secrets:
- **Default Redaction:** Implements `.toString()`, `.toJSON()`, `.valueOf()`, and `[util.inspect.custom]()`, all returning `"[REDACTED_SECRET]"`.
- **Accidental Leakage Protection:** Printing, string concatenating, serializing, or logging a `SecretValue` instance anywhere in application code emits `"[REDACTED_SECRET]"`.
- **Authorized Exposure:** The raw key string is accessible **strictly** via `.exposeSecret()`, authorized solely inside `DefaultGeminiTransport` for HTTP header injection.

---

## 3. Secret Providers

### 3.1 `EnvSecretProvider` (Local & Development Environments)
- Implements `ISecretProvider`.
- Reads keys from environment variables (`process.env.GEMINI_API_KEY`).
- **Missing Secret Safety:** Missing or empty variables return `null` and mark provider status as `UNAVAILABLE` without crashing the application.
- **Hot Reload & Rotation Overlap:** Supports `reload()`, retaining a secondary cache of previous secret versions during rotation to prevent in-flight request drops.
- **Audit Logging:** Logs all access events (`timestamp`, `secretName`, `version`, `requesterComponent`, `outcome`) without ever storing or printing the secret string.

### 3.2 Azure Key Vault with Managed Identity (Production Specification)
- Defined in `server/services/ai/secrets/AzureKeyVaultProviderContract.ts`.
- Designed for zero-credential Azure production deployments utilizing `DefaultAzureCredential` and Azure Key Vault REST API (`https://<vault-name>.vault.azure.net`).
- Verified via contract test suite against `FakeAzureKeyVaultProvider`.

---

## 4. Log & Error Redaction Scrubber (`RedactionScrubber`)

The `RedactionScrubber` provides programmatic defense-in-depth:
- **Dynamic Secret Registration:** Registers known secrets to be scrubbed (`[REDACTED_API_KEY]`).
- **Pattern-Based Scrubbing:** Automatically scrubs provider key patterns (`/AIza[0-9A-Za-z-_]{35}/g`, `/sk_live_[0-9a-zA-Z]{24,}/g`, etc.) from all string outputs (`[REDACTED_KEY_PATTERN]`).
- **Header & Body Cleansing:** Recursively scrubs nested error objects, replacing `authorization`, `x-goog-api-key`, and raw request payloads with redaction tokens.

---

## 5. Secret Exposure Audit & Rotation Runbook

### 5.1 Exposure Classification Summary
- **Frontend Assets (`dist/`):** **CLEAN.** Zero keys bundled.
- **Git Commit History:** **CLEAN.** Zero live keys committed.
- **Local Disk (`.env`):** **EXPOSURE RISK.** Uncommitted `.env` file contains plaintext key.

### 5.2 Mandatory Key Rotation Runbook
Because historical provenance across developer environments cannot be mathematically guaranteed, the following runbook must be executed by the authorized administrator prior to Mode A activation:

1. **Log in to Google AI Studio:**
   - Navigate to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) using authorized corporate credentials.
2. **Provision New API Key:**
   - Create a new project-scoped API key with restrictive IP and API usage quotas.
3. **Stage Key in Secret Manager:**
   - In production: update Azure Key Vault secret `GEMINI-API-KEY`.
   - In local synthetic test: update local `.env` with the newly generated key.
4. **Trigger Hot Reload:**
   - Invoke `secretProvider.reload()` to cycle the active version.
5. **Revoke Compromised Key:**
   - Return to Google AI Studio and delete/revoke the original key.
6. **Verify Audit Event:**
   - Verify that `cm_audit_log` records a `RELOADED` outcome for `GEMINI_API_KEY`.
