# SKANDA 2.0 – Screen-by-Screen UX & Interaction Specification
**Document Reference:** `docs/skanda-2.0/08-ux-specification.md`  
**Execution Gate:** Gate 2 – Deliverable 08  
**Timestamp:** 2026-11-13T10:35:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Provide an exhaustive, screen-by-screen UX specification for all core interfaces across the 10 canonical destinations of SKANDA 2.0. Define layout structures, design language (drawing inspiration from Vanta, Linear, Datadog, ServiceNow, and Snowflake), component hierarchies, micro-interactions, empty/loading/error states, WCAG 2.1 AA accessibility, multi-device responsive adaptations (desktop, tablet, mobile), backend API dependencies, and RBAC permissions.
- **Sources Inspected:**
  - `src/App.tsx:630-1230` (38 workspace switch blocks)
  - `src/components/Header.tsx`, `src/components/Sidebar.tsx`
  - `src/components/dashboard/ExecutiveCommandCentre.tsx:1-450`
  - `src/components/grc/SmartEvidenceHub.tsx:1-480`
  - `src/components/risk/EnterpriseRiskCommandCenter.tsx:1-510`
  - `src/components/iso42001/ISO42001EnterpriseHub.tsx:1-680`
  - `docs/skanda-2.0/01-architecture-assessment.md` through `07-journey-certified.md`
- **Key Findings:**
  1. The legacy UI suffered from extreme visual clutter, inconsistent card paddings, differing button styles, and nested modals with no escape hatch.
  2. Responsive behavior on tablet and mobile viewports was broken, with horizontal scrollbars clipping critical compliance scores and tables.
  3. Contrast ratios in subtle subtext (e.g. gray `#4A5568` on dark navy `#080E1B`) failed WCAG 2.1 AA accessibility standards (contrast ratio < 3.2:1).
- **Open Questions:**
  1. *Global Command Palette:* Should Cmd+K support both navigation jumps and inline action executions (e.g. "Draft Policy", "Run CCM Poll Now")? (*Decision: Yes. Implement a Linear-inspired unified Command Palette supporting both navigation and role-authorized executive actions*).

---

## 1. Global Visual Design Language & System Tokens

The SKANDA 2.0 design language fuses the clarity and guidance of **Vanta**, the speed and keyboard fluidity of **Linear**, the operational telemetry rigor of **Datadog**, the enterprise governance depth of **ServiceNow**, and the clean data segregation of **Snowflake**.

```
+--------------------------------------------------------------------------------------------------------+
|                                    SKANDA 2.0 DESIGN SYSTEM TOKENS                                     |
+--------------------+----------------------------+------------------------------------------------------+
| TOKEN ROLE         | VALUE / HEX CODE           | USAGE / SEMANTIC PURPOSE                             |
+--------------------+----------------------------+------------------------------------------------------+
| Background Deep    | #080E1B                    | Master root viewport background                      |
| Background Navy    | #0B1220                    | Secondary shell & header background                  |
| Surface Card       | #101827                    | Standard card, panel, and modal containers           |
| Surface Hover      | #1A2436                    | Hover states on table rows, list cards               |
| Border Subtle      | #1E2B40                    | Card outlines, table borders, dividers               |
| Border Focus       | #873BFF                    | Keyboard focus ring (2px solid, 2px offset)          |
| Primary Accent     | #873BFF (Electric Violet)  | Primary CTA buttons, active state indicators         |
| Primary Hover      | #9E5BFF                    | Primary button hover state                           |
| Success Status     | #10D6A0 (Emerald Teal)     | Verified controls, valid hashes, 100% SLA            |
| Warning Status     | #F5B942 (Amber Gold)       | Stale evidence, expiring items, minor gap            |
| Critical / Danger  | #FF4D4D (Crimson Red)      | Major non-conformity, critical risk, drift event    |
| Text High-Contrast | #FFFFFF (Pure White)       | Primary headers, key metric figures (Ratio 18.5:1)   |
| Text Medium-High   | #E2E8F0 (Slate 200)        | Body copy, table values, input text (Ratio 13.8:1)   |
| Text Muted         | #94A3B8 (Slate 400)        | Secondary labels, timestamps, tooltips (Ratio 7.2:1) |
+--------------------+----------------------------+------------------------------------------------------+
```

---

## 2. Screen Specifications across the 10 Canonical Destinations

---

### Screen 1: Home – Executive Cockpit & Personal Action Queue (`/home`)
1. **Screen Name:** Executive Cockpit & Action Queue
2. **Business Objective:** Give users an immediate, actionable orientation on organizational compliance posture, pending tasks, upcoming audit milestones, and single next best action.
3. **User Persona:** All Personas (adapts to Mode A Founder, Mode B CISO, Mode C Certified Lead, and Employee).
4. **Layout Structure:**
   - **Header:** Global tenant switcher, global search (Cmd+K), Mode badge ("Mode A: Guided"), notification bell, user profile avatar.
   - **Row 1 (Hero):** Compliance Health Hero banner with "Overall Posture Grade", "Stage 2 Readiness %", and prominent **Next Best Action Card** with 1-click execution CTA.
   - **Row 2 (Telemetry Cards):** 4 metric cards: *Active Controls (% Operating Effectively)*, *Open Critical Risks*, *Evidence Freshness (% Valid)*, *Days Until Next Audit*.
   - **Row 3 (Split View):** Left (60% width): Priority Action Queue (tabs for *My Tasks*, *Pending Approvals*, *Evidence Due*). Right (40% width): Upcoming Milestones timeline & Live CCM Telemetry stream.
5. **Components:**
   - `GlobalHeader`, `ComplianceHealthHero`, `NextBestActionCard`, `MetricCardGrid`, `ActionQueueTable`, `MilestoneTimeline`, `LiveTelemetryTicker`.
6. **User Interactions:**
   - Clicking "Next Best Action" launches the relevant workflow drawer directly.
   - Clicking any metric card opens an inline slide-out drawer with filtered records.
   - Tabs in Action Queue switch without full page re-render.
   - Row-level actions in Action Queue (e.g. "Approve", "Upload Proof", "Snooze").
7. **Primary Actions:** *"Execute Next Action"* (Primary Violet button), *"Upload Evidence"* (Secondary button).
8. **Secondary Actions:** *"Export Executive One-Pager"*, *"Invite Teammate"*, *"Refresh Telemetry"*.
9. **Empty States:**
   - *Fresh Tenant (Mode A):* Displays an encouraging welcome card: "Welcome to SKANDA! Your compliance journey begins here. Click below to start your 15-minute guided setup." with an illustrated rocket graphic.
   - *Zero Pending Tasks:* Displays a green checkmark: "All caught up! Zero pending compliance actions required for your role."
10. **Loading States:** Skeleton pulsing boxes matching the exact card dimensions; no shifting layout upon data arrival.
11. **Error States:** Red warning banner at the top of the card grid: "Failed to refresh real-time telemetry. Showing cached posture from 10 minutes ago. [Retry Now]".
12. **Accessibility:** All metric cards carry `role="region"` and `aria-label`; keyboard navigation (`Tab` through queue items; `Enter` to open action drawer); color contrast exceeds WCAG AA (minimum 7.2:1).
13. **Responsive Behaviour:**
    - *Desktop (1440px+):* 4-column metric grid; 60/40 split view.
    - *Tablet (768px–1024px):* 2-column metric grid; Action Queue stacks above Timeline.
    - *Mobile (375px–767px):* 1-column cards; Action Queue simplifies to swipeable cards with quick-action icons.
14. **Backend API Dependencies:**
    - `GET /api/v1/dashboard/executive-metrics`
    - `GET /api/v1/canonical/my-work`
    - `GET /api/v1/canonical/workflows/tasks`
15. **Permission Requirements:** `dashboard:read`, `tasks:read`.

---

### Screen 2: My Compliance – Guided Implementation Roadmap (`/compliance/roadmap`)
1. **Screen Name:** Guided Implementation Roadmap & Milestone Tracker
2. **Business Objective:** Guide the organization through the sequential phases of compliance implementation with strict milestone verification and stage-gate locking.
3. **User Persona:** Mode A Founder, Mode B GRC Manager, Project Lead.
4. **Layout Structure:**
   - **Header:** Framework breadcrumb ("ISO/IEC 27001:2022 Implementation"), milestone phase selector (Phase 1 Scoping $\rightarrow$ Phase 2 Policies $\rightarrow$ Phase 3 Controls $\rightarrow$ Phase 4 Audit).
   - **Main Body:** Visual Directed Acyclic Graph (DAG) stage progress bar showing completion percentages, active stage, and locked future stages.
   - **Stage Detail Drawer:** Clickable task cards within active stage: *What is this?*, *Expected Deliverables*, *Assigned Teammate*, *Status Badge*, *Action Button*.
5. **Components:**
   - `FrameworkSelectorHeader`, `RoadmapPhaseProgressBar`, `MilestoneDAGGraph`, `StageTaskCardList`, `PrerequisiteLockBanner`, `StageCompletionCelebrationModal`.
6. **User Interactions:**
   - Clicking a task card opens the canonical **Guided Implementation Workspace** drawer.
   - Hovering over a locked stage displays an explicit tooltip: "Complete 'Clause 4.3 Scope Definition' and 'Initial Risk Assessment' to unlock this phase."
7. **Primary Actions:** *"Start Task"*, *"Mark Stage for Review"*.
8. **Secondary Actions:** *"Re-estimate Deadlines"*, *"Assign to Teammate"*.
9. **Empty States:** When no frameworks are active, displays a clean selection prompt: "No active compliance frameworks. Choose ISO 27001, SOC 2, or ISO 42001 to generate your personalized roadmap."
10. **Loading States:** Linear shimmering roadmap line with placeholder task cards.
11. **Error States:** Inline alert: "Could not load roadmap milestones. Check network connection. [Retry]".
12. **Accessibility:** `aria-disabled="true"` on locked stages; keyboard focus skips inaccessible future milestones; screen reader announces "Stage 2 of 4: In Progress, 65% complete".
13. **Responsive Behaviour:**
    - *Desktop:* Horizontal interactive node graph.
    - *Tablet / Mobile:* Vertical accordion step list with collapse/expand toggles.
14. **Backend API Dependencies:**
    - `GET /api/v1/canonical/programs`
    - `GET /api/v1/canonical/programs/:id/roadmap`
15. **Permission Requirements:** `compliance:read`, `compliance:write`.

---

### Screen 3: Organisation – Context & Scope Studio (`/organisation/scope`)
1. **Screen Name:** Context & Scope Definition Studio
2. **Business Objective:** Define and lock the formal boundary statements for ISMS (ISO 27001) and AIMS (ISO 42001), including legal entities, operational sites, and exclusions.
3. **User Persona:** CISO, GRC Manager, Founder.
4. **Layout Structure:**
   - **Top Bar:** Scope status badge (`DRAFT`, `IN_REVIEW`, `APPROVED_LOCKED`), Scope Version ("v1.2"), Last Modified date.
   - **Left Column (65%):** Scope Statement text editor with rich markdown formatting, clause requirement guidance, and Copilot drafting assistant.
   - **Right Column (35%):** Scope Boundary Checklist (Included Cloud Environments, Physical Locations, In-Scope Applications, Out-of-Scope Exclusions with justifications).
5. **Components:**
   - `ScopeHeader`, `MarkdownEditorPane`, `AIGeneratorTrigger`, `BoundaryChecklistCard`, `ExclusionJustificationModal`, `ScopeApprovalSignOffBox`.
6. **User Interactions:**
   - Typing in editor auto-saves draft every 30 seconds.
   - Clicking "Draft Scope with Copilot" prompts the AI to synthesize business discovery inputs into an auditor-standard ISO Clause 4.3 statement.
   - Clicking "Lock & Approve Scope" triggers a formal confirmation modal requiring executive electronic signature.
7. **Primary Actions:** *"Approve & Lock Scope"* (Primary Violet button), *"Draft with Copilot"* (Secondary button with AI sparkle icon).
8. **Secondary Actions:** *"Export Scope PDF"*, *"View Revision History"*.
9. **Empty States:** Displays template starter text with guided bracketed placeholders: "[Company Name] operates a cloud-hosted Software-as-a-Service platform providing [core service]...".
10. **Loading States:** Document editor displays skeleton line loaders.
11. **Error States:** Modal alert if user attempts to approve without required statutory elements: "Scope statement must explicitly specify in-scope applications and cloud environments before approval."
12. **Accessibility:** WAI-ARIA `role="textbox"` with `aria-multiline="true"`; high contrast text; keyboard shortcut `Ctrl+S` to save.
13. **Responsive Behaviour:**
    - *Desktop:* Side-by-side editor and boundary checklist.
    - *Tablet / Mobile:* Stacked tabs: "Scope Document" tab and "Boundaries & Exclusions" tab.
14. **Backend API Dependencies:**
    - `GET /api/v1/organizations`
    - `POST /api/v1/onboarding/scope`
    - `GET /api/v1/governance-foundation/stakeholders`
15. **Permission Requirements:** `org:read`, `org:manage`.

---

### Screen 4: Risks & Controls – Unified Risk Register & 5x5 Matrix (`/risks-controls/risks`)
1. **Screen Name:** Unified Risk Register & Matrix
2. **Business Objective:** Centralize all enterprise threat scenarios, calculate inherent vs residual risk, simulate FAIR financial loss distribution, and track risk treatments.
3. **User Persona:** CISO, Risk Officer, Compliance Manager.
4. **Layout Structure:**
   - **Top Metrics Bar:** Total Risks, Critical/High count, Risks Above Appetite Limit, Average Treatment Velocity.
   - **View Toggle:** `5x5 Matrix & Heatmap` | `Detailed Register Table` | `FAIR Quantitative Simulator`.
   - **Main Area:**
     - *Matrix View:* Interactive 5x5 grid (Likelihood 1–5 vs Impact 1–5) with colored risk cells (Green, Yellow, Amber, Red). Clicking any cell filters the table below to risks in that cell.
     - *Table View:* Dense table with columns: ID, Threat Scenario, Asset, Inherent Score, Controls, Residual Score, Appetite Status, Owner, Actions.
5. **Components:**
   - `RiskSummaryBar`, `ViewSwitcher`, `Interactive5x5Matrix`, `RiskRegisterTable`, `RiskDetailDrawer`, `NewRiskModal`, `FAIRSimulationChart`.
6. **User Interactions:**
   - Clicking any cell in the 5x5 matrix highlights risks in that cell and updates the table below instantly.
   - Clicking a table row slides out the **Risk 360 Drawer** displaying linked assets, mapped controls, treatment plans, and AI explainability notes.
   - Clicking "New Risk" opens a structured modal with guided threat scenario templates.
7. **Primary Actions:** *"Add Risk Scenario"* (Primary button), *"Run FAIR Simulation"*.
8. **Secondary Actions:** *"Export Risk Register (Excel/CSV)"*, *"Adjust Risk Appetite Thresholds"*.
9. **Empty States:** "Zero risks registered. Click 'Add Risk' or use our 'Industry Threat Templates' to populate standard SaaS risks (e.g. Ransomware, Cloud Misconfiguration, Insider Threat)."
10. **Loading States:** 5x5 matrix cells shimmer with light gray skeleton blocks; table shows skeleton rows.
11. **Error States:** Toast notification: "Failed to recalculate residual risk scores. Server returned HTTP 500. [Report Issue]".
12. **Accessibility:** Matrix cells accessible via arrow keys (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`); `aria-label="Cell Likelihood 4, Impact 5: 3 High Risks"`; color blind friendly patterns (stripes on critical red cells).
13. **Responsive Behaviour:**
    - *Desktop:* Side-by-side or stacked Matrix and Table.
    - *Tablet:* Matrix scales with horizontal scroll indicator; table enables horizontal swipe.
    - *Mobile:* Defaults to prioritized Risk Card list sorted by highest residual score; matrix accessible via pinch-to-zoom modal.
14. **Backend API Dependencies:**
    - `GET /api/v1/risk/register`, `POST /api/v1/risk/create`
    - `GET /api/v1/risk/summary`
    - `POST /api/v1/risk/sensitivity/:id`
15. **Permission Requirements:** `risks:read`, `risks:write`.

---

### Screen 5: Risks & Controls – Statement of Applicability (SoA) Management (`/risks-controls/soa`)
1. **Screen Name:** Statement of Applicability (SoA) Management Desk
2. **Business Objective:** Maintain the formal ISO/IEC Statement of Applicability, documenting applicability decisions, statutory justifications for exclusions, and implementation evidence links.
3. **User Persona:** Lead Auditor, GRC Manager, CISO.
4. **Layout Structure:**
   - **Header:** Framework Selector (ISO 27001 / ISO 42001), SoA Version, Filter Bar (`All 93 Controls`, `Applicable (87)`, `Excluded (6)`, `Needs Review`).
   - **Main Table:** Full-width high-density table:
     - Control Code (e.g. `A.5.15`)
     - Control Title & Standard Text
     - Applicability Toggle (`Yes` / `No`)
     - Justification for Decision (Auditor-compliant rationale)
     - Implementation Status (`Implemented`, `In Progress`, `Planned`)
     - Linked Evidence Count & Freshness Indicator
     - Action Menu (Edit, History, Link Controls).
5. **Components:**
   - `SoAFilterBar`, `SoADataTable`, `ExclusionModalDialog`, `ControlLineageDrawer`, `SoAVersionHistoryModal`, `ExportSoAPackButton`.
6. **User Interactions:**
   - Toggling Applicability to `No` immediately opens the mandatory **Exclusion Justification Modal**: the toggle cannot save without a valid justification text entered.
   - Clicking "Linked Evidence" opens the Evidence 360 drawer showing attached files and SHA-256 hashes.
   - Clicking "Version History" shows a side-by-side diff comparing the current SoA with previous audit baselines.
7. **Primary Actions:** *"Lock SoA Version"* (Primary button), *"Export SoA Document (PDF/Excel)"*.
8. **Secondary Actions:** *"Import Justifications from Template"*, *"Compare with Previous Version"*.
9. **Empty States:** When first opened, controls are displayed with default starter recommendations based on business discovery (e.g. physical data center controls pre-marked for exclusion if 100% cloud-hosted).
10. **Loading States:** Table displays skeleton rows with animated gradient pulses.
11. **Error States:** Banner alert: "6 excluded controls lack required justification statements. Complete justifications to enable SoA version locking."
12. **Accessibility:** Toggles implement `role="switch"` with `aria-checked`; keyboard focus moves predictably down table cells; high contrast text.
13. **Responsive Behaviour:**
    - *Desktop:* High-density table with full justification previews.
    - *Tablet / Mobile:* Controls render as expandable cards showing control code, title, and applicability badge; clicking card expands justification and evidence links.
14. **Backend API Dependencies:**
    - `GET /api/v1/canonical/controls/definitions`
    - `PUT /api/v1/canonical/controls/implementations/:code`
    - `POST /api/v1/canonical/audit/binder`
15. **Permission Requirements:** `soa:manage`, `controls:write`.

---

### Screen 6: Evidence – Ingestion & Cryptographic Vault (`/evidence/repository`)
1. **Screen Name:** Evidence Ingestion & Cryptographic Vault
2. **Business Objective:** Centralize all compliance proof, calculate and verify client-side SHA-256 hashes, track artifact freshness, and provide an auditor-verifiable chain of custody.
3. **User Persona:** All Personas (Employees uploading, GRC Managers verifying, External Auditors inspecting).
4. **Layout Structure:**
   - **Top Row:** Drag-and-drop Smart Dropzone with file type badges (PDF, PNG, JPG, CSV, JSON) and 50MB limit indicator.
   - **Filter Bar:** Search by file name, control code tag (e.g. `A.5.15`), upload date range, freshness status (`Fresh`, `Expiring Soon`, `Expired`), and verification status (`Verified`, `Pending`).
   - **Main Area:** Grid or Table view of all evidence artifacts showing Thumbnail, Title, SHA-256 Fingerprint, Linked Controls, Uploader, Date, and Validity Expiration Badge.
5. **Components:**
   - `SmartDropzone`, `EvidenceFilterBar`, `EvidenceCardGrid`, `EvidenceDetailModal`, `HashVerificationBadge`, `EvidenceReviewWorkflowModal`.
6. **User Interactions:**
   - Dragging a file over the dropzone illuminates a dashed violet border with an immediate "Drop to upload" pulse.
   - Drop triggers immediate client-side Web Crypto API execution: displays instant green badge *"SHA-256: 8f4a2b..."* before the upload request begins.
   - Clicking an evidence card opens full-screen interactive preview (PDF viewer / Image pan-zoom) with side panel showing linked controls and reviewer signatures.
7. **Primary Actions:** *"Upload Evidence"* (Primary button), *"Verify Vault Integrity"*.
8. **Secondary Actions:** *"Download Selected Files (ZIP)"*, *"Bulk Re-tag Controls"*, *"Request Evidence from Teammate"*.
9. **Empty States:** "No evidence uploaded yet. Drag and drop policy documents, configuration exports, or test screenshots here to start building your audit vault."
10. **Loading States:** Uploading files display real-time circular progress rings with percentage and upload speed.
11. **Error States:** Red file card alert: "File exceeds 50MB limit" or "Unsupported file format. Please upload PDF, PNG, JPG, CSV, or JSON."
12. **Accessibility:** Dropzone has fallback native `<input type="file">` accessible via keyboard `Enter`; full screen preview trap-focuses keyboard navigation; `Esc` closes modal.
13. **Responsive Behaviour:**
    - *Desktop:* 4-column card grid or full table.
    - *Tablet:* 2-column card grid.
    - *Mobile:* 1-column list with tap-to-preview; dropzone replaced with "Take Photo / Choose File" button.
14. **Backend API Dependencies:**
    - `GET /api/v1/api/v1/evidence`, `POST /api/v1/canonical/evidence/upload-secure`
    - `PUT /api/v1/api/v1/evidence/:id/verify`
15. **Permission Requirements:** `evidence:read`, `evidence:upload`.

---

### Screen 7: Audits – Auditor Clean Room & Inspection Pack (`/audits/clean-room`)
1. **Screen Name:** Auditor Clean Room & Inspection Pack
2. **Business Objective:** Provide a restricted, read-only inspection portal for external certification auditors (BSI, DNV, TÜV) containing all verified evidence, signed policies, and audit manifests.
3. **User Persona:** External Auditor, Lead Implementer, CISO.
4. **Layout Structure:**
   - **Auditor Header:** Clean Room Mode Indicator ("Auditor Clean Room – Read-Only Inspection"), Audit Scope ("ISO/IEC 27001:2022 Stage 2 Audit"), Session Expiration Timer.
   - **Left Navigation:** Standard Clauses Index (Clause 4 through Clause 10, Annex A Domains 5 to 8).
   - **Main Panel:** Clause Inspection View displaying standard requirement text, organization's conformity statement, linked approved policies, and verified evidence files with SHA-256 download links.
   - **Right Panel:** Auditor Notes & Observations Drawer (allows external auditor to log notes and preliminary findings directly).
5. **Components:**
   - `CleanRoomBanner`, `ClauseHierarchyTree`, `ConformityInspectionCard`, `EvidenceArtifactViewer`, `AuditorNotesPane`, `DigitalManifestVerifier`.
6. **User Interactions:**
   - Clicking any clause in the tree instantly scrolls and displays the relevant evidence dossier.
   - Clicking an evidence link displays the file in an immutable preview pane alongside its cryptographic verification certificate.
   - Auditor can click "Verify Manifest Signature" to mathematically validate the entire ZIP package against the platform's WORM ledger.
7. **Primary Actions:** *"Export Complete Audit Package (ZIP)"*, *"Submit Audit Notes"*.
8. **Secondary Actions:** *"Request Additional Sampling"*, *"Filter Non-Conforming Items"*.
9. **Empty States:** "Audit dossier not yet compiled. GRC Manager must lock Stage 2 readiness to generate the Auditor Clean Room package."
10. **Loading States:** Fast cached document loading (< 300ms) with clean skeleton panes.
11. **Error States:** Access denied page if session token is expired or unauthorized: "Clean Room session has expired. Contact your audit sponsor for a new invitation."
12. **Accessibility:** High contrast document view optimized for long reading sessions; fully keyboard navigable; ARIA tree view semantics (`role="tree"`, `role="treeitem"`).
13. **Responsive Behaviour:**
    - *Desktop (Optimized):* Split 3-pane layout (Tree | Document | Notes).
    - *Tablet:* 2-pane layout (Tree collapsible into drawer).
    - *Mobile:* Not recommended for audit inspection; displays an advisory note with simplified read-only list.
14. **Backend API Dependencies:**
    - `GET /api/v1/canonical/audit/integrity`
    - `POST /api/v1/canonical/audit/binder`
15. **Permission Requirements:** `audits:read`, `auditor:clean_room_read`.

---

### Screen 8: Audits – Closed-Loop CAPA & Root Cause Analysis (`/audits/capa`)
1. **Screen Name:** Closed-Loop CAPA & Root Cause Analysis Desk
2. **Business Objective:** Log audit findings, conduct 5-Whys and Fishbone root cause analyses, assign corrective actions, and track independent re-test verification to prevent recurrence.
3. **User Persona:** GRC Manager, Internal Auditor, Action Owner.
4. **Layout Structure:**
   - **Top Metrics:** Total Findings, Open Major NCs, Open Minor NCs, Overdue CAPAs, Mean Time to Remediation (MTTR).
   - **Finding List & Kanban:** Toggle between Table View and Kanban Board grouped by lifecycle state: `IDENTIFIED` $\rightarrow$ `ROOT_CAUSE_ANALYSIS` $\rightarrow$ `ACTION_PLAN_APPROVED` $\rightarrow$ `REMEDIATION_IN_PROGRESS` $\rightarrow$ `INDEPENDENT_VERIFICATION` $\rightarrow$ `CLOSED`.
   - **CAPA Detail Modal / Drawer:** Finding description, ISO clause violation, 5-Whys interactive tree, action item assignment, and re-test evidence attachment.
5. **Components:**
   - `CAPAMetricsSummary`, `FindingKanbanBoard`, `FindingTable`, `RCA5WhysTreeComponent`, `CAPAWorkflowTimeline`, `IndependentReTestVerificationCard`.
6. **User Interactions:**
   - Dragging a card between Kanban columns prompts for the required state transition artifact (e.g. moving from `IDENTIFIED` to `ACTION_PLAN` requires entering root cause analysis).
   - In 5-Whys view, user types subsequent "Why?" answers with automated logic branching.
   - Closing a finding requires an independent reviewer (`audits:lead_auditor` role) to sign off on the re-test evidence.
7. **Primary Actions:** *"Log New Finding"* (Primary button), *"Submit for Verification"*.
8. **Secondary Actions:** *"Export CAPA Log (Excel)"*, *"Link to GitHub Issue / Jira Ticket"*.
9. **Empty States:** Green shield: "Zero open non-conformities. All previous corrective actions have been verified and closed."
10. **Loading States:** Kanban board shows pulsing card skeletons in each column.
11. **Error States:** Toast: "Segregation of Duties Violation: The owner of this corrective action cannot perform the independent closure re-test."
12. **Accessibility:** Kanban accessible via keyboard (`Ctrl+ArrowRight` to move card between columns); screen reader announces column moves and state updates.
13. **Responsive Behaviour:**
    - *Desktop:* Full 6-column Kanban board.
    - *Tablet / Mobile:* Horizontal swipeable columns or automatic fallback to filterable Table list.
14. **Backend API Dependencies:**
    - `GET /api/v1/api/v1/findings`, `POST /api/v1/api/v1/findings`
    - `POST /api/v1/canonical/dr/simulate`
15. **Permission Requirements:** `audits:read`, `audits:write`, `capa:manage`.

---

### Screen 9: AI Governance – AI Systems Inventory & Impact Assessment (`/ai-governance/systems`)
1. **Screen Name:** AI Systems Inventory & Algorithmic Impact Assessment (AIA)
2. **Business Objective:** Govern internal and third-party AI systems in accordance with ISO/IEC 42001:2023, tracking model provenance, training datasets, EU AI Act risk tiers, and fairness assessments.
3. **User Persona:** Chief AI Ethics Officer, AI Engineer, CISO, DPO.
4. **Layout Structure:**
   - **Top Metrics:** Registered AI Systems, High-Risk Systems, Unacceptable Risk (Prohibited), Completed Impact Assessments (AIA), Pending Supplier Diligences.
   - **Systems Table:** List of AI applications showing System Name, Primary Use Case, Foundation Model (e.g. GPT-4o, Claude 3.5, Gemini 1.5 Pro, Llama 3), Deployment (Internal / Customer Facing), EU AI Act Risk Tier Badge, ISO 42001 Status, Actions.
   - **Impact Assessment Wizard (Slide-Out):** Structured questionnaire covering transparency, bias mitigation, human-in-the-loop oversight, cybersecurity, and societal risk.
5. **Components:**
   - `AISystemsSummaryBar`, `AISystemDataTable`, `EUAIActRiskTierBadge`, `AIAWizardDrawer`, `ModelLineageCard`, `ThirdPartyAISupplierCard`.
6. **User Interactions:**
   - Clicking "Register AI System" opens a guided modal capturing model parameters, data flows, and hosting location.
   - Clicking "Start Impact Assessment" launches the multi-step AIA wizard with automated risk tier calculation.
   - Hovering over an EU AI Act badge displays the regulatory legal basis (e.g. "Annex III High-Risk: Employment & HR Candidate Screening").
7. **Primary Actions:** *"Register AI System"* (Primary button), *"Start Algorithmic Impact Assessment"*.
8. **Secondary Actions:** *"Export AI Systems Dossier"*, *"Conduct AI Supplier Diligence"*.
9. **Empty States:** "No AI systems registered yet. Click 'Register AI System' to catalog proprietary LLMs, fine-tuned models, or third-party AI integrations used across your company."
10. **Loading States:** System cards display skeleton placeholders with shimmering risk badges.
11. **Error States:** Inline warning: "High-Risk AI System detected without a completed Algorithmic Impact Assessment (AIA). ISO 42001 conformity non-compliant."
12. **Accessibility:** Risk badges use both distinct colors and explicit text labels (`[High Risk]`, `[Minimal Risk]`); full keyboard navigation throughout the AIA wizard.
13. **Responsive Behaviour:**
    - *Desktop:* High-density table with slide-out AIA drawer.
    - *Tablet / Mobile:* Stacked system cards with expand/collapse details.
14. **Backend API Dependencies:**
    - `GET /api/v1/iso42001/systems`, `POST /api/v1/iso42001/systems`
    - `POST /api/v1/iso42001/impact-assessment`
    - `GET /api/v1/iso42001/suppliers`
15. **Permission Requirements:** `ai_governance:read`, `ai_governance:write`.

---

### Screen 10: Monitoring – Continuous Control Monitoring (CCM) & Drift Desk (`/monitoring/ccm`)
1. **Screen Name:** Continuous Control Monitoring (CCM) & Drift Desk
2. **Business Objective:** Display 24/7 automated sensor telemetry, monitor live configuration drift across connected cloud and identity environments, and execute 1-click remediation.
3. **User Persona:** SecOps, IT Administrator, CISO.
4. **Layout Structure:**
   - **Header:** Live Telemetry Status ("Sensors Online: 14/14"), Last Cycle Timestamp, Manual Poll Trigger ("Poll Now"), Adaptive Polling Toggle.
   - **Top Row (Gauges):** Posture Gauge (% Controls Passing), Active Drift Alerts, Unremediated Violations, Telemetry Sensor Throughput (events/sec).
   - **Main Area:** Split View:
     - Left (65%): Active Automated Controls List with real-time pass/fail status, test frequency, and last observation payload.
     - Right (35%): Live Configuration Drift Stream showing time-stamped drift events, affected cloud resource, exact parameter diff, and **"Authorize Remediation"** button.
5. **Components:**
   - `CCMStatusHeader`, `LiveSensorGaugeGrid`, `AutomatedControlTestList`, `DriftEventStream`, `RemediationConfirmationModal`, `LiveLogTailComponent`.
6. **User Interactions:**
   - Clicking "Poll Now" dispatches an immediate test cycle across all connected APIs with animated spinner.
   - Clicking a drift event highlights the resource and opens the exact JSON before/after configuration diff.
   - Clicking "Authorize Remediation" opens a confirmation modal displaying the exact remediation command and requiring security admin credentials before executing.
7. **Primary Actions:** *"Poll Now"* (Primary button), *"Authorize Remediation"* (Critical button on drift rows).
8. **Secondary Actions:** *"Mute Alert (Temporary Waiver)"*, *"Configure Polling Interval"*, *"View Sensor Raw Telemetry"*.
9. **Empty States:** When no drift is detected, displays an animated green radar pulse: "All systems nominal. 100% of automated tests conforming to baseline. Zero active configuration drifts."
10. **Loading States:** Live telemetry charts display continuous pulsing gradient canvas lines.
11. **Error States:** Amber banner if an integration token expires: "AWS Sensor disconnected: Authentication token expired. Re-authenticate in Administration to restore automated polling."
12. **Accessibility:** Audio notifications disabled by default; visual alerts accompanied by clear text; ARIA live region (`aria-live="polite"`) announces new drift events.
13. **Responsive Behaviour:**
    - *Desktop:* Side-by-side Test List and Drift Stream.
    - *Tablet / Mobile:* Tabbed interface: "Automated Tests" tab and "Drift Alerts" tab; critical drift alerts display as persistent sticky banners.
14. **Backend API Dependencies:**
    - `GET /api/v1/compliance/continuous/engine/status`, `POST /api/v1/compliance/continuous/engine/poll-now`
    - `GET /api/v1/compliance/monitoring/drift`, `POST /api/v1/compliance/monitoring/drift/:driftId/remediate`
15. **Permission Requirements:** `monitoring:read`, `monitoring:remediate`.

---

### Screen 11: Reports – CISO Executive Summary & Board Deck (`/reports/executive`)
1. **Screen Name:** CISO Executive Summary & Board Deck Generator
2. **Business Objective:** Generate executive-ready, high-density compliance summaries and board presentations in seconds, suitable for C-suite and Board Risk Committee reviews.
3. **User Persona:** CISO, Executive Sponsor, Board Member.
4. **Layout Structure:**
   - **Header:** Reporting Period Selector (Quarterly Q3, Year-to-Date, Custom Range), Report Template Selector (CISO 1-Pager, Board Risk Committee Deck, Compliance Maturity Scorecard).
   - **Main Panel:** Pixel-perfect live preview of the generated document formatted exactly as it will render in PDF export.
   - **Side Control Dock:** Presentation configuration switches (Include Threat Intelligence, Include FAIR Monte Carlo, Show Budget ROI, Hide Granular Technical Findings).
5. **Components:**
   - `ReportPeriodSelector`, `LiveDocumentPreviewPane`, `ReportCustomizationDock`, `PDFExportTrigger`, `SlideThumbnailStrip`.
6. **User Interactions:**
   - Toggling options in the side dock updates the live preview document in real time (< 100ms).
   - Clicking "Download PDF" invokes the server-side PDF generator, delivering a publication-quality corporate report with headers, footers, and page numbers.
   - Clicking "Present Mode" enters full-screen slide deck view with keyboard arrow navigation.
7. **Primary Actions:** *"Download Publication PDF"* (Primary button), *"Start Full-Screen Presentation"*.
8. **Secondary Actions:** *"Share Secure Link"*, *"Schedule Recurring Monthly Dispatch"*.
9. **Empty States:** "Insufficient data to compile executive report. Connect cloud integrations or complete initial risk assessment to populate executive metrics."
10. **Loading States:** Shimmering document preview pane displaying "Compiling executive metrics...".
11. **Error States:** Toast alert: "PDF generation failed. Document size exceeds memory budget. Try generating without raw appendix logs."
12. **Accessibility:** Generated HTML preview adheres strictly to semantic heading structures (`h1`, `h2`, `h3`); downloadable PDF is tagged for screen reader accessibility (PDF/UA standard).
13. **Responsive Behaviour:**
    - *Desktop:* Full side-by-side preview and dock.
    - *Tablet / Mobile:* Preview scales down to fit viewport width with pinch-to-zoom; side dock accessible via bottom sheet drawer.
14. **Backend API Dependencies:**
    - `GET /api/v1/dashboard/executive-metrics`
    - `GET /api/v1/dashboard/summary`
15. **Permission Requirements:** `reports:read`, `reports:export`.

---

### Screen 12: Administration – Users, RBAC & WORM Audit Trail (`/admin/users`)
1. **Screen Name:** Enterprise Users, RBAC & Immutable WORM Audit Trail
2. **Business Objective:** Manage enterprise identity, configure role-based access control across 11 system roles, monitor SCIM provisioning, and inspect the tamper-evident cryptographic WORM audit ledger.
3. **User Persona:** Organization Administrator, IT Security Admin, External Auditor.
4. **Layout Structure:**
   - **Tabs:** `Users & Teams` | `Roles & Permissions (RBAC)` | `SSO & SCIM Provisioning` | `WORM Audit Ledger`.
   - **Main Area (Users View):**
     - User Table: Name, Email, Department, System Role, MFA Status, Last Active, Session Status, Actions (Edit Role, Suspend, Terminate Sessions).
     - Action Bar: "Invite User", "Sync via SCIM", "Export User Access Review".
   - **Main Area (WORM Audit Trail View):**
     - Cryptographic Ledger Table: Timestamp (UTC), Actor, Event Type, Entity Affected, Action, IP Address, SHA-256 HMAC Hash Chain Status (`VALID`).
5. **Components:**
   - `AdminTabNavigation`, `UserManagementTable`, `InviteUserModal`, `RoleEditorDrawer`, `SCIMStatusCard`, `WORMAuditLedgerTable`, `CryptographicChainVerifier`.
6. **User Interactions:**
   - Clicking "Invite User" opens modal with auto-suggested roles based on organizational title.
   - Changing a user's role prompts a confirmation modal highlighting newly granted/revoked permissions.
   - In WORM Audit Trail, clicking "Verify Chain" triggers the cryptographic verification algorithm: walks all stored hash blocks and displays green confirmation: *"12,482 blocks verified. Zero tampering detected."*
7. **Primary Actions:** *"Invite Teammate"* (Primary button), *"Verify Audit Chain Integrity"*.
8. **Secondary Actions:** *"Export User Access Review (CSV)"*, *"Rotate SCIM Secret Token"*, *"Terminate All Active Sessions"*.
9. **Empty States:** User table always shows at least the currently logged-in administrator. WORM ledger always shows initial bootstrap genesis block.
10. **Loading States:** Virtualized list skeleton showing gray placeholder rows.
11. **Error States:** Critical modal alert if user attempts to remove their own administrator role: "Self-Demotion Blocked: An administrator cannot remove their own admin privileges to prevent tenant lockout."
12. **Accessibility:** WORM ledger uses virtualized scrolling supporting keyboard navigation (`PageUp`, `PageDown`); high contrast monospace font for hashes.
13. **Responsive Behaviour:**
    - *Desktop:* Full multi-column user table with hover action bar.
    - *Tablet / Mobile:* User list with tap-to-edit drawer; WORM ledger displays simplified event summary with tap to expand raw JSON payload.
14. **Backend API Dependencies:**
    - `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/role`
    - `GET /api/v1/api/v1/audit-trail`, `GET /api/v1/canonical/audit/integrity`
    - `POST /scim/v2/Users`
15. **Permission Requirements:** `admin:users`, `admin:security`, `admin:audit`.
