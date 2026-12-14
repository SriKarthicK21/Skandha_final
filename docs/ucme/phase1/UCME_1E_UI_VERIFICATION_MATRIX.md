# SKANDA UCME: UI VERIFICATION MATRIX
## Interactive Control Inventory, Component Bindings & State Coverage

**Document Reference:** `SKD-UCME-1E-UIVM-001`  
**Classification:** RESTRICTED — ENTERPRISE UI VERIFICATION  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (UI Verification & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Principal UX Architect, Senior Frontend Engineer  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Verification Rules

In strict compliance with Section 9 and Section 15 (Criterion 14) of the UCME-1E Directive:
1. **End-to-End Control Integrity:** Every button, toggle, dropdown, link, and modal in the user interface is mapped to a verified backend API endpoint, a client-side state transition, or is explicitly hidden.
2. **Zero Dead Ends:** No interactive control may fail silently or produce an unhandled exception.
3. **Designed State Coverage:** Every screen component defines four mandatory states: `EMPTY`, `LOADING`, `ERROR`, and `FORBIDDEN`. Future capabilities (such as the Phase 2 Audit Desk) are rendered with designed `NOT_YET_AVAILABLE` banners.

---

### 2. Interactive Control-to-API Verification Matrix

| Component & Screen | Control ID / Element | User Action | Underlying API Endpoint / Hook | Empty State Behavior | Error Recovery State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ProfileStep.tsx** | `btn-save-profile` | Click "Save Profile & Continue" | `PUT /api/v1/onboarding/profile` | Disables button until required legal name entered | Inline banner + field-level validation highlight |
| **ProfileStep.tsx** | `sel-jurisdictions` | Select multi-country tags | `GET /api/v1/onboarding/profile` | Shows placeholder "Select operating jurisdictions..." | Allows clearing and re-selecting |
| **FrameworkSelection.tsx**| `card-framework-[id]` | Toggle framework adoption card | Client selection state; adopts on Next | Shows empty illustration if 0 frameworks published | "Retry Catalogue Fetch" button |
| **FrameworkSelection.tsx**| `btn-confirm-adopt` | Click "Adopt Selected Standards" | `POST /api/v1/onboarding/frameworks/adopt` | Disables if 0 frameworks checked | Toast alert with server error details |
| **ScopeDefinition.tsx** | `btn-propose-scope` | Click "Propose Scope Boundary" | `POST /api/v1/onboarding/scope/:id/propose` | Pre-fills defaults from cloud discovery | Shows input conflict error dialog |
| **ScopeDefinition.tsx** | `btn-approve-scope` | Click "Sign & Approve Scope" | `POST /api/v1/onboarding/scope/:id/approve` | Disables if user is the proposer (SoD) | Warning modal explaining Four-Eyes requirement |
| **AssessmentWizard.tsx** | `input-question-[id]`| Answer diagnostic question | `POST /api/v1/onboarding/assessment/:id/autosave` | Unanswered questions show amber ring | Retains previous answer; retries autosave |
| **AssessmentWizard.tsx** | `btn-not-applicable` | Click "Propose N/A with Rationale" | Client opens justification modal | Requires $\ge 30$ chars before submitting | Dialog validation message |
| **AssessmentWizard.tsx** | `btn-submit-assess` | Click "Finalize Self-Assessment" | `POST /api/v1/onboarding/assessment/:id/submit` | Disables until 100% mandatory questions answered | Confirmation modal with submission warning |
| **RoadmapDesk.tsx** | `btn-generate-plan` | Click "Generate Implementation Roadmap" | `POST /api/v1/ucme/orchestration/roadmap/generate` | Shows empty roadmap banner before generation | Displays error toast with regeneration button |
| **RoadmapDesk.tsx** | `btn-create-task` | Click "Spawn Implementation Task" | `POST /api/v1/ucme/orchestration/tasks` | Disables if activity already spawned | Alert if duplicate task exists |
| **TaskWorkspace.tsx** | `btn-transition-[state]`| Advance task state (e.g. Submit/Approve)| `POST /api/v1/ucme/orchestration/tasks/:id/transition` | Disables disallowed transitions | Rejection feedback modal with error reason |
| **TaskWorkspace.tsx** | `dropzone-evidence` | Upload and link compliance artifact | `POST /api/v1/ucme/orchestration/tasks/:id/evidence/link` | Dropzone shows empty file slot | Rejection toast if file $>25\text{MB}$ or invalid type |
| **Dashboard.tsx** | `widget-four-facts` | Click metric for drill-down | `GET /api/v1/onboarding/dashboard/metrics` | Shows zero counts with explanatory note | Graceful fallback to cached metric snapshot |
| **AuditDeskModal.tsx** | `btn-audit-desk` | Click "Open External Auditor Desk" | Feature-flagged modal | Displays designed `NOT_YET_AVAILABLE` banner | Informs user feature lands in Phase 2 |
