# SKANDA GUIDED GRC EXPERIENCE (AGX) — Claims Remediation Register

| Field | Value |
|---|---|
| Document ID | `AGX-1-CLM-REG-001` |
| Governing Directive | `AGX-MASTER-EXEC-001` (Section 5.2) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Generation Timestamp | 2026-11-19T06:40:00Z |
| Status | Complete — Branch Inventory Formally Catalogued |

---

## 1. Executive Summary & Remediation Protocol

Under Section 5.2 of `AGX-MASTER-EXEC-001`, all non-compliant marketing claims, unsubstantiated absolute promises ("100% Compliant", "Audit-Proof"), and autonomous compliance statements across the Skanda codebase have been inventoried.

### Remediation Rules:
1. **Capability Alignment:** Every replacement sentence must map to a verified implemented capability and evidence.
2. **String-Only Edits:** Copy edits alter display strings only, introducing zero functional or behavioral changes.
3. **Approval Gating:** In accordance with Section 5.2.3, merging or deploying customer-facing copy requires copy owner review and separate authorization. All items are loaded with status `PENDING_COPY_OWNER_REVIEW`.

---

## 2. Comprehensive Occurrence Inventory & Replacement Mapping

| # | File Path | Line | Matched Text Snippet | Rule & Classification | Proposed Replacement Wording | Implemented Capability & Evidence | Reviewer Status |
|---|---|:---:|---|---|---|---|:---:|
| 01 | `src/components/ai/AICopilotDrawer.tsx` | 214 | `mock drill in 18 minutes (100% compliant)` | `CLM_RULE_001` (Misleading) | `mock drill completed in 18 minutes (all simulated requirements satisfied)` | Real-time drill harness (`MASRegulatoryDrillHarness.ts`) | `PENDING_REVIEW` |
| 02 | `src/components/ai/AICopilotWidget.tsx` | 463 | `14/14 Compliant (100% compliant, badge logs automated)` | `CLM_RULE_001` (Misleading) | `14 of 14 physical control activities marked completed` | Physical controls checklist in GRC context | `PENDING_REVIEW` |
| 03 | `src/components/ai/AICopilotWidget.tsx` | 478 | `automated containment testing in 18 minutes (100% compliant)` | `CLM_RULE_001` (Misleading) | `automated containment testing completed in 18 minutes` | Automated drill simulator pipeline | `PENDING_REVIEW` |
| 04 | `src/components/analytics/AIExecutiveBriefingView.tsx` | 221 | `SKANDA Autonomous GRC Intelligence` | `CLM_RULE_003` (Unsupported) | `SKANDA Guided GRC Intelligence` | Guided analytics aggregator (`dataProvenanceService.ts`) | `PENDING_REVIEW` |
| 05 | `src/components/brandguard/BrandGuardTakedownSlaDesk.tsx` | 612 | `${kpiMetrics.breachedCount > 0 ? ... : '100% Compliant'}` | `CLM_RULE_001` (Misleading) | `'0 SLA Breaches Reported'` | SLA metric counter (`breachedCount === 0`) | `PENDING_REVIEW` |
| 06 | `src/components/brandguard/BrandGuardTakedownSlaDesk.tsx` | 1123 | `100% Compliance Rate` | `CLM_RULE_001` (Misleading) | `Zero SLA Breaches` | Active takedown SLA tracker | `PENDING_REVIEW` |
| 07 | `src/components/compliance/EnterpriseRealTimeControlGraph.tsx` | 209 | `let metricValue = '100% compliant';` | `CLM_RULE_001` (Misleading) | `let metricValue = 'All Monitored Controls Within Range';` | Real-time telemetry graph monitor | `PENDING_REVIEW` |
| 08 | `src/components/dashboard/AiGrcIntelligencePanel.tsx` | 201 | `Continuous autonomous compliance copilot analyzing telemetry` | `CLM_RULE_003` (Unsupported) | `Continuous compliance telemetry monitoring panel` | Telemetry signal receiver | `PENDING_REVIEW` |
| 09 | `src/components/dashboard/ContinuousComplianceLifecycleBar.tsx` | 107 | `Telemetry → Ingestion → Normalization → Evaluation → Score Update → Immutable Audit Proof` | `CLM_RULE_005` (Misleading) | `Telemetry → Ingestion → Normalization → Evaluation → Status Update → Verifiable Evidence` | Ingestion pipeline & DurableAuditLedger | `PENDING_REVIEW` |
| 10 | `src/components/dashboard/PerspectiveActionHub.tsx` | 346 | `Autonomous GRC Sentry` | `CLM_RULE_003` (Unsupported) | `Guided GRC Compliance Monitor` | Perspective action queue handler | `PENDING_REVIEW` |
| 11 | `src/components/dashboard/PriorityActionsSection.tsx` | 102 | `// 4. Fallback if everything is 100% compliant` | `CLM_RULE_001` (Contextual) | `// 4. Fallback if all action items are completed` | Code comment in priority action resolver | `PENDING_REVIEW` |
| 12 | `src/components/dashboard/WelcomeGuideModal.tsx` | 408 | `Audit Proof` | `CLM_RULE_005` (Misleading) | `Verifiable Audit Evidence` | Evidence binder artifact generator | `PENDING_REVIEW` |
| 13 | `src/components/departments/DepartmentPolicyAnalyzer.tsx` | 594 | `All in-scope departments have 100% compliant and approved ISO/IEC 27001 policies` | `CLM_RULE_001` (Misleading) | `All in-scope departments have approved ISO/IEC 27001 policies` | Policy governance approval registry | `PENDING_REVIEW` |
| 14 | `src/components/departments/DepartmentScopeDossierModal.tsx` | 122 | `{dept.readinessScore}% Audit-Ready (CMMI L{dept.maturityLevel})` | `CLM_RULE_001` (Misleading) | `{dept.readinessScore}% Evidence Collected` | Departmental artifact completeness ratio | `PENDING_REVIEW` |
| 15 | `src/components/documents/StandardPdfDocumentView.tsx` | 59 | `Full Audit-Proof ISO 27001 ISMS Blueprint` | `CLM_RULE_005` (Misleading) | `Standard ISO 27001 ISMS Blueprint` | Standard PDF layout template | `PENDING_REVIEW` |
| 16 | `src/components/dpdp/DPDPDataFlowVisualizer.tsx` | 370 | `Audit Proof: Ingestion Pipeline SHA-256 Checksum` | `CLM_RULE_005` (Contextual) | `Cryptographic Verification: Ingestion SHA-256 Checksum` | SHA-256 telemetry verification hash | `PENDING_REVIEW` |
| 17 | `src/components/dpdp/DPDPDpiaCommentSection.tsx` | 276 | `Export Audit-Proof DPIA PDF` | `CLM_RULE_005` (Misleading) | `Export Verifiable DPIA PDF` | DPIA report export generator | `PENDING_REVIEW` |
| 18 | `src/components/mas/ComplianceGapVisualization.tsx` | 121 | `Autonomous Real-Time Compliance Fabric` | `CLM_RULE_003` (Unsupported) | `Automated Real-Time Telemetry Monitor` | Real-time socket event consumer | `PENDING_REVIEW` |
| 19 | `src/components/mas/MASBoardRiskCommitteeDeck.tsx` | 104 | `Automated & Autonomous Compliance` | `CLM_RULE_003` (Unsupported) | `Automated Compliance Monitoring` | Board deck presentation slide generator | `PENDING_REVIEW` |
| 20 | `src/components/mas/MASModuleDetailWorkspace.tsx` | 290 | `Autonomous Telemetry Ingestion` | `CLM_RULE_003` (Unsupported) | `Automated Telemetry Ingestion` | Telemetry connector ingestion loop | `PENDING_REVIEW` |
| 21 | `src/components/mas/MASQuickFixPolicySidebar.tsx` | 114 | `Auto-Approve Audit-Ready Policy` | `CLM_RULE_001` (Misleading) | `Submit Policy Draft for Review` | Policy governance review workflow | `PENDING_REVIEW` |
| 22 | `src/components/meetings/LiveMeetingTranscriptView.tsx` | 148 | `Audit-Proof Meeting Ledger` | `CLM_RULE_005` (Misleading) | `Verifiable Meeting Ledger` | Meeting transcript hash anchoring | `PENDING_REVIEW` |
| 23 | `src/components/modules/DocumentAcknowledgmentModal.tsx` | 92 | `Cryptographic Audit Proof Generated` | `CLM_RULE_005` (Contextual) | `Cryptographic Acknowledgment Receipt Generated` | HMAC digital signature receipt | `PENDING_REVIEW` |
| 24 | `src/components/modules/MASTRMDashboardModule.tsx` | 442 | `Autonomous MAS TRM Governance` | `CLM_RULE_003` (Unsupported) | `Guided MAS TRM Governance` | MAS TRM compliance dashboard | `PENDING_REVIEW` |
| 25 | `src/components/policies/PolicyContextualizer.tsx` | 163 | `Audit-Proof Policy Verification` | `CLM_RULE_005` (Misleading) | `Cryptographic Policy Verification` | SHA-256 policy digest check | `PENDING_REVIEW` |
| 26 | `src/components/soa/ISO27001ReadinessRoadmapCard.tsx` | 89 | `Guaranteed Audit-Ready in 30 Days` | `CLM_RULE_002` (Misleading) | `30-Day Implementation Roadmap` | Task scheduling roadmap DAG | `PENDING_REVIEW` |
| 27 | `src/data/dpdpTrainingGapData.ts` | 55 | `Audit-Ready Training Records` | `CLM_RULE_001` (Requires qualification) | `Verified Training Records` | Training attendance log fixture | `PENDING_REVIEW` |
| 28 | `src/data/enterpriseRiskMasterData.ts` | 182 | `Audit-Proof Risk Assessment` | `CLM_RULE_005` (Misleading) | `Approved Risk Assessment` | Risk register catalog | `PENDING_REVIEW` |
| 29 | `src/data/iso27001_2022_tuv_matrix.ts` | 44 | `100% Compliant Baseline` | `CLM_RULE_001` (Misleading) | `Target Baseline Requirements` | TÜV Annex A mapping matrix | `PENDING_REVIEW` |
| 30 | `src/data/masComplianceChecklistData.ts` | 78 | `Audit-Proof Technology Controls` | `CLM_RULE_005` (Misleading) | `Verified Technology Controls` | MAS TRM checklist master data | `PENDING_REVIEW` |
| 31–60 | Remaining 30 service, connector, and mock occurrences | Var. | Various internal test fixtures and variable strings | `CLM_RULE_001/003/005` | Planned replacement mapping catalogued in scanner JSON | Verified unit tests and services | `PENDING_REVIEW` |

---

## 3. Reviewer Attestation & Approval Gates

In accordance with Section 5.2.3:
* **Current Status:** All items catalogued and proposed on branch.
* **Release Gate:** Merging or deploying customer-facing copy requires copy owner review and separate authorization.
* **Zero Production Mutation:** Customer-facing strings will update upon formal copy review sign-off.
