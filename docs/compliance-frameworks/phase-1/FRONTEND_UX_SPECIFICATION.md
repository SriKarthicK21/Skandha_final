# SKANDA ENTERPRISE GRC — FRONTEND UX SPECIFICATION (SPRINT 7 GATED)

**Document ID:** `SKD-CF-P1-009`  
**Execution Status:** **SPECIFICATION COMPLETE (`MODE D`); Sprint 7 UI Expansion `BLOCKED_ON_HUMAN_DECISION` (`§3.1` Invocation: Sprint 1 only; Phase 0.4 Workspace/Marketplace honesty & WCAG ARIA checks integrated in worktree)**  
**Design Tokens Source:** [`src/index.css`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/src/index.css) (`--skanda-brand-primary: #0F2747`, `--skanda-brand-accent: #2563EB`, `@fontsource/inter`, `@fontsource/josefin-sans`, `@fontsource/ibm-plex-mono`, `@custom-variant dark`).

---

## 1. Twelve Target Enterprise Screens Mapped to Existing & Proposed Views

| # | Target Screen | Existing / Extended Component | Backend Data Source | Mandatory UX / Truthfulness Controls |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Command Center Dashboard | `FrameworkCommandCenterView.tsx` | `/v2/catalog` + CQRS read API (S7) | Server-calculated KPIs only; test fails on hardcoded metrics |
| 2 | Authoritative Framework Marketplace | `FrameworkMarketplaceView.tsx` | `/api/v1/frameworks/capabilities` | `BLOCKED — LICENCE REQUIRED` (`rose`), `IN DEVELOPMENT` (`amber`), `PRODUCTION AVAILABLE` (`emerald`), `AVAILABLE_FOR_PREVIEW` suppressed until `CF-DEC-03` |
| 3 | Framework 360° Detail & Version Picker | `FrameworkDetailView.tsx` | `/v2/catalog`, `/v2/:id/requirements/tree` | Disabled actions for blocked standards; zero unverified coverage badges |
| 4 | Generic N-Level Requirement Explorer | New Sprint 7 view / Detail tab | `GET /v2/:id/requirements/tree` | Server-side keyset pagination (`limit`/`cursor`), never loads full multi-framework dump into browser |
| 5 | Governed Source & Ingestion Workbench | `FrameworkIngestionView.tsx` | `POST /v2/:id/requirements/import` | Pre-checks licence authorization; displays SHA-256 provenance & `SIMULATED` banner |
| 6 | Cross-Framework Walk & UCF Graph | `CrossFrameworkGraphView.tsx` | UCME / S3 Mapping APIs | Shows two-field relationship + review state (`AI_RECOMMENDED` vs `APPROVED`), reviewer estimate label |
| 7 | Tenant Applicability Scoping Center | `ApplicabilityCenterView.tsx` | S4 Applicability APIs | Displays recommendation label; enforces approver != requester modal |
| 8 | Organizational Control Library & Effectiveness | New Sprint 7 view | S2 Control APIs | Displays Lifecycle separate from Operating Effectiveness & Remediation |
| 9 | Compliance Assessment & Self-Assessment Sign-Off | New Sprint 7 workspace | S5 Assessment APIs | Explicit banner: *"Organization Self-Assessed Conclusion — Not Skanda Certification or Regulatory Determination"* |
| 10 | Evidence Vault Association & Screening Status | Linked Vault drawer | `SecureEvidencePipelineService` | Shows `APPROVED`/`EXPIRED`/`REJECTED`/`QUARANTINED` badge; never permits PHI/PAN |
| 11 | Version Diff & Regulatory Impact Comparison | `FrameworkCompareView.tsx` & `FrameworkMigrationView.tsx` | S6 Version Compare APIs | Highlights added/modified/removed/superseded items & stale mappings |
| 12 | AI Copilot & Citation Verifier | `AIFrameworkCopilotView.tsx` | `POST /api/v1/frameworks/ai-copilot` | Client-side + backend licence pre-guard; fake/placeholder warning when `NOT_CONFIGURED` |

---

## 2. Accessibility (`WCAG 2.2 AA`), Theme & Real-Browser Gate

- Every view supports loading, empty, error (`retry`), and partial states, consistent dark/light theme via Tailwind `.dark`, keyboard navigation (`focus:outline-none focus:ring-2`), `role="status"` / explicit `aria-label` attributes.
- **Verification Limitation (`Node Sandbox`):** Automated browser `axe-core` scan (`WCAG 2.2 AA` full contrast audit) requires Sprint 7 authorization + `axe-core` dependency approval (`CF-DEC-09`); Phase 0.4/1 verifies SSR markup (`renderToStaticMarkup`) for semantic roles, disabled buttons, and truthful strings cleanly.
