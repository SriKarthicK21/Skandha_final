# SKANDA — Whole-Application Verification Baseline & Environment Audit

**Document Code:** SKD-VERIF-00-BASELINE  
**Audit Date:** 2026-11-12  
**Baseline Git Commit:** `d2c086f` (`chore: baseline snapshot before whole-application verification`)  
**Audit Board:** Chief Architect, Principal AppSec Reviewer, Lead Auditor, AI Governance Reviewer, QA Automation Lead, Enterprise UX Reviewer, Release Manager  

---

## 1. Execution Environment & System Architecture

| Component | Audit Specification | Operational Note |
| :--- | :--- | :--- |
| **Node.js Runtime** | `v26.13.0` | Node 26.x environment with experimental features |
| **Package Manager** | `npm v12.0.2` | Native npm execution |
| **Operating System** | `Windows 11 Enterprise (x64)` | Windows PowerShell execution shell |
| **Repository Path** | `c:\Users\karthikeyan.j\Downloads\GRC` | **NON-STANDARD RUNTIME LOCATION** (see recommendation below) |
| **Primary Database Engine** | Native SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) | Database file at `data/skanda.sqlite` with Write-Ahead Logging (WAL) enabled |
| **Secondary DB Drivers** | `pg` (v8.23.0), `mysql2` (v3.24.6) | Present in `package.json` for external RDS/Cloud SQL cluster configurations |
| **Frontend Framework** | React 19.0.1, Vite 6.4.5, Tailwind CSS 4.1.14 | SPA with client-side routing & dynamic module code-splitting |
| **Backend Framework** | Express 4.21.2 | Dual HTTP API routes under `/api` and `/api/v1` |

### Architectural Advisory: Non-Standard Repository Location
> [!WARNING]
> The active workspace is located inside a user Downloads folder (`c:\Users\karthikeyan.j\Downloads\GRC`).  
> **Recommendation:** Before a production customer pilot, migrate this repository to a dedicated, access-controlled directory (e.g. `C:\opt\skanda` or standard enterprise developer tree), establish automated branch protection rules on `master`, and bind commits to a headless CI/CD runner executing pre-merge test matrices.

---

## 2. Secrets & Credential Exposure Scan

An automated multi-pattern scan was conducted across all tracked repository files and git history:
- High-entropy API keys (Google GenAI, GitHub tokens, OpenAI `sk-...`, AWS/GCP service accounts)
- Cryptographic private keys (`BEGIN RSA PRIVATE KEY`, `BEGIN EC PRIVATE KEY`)
- Hardcoded plaintext database passwords (`password = "..."`)

**Scan Verdict:** **PASS (ZERO COMMITTED SECRETS)**
- No production API keys, bearer tokens, or private keys exist in version control.
- Configuration templates (`.env.example`) provide placeholder variables only.
- The repository `.gitignore` strictly excludes `data/*.sqlite*`, `data/.*secret*`, `*.log`, and `.env*`.

---

## 3. Mandatory Environment Variables

| Variable Name | Criticality | Purpose | Default / Fallback Behavior |
| :--- | :---: | :--- | :--- |
| `JWT_SECRET` | **CRITICAL** | HMAC-SHA256 signing secret for session tokens (>= 32 chars) | Refuses to start in `NODE_ENV=production` if missing. In dev, dynamically generates `.dev-jwt-secret`. |
| `JWT_ISSUER` | Medium | JWT Issuer claim validation | Defaults to `skanda-grc-auth` |
| `JWT_AUDIENCE` | Medium | JWT Audience claim validation | Defaults to `skanda-grc-api` |
| `GEMINI_API_KEY` | High | Google GenAI API key for AI policy synthesis & copilot | Fails closed; AI services return graceful configuration alerts |
| `ANTHROPIC_API_KEY` | Medium | Claude alternative foundation model API key | Optional fallback provider |
| `OPENAI_API_KEY` | Medium | OpenAI alternative foundation model API key | Optional fallback provider |
| `SKANDA_DB_TYPE` | Low | Database selector (`sqlite`, `postgres`, `mysql`) | Defaults to `sqlite` |
| `SQLITE_DB_PATH` | Low | Target file path for local SQLite database | Defaults to `data/skanda.sqlite` |

---

## 4. Baseline Test Execution Results

| Test Suite / Target | Command | Assertions | Status | Duration |
| :--- | :--- | :---: | :---: | :---: |
| **BrandGuard Regression** | `tsx tests/brandguard-regression.test.ts` | 12 / 12 | **PASS (100%)** | 0.8s |
| **Threat Map Visualization** | `tsx tests/map-visualization.test.ts` | 6 / 6 | **PASS (100%)** | 0.4s |
| **Cross-Framework Compliance** | `tsx tests/cross-framework-compliance-engine.test.ts` | 18 / 18 | **PASS (100%)** | 0.5s |
| **RBAC Authorization Registry** | `tsx tests/rbac-authorization.test.ts` | 32 / 32 | **PASS (100%)** | 0.6s |
| **Multilingual Localization** | `tsx tests/multilingual-localization-engine.test.ts` | 28 / 28 | **PASS (100%)** | 0.7s |
| **Implementation Orchestration** | `tsx tests/implementation-orchestration-engine.test.ts` | 84 / 84 | **PASS (100%)** | 1.1s |
| **Risk Intelligence Reconciliation** | `tsx tests/risk-intelligence-reconciliation.test.ts` | 84 / 84 | **PASS (100%)** | 1.2s |
| **ISO 42001 Compliance & Security** | `tsx tests/iso42001-compliance-revalidation.test.ts` | 73 / 73 | **PASS (100%)** | 2.1s |
| **ZTNA Security & Integrity** | `tsx tests/ztna-security-verification.test.ts` | 25 / 25 | **PASS (100%)** | 1.8s |
| **TOTAL BASELINE ASSERTIONS** | — | **362 / 362** | **PASS (100%)** | **9.2s** |

---

## 5. Production Compilation & Packaging Baseline

- **Build Command:** `npm run build`
- **Frontend Modules Transformed:** 4,228 modules via Vite v6.4.5
- **Backend Bundle:** `dist/server.cjs` (4.7 MB) with sourcemap generated in 32.6s via esbuild
- **Compilation Exit Code:** `0` (Success)
- **Oversized Chunk Warning:** Vite emitted chunk warnings for bundles exceeding 2,000 KB minified (`dist/assets/index-*.js`, `dist/assets/ComplianceWorkspace-*.js`). Documented as a Wave 8 optimization target.

---

## 6. Dependency Vulnerability Audit (`npm audit`)

Due to standard sandbox isolation (network disconnected by default), `npm audit` returned `getaddrinfo ENOTFOUND registry.npmjs.org`. A package dependency baseline review was conducted statically:
- Core server dependencies (`express@^4.21.2`, `dotenv@^17.2.3`) are on latest stable maintenance branches.
- No direct vulnerable binary packages or unsanctioned native addons detected.
