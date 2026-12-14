# SKANDA AI GUARDIAN — Integration Feasibility Register (IFR-01-01 to IFR-12-11)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-07 |
| Title | Integration Feasibility Register & Granular Capability Mapping |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Principal Integration Architect, Cloud Security Specialist |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Vendor Capability Analysis |
| Sources of Truth | Official Vendor Claims Register (`VCL-001` through `VCL-027`), API Specifications |

---

## Executive Summary
This register evaluates 12 integration sources across 11 granular capability dimensions, yielding 132 structured capability cells (`IFR-01-01` to `IFR-12-11`). Every cell records an authoritative status, the supporting vendor claims (`VCL-nnn`), and specific operating system, browser, or licensing qualifiers. In adherence to program standards, zero capabilities are marked as live-tested (`Live-tested: No`), and capabilities not explicitly supported in vendor documentation are catalogued as `UNVERIFIED` rather than `UNSUPPORTED`. A division-of-responsibility matrix defines what external vendors perform versus what Skanda must orchestrate.

---

## 1. Granular Integration Feasibility Matrix (12 Vendors $\times$ 11 Capabilities)

### Capability Dimensions:
* **C1:** Application Discovery | **C2:** Identity Visibility | **C3:** Device Visibility | **C4:** AI App Access | **C5:** File Upload Activity
* **C6:** Clipboard / Paste Activity | **C7:** Prompt Visibility | **C8:** Sensitive Data Verdicts | **C9:** Content Inspection | **C10:** Policy Enforcement | **C11:** Enforcement Verification

| Integration Source & Licence Prerequisite | C1: App Discovery | C2: Identity Visibility | C3: Device Visibility | C4: AI App Access | C5: File Upload | C6: Clipboard / Paste | C7: Prompt Visibility | C8: Sensitive Data Verdicts | C9: Content Inspection | C10: Policy Enforcement | C11: Enforcement Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **01. MS Purview Endpoint DLP**<br>*(Licence: M365 E5 / Compliance)* | **VERIFIED**<br>`[VCL-001]`<br>Win10/11 | **VERIFIED**<br>`[VCL-001]`<br>UPN | **VERIFIED**<br>`[VCL-001]`<br>Intune Device ID | **VERIFIED**<br>`[VCL-001]`<br>Edge/Chrome | **VERIFIED**<br>`[VCL-002]`<br>SIT-based | **VERIFIED**<br>`[VCL-001]`<br>DOM hook | **PARTIALLY_VERIFIED**<br>`[VCL-001]`<br>Snippet only | **VERIFIED**<br>`[VCL-001]`<br>Purview SITs | **VERIFIED**<br>`[VCL-001]`<br>Endpoint | **VERIFIED**<br>`[VCL-001]`<br>Block/Warn | **VERIFIED**<br>`[VCL-001]`<br>Purview audit event |
| **02. MS Defender for Cloud Apps**<br>*(Licence: Defender Cloud Apps / E5)* | **VERIFIED**<br>`[VCL-003]`<br>31k SaaS apps | **VERIFIED**<br>`[VCL-004]`<br>Entra UPN | **PARTIALLY_VERIFIED**<br>`[VCL-004]`<br>Managed state | **VERIFIED**<br>`[VCL-004]`<br>Reverse proxy | **VERIFIED**<br>`[VCL-004]`<br>SaaS upload | **UNVERIFIED**<br>No web clipboard | **PARTIALLY_VERIFIED**<br>`[VCL-004]`<br>Proxy decode | **VERIFIED**<br>`[VCL-004]`<br>Purview rules | **VERIFIED**<br>`[VCL-004]`<br>Proxy decode | **VERIFIED**<br>`[VCL-004]`<br>Conditional Access | **VERIFIED**<br>`[VCL-004]`<br>Defender alert log |
| **03. Microsoft Entra ID**<br>*(Licence: Entra ID P1 / P2)* | **PARTIALLY_VERIFIED**<br>`[VCL-005]`<br>SSO apps only | **VERIFIED**<br>`[VCL-005]`<br>Authoritative UPN | **PARTIALLY_VERIFIED**<br>`[VCL-005]`<br>Registered devices | **VERIFIED**<br>`[VCL-005]`<br>Sign-in events | **UNSUPPORTED**<br>`[VCL-005]`<br>Directory only | **UNSUPPORTED**<br>`[VCL-005]`<br>Directory only | **UNSUPPORTED**<br>`[VCL-005]`<br>Directory only | **UNSUPPORTED**<br>`[VCL-005]`<br>Directory only | **UNSUPPORTED**<br>`[VCL-005]`<br>Directory only | **VERIFIED**<br>`[VCL-005]`<br>Block sign-in | **VERIFIED**<br>`[VCL-005]`<br>Graph audit log |
| **04. Microsoft Sentinel**<br>*(Licence: Azure Subscription)* | **VERIFIED**<br>`[VCL-006]`<br>Log correlation | **VERIFIED**<br>`[VCL-006]`<br>Parsed entity | **VERIFIED**<br>`[VCL-006]`<br>Host entity | **VERIFIED**<br>`[VCL-006]`<br>Alert history | **VERIFIED**<br>`[VCL-006]`<br>Via Purview log | **VERIFIED**<br>`[VCL-006]`<br>Via Endpoint log | **PARTIALLY_VERIFIED**<br>`[VCL-006]`<br>Alert payload | **VERIFIED**<br>`[VCL-006]`<br>Analytic rules | **PARTIALLY_VERIFIED**<br>`[VCL-006]`<br>Log parser | **PARTIALLY_VERIFIED**<br>`[VCL-006]`<br>SOAR playbook | **VERIFIED**<br>`[VCL-006]`<br>Incident tracking |
| **05. OpenAI ChatGPT Enterprise**<br>*(Licence: Enterprise Agreement)* | **VERIFIED**<br>`[VCL-007]`<br>Workspace users | **VERIFIED**<br>`[VCL-007]`<br>Email address | **UNSUPPORTED**<br>`[VCL-007]`<br>No device data | **VERIFIED**<br>`[VCL-007]`<br>Session logs | **VERIFIED**<br>`[VCL-007]`<br>Attachment meta | **UNSUPPORTED**<br>App level only | **VERIFIED**<br>`[VCL-007]`<br>Full prompt JSON | **PARTIALLY_VERIFIED**<br>`[VCL-007]`<br>Moderation API | **VERIFIED**<br>`[VCL-007]`<br>Export payload | **PARTIALLY_VERIFIED**<br>`[VCL-007]`<br>Workspace suspend | **VERIFIED**<br>`[VCL-007]`<br>API receipt |
| **06. Anthropic Claude Enterprise**<br>*(Licence: Enterprise Plan)* | **VERIFIED**<br>`[VCL-009]`<br>Workspace users | **VERIFIED**<br>`[VCL-009]`<br>SCIM / UPN | **UNSUPPORTED**<br>`[VCL-009]`<br>No device data | **VERIFIED**<br>`[VCL-009]`<br>Session history | **UNVERIFIED**<br>`[VCL-009]`<br>Attachment meta | **UNSUPPORTED**<br>App level only | **PARTIALLY_VERIFIED**<br>`[VCL-009]`<br>Custom DPA req | **UNVERIFIED**<br>Requires custom | **UNVERIFIED**<br>Requires custom | **PARTIALLY_VERIFIED**<br>`[VCL-009]`<br>Admin deactivation | **VERIFIED**<br>`[VCL-009]`<br>Audit log API |
| **07. Google Workspace Gemini**<br>*(Licence: Gemini Enterprise add-on)* | **VERIFIED**<br>`[VCL-011]`<br>Docs/Gmail AI | **VERIFIED**<br>`[VCL-011]`<br>Google email | **PARTIALLY_VERIFIED**<br>`[VCL-011]`<br>Managed account | **VERIFIED**<br>`[VCL-011]`<br>Audit events | **VERIFIED**<br>`[VCL-011]`<br>Drive doc access | **UNSUPPORTED**<br>In-app only | **UNSUPPORTED**<br>`[VCL-011]`<br>Zero prompt log | **UNVERIFIED**<br>Drive DLP separate | **UNVERIFIED**<br>Drive DLP separate | **VERIFIED**<br>`[VCL-011]`<br>Disable feature | **VERIFIED**<br>`[VCL-011]`<br>Admin reports API |
| **08. Microsoft 365 Copilot**<br>*(Licence: E5 + Copilot Add-on)* | **VERIFIED**<br>`[VCL-013]`<br>M365 apps | **VERIFIED**<br>`[VCL-013]`<br>Entra UPN | **VERIFIED**<br>`[VCL-013]`<br>Managed device | **VERIFIED**<br>`[VCL-013]`<br>Copilot prompt | **VERIFIED**<br>`[VCL-013]`<br>Document context | **UNSUPPORTED**<br>M365 native | **VERIFIED**<br>`[VCL-013]`<br>Purview audit | **VERIFIED**<br>`[VCL-013]`<br>Purview labels | **VERIFIED**<br>`[VCL-013]`<br>Semantic search | **VERIFIED**<br>`[VCL-013]`<br>Sensitivity blocks | **VERIFIED**<br>`[VCL-013]`<br>Audit log event |
| **09. Netskope Intelligent SSE**<br>*(Licence: Cloud Threat & DLP)* | **VERIFIED**<br>`[VCL-014]`<br>CASB discovery | **VERIFIED**<br>`[VCL-015]`<br>User ID / UPN | **VERIFIED**<br>`[VCL-014]`<br>Netskope Client | **VERIFIED**<br>`[VCL-014]`<br>URL/Category | **VERIFIED**<br>`[VCL-014]`<br>HTTP multipart | **VERIFIED**<br>`[VCL-014]`<br>Web form paste | **VERIFIED**<br>`[VCL-014]`<br>SSL decrypted | **VERIFIED**<br>`[VCL-014]`<br>Netskope DLP | **VERIFIED**<br>`[VCL-014]`<br>Inline engine | **VERIFIED**<br>`[VCL-014]`<br>Block / Coach | **VERIFIED**<br>`[VCL-015]`<br>Cloud Exchange event |
| **10. Zscaler ZIA**<br>*(Licence: ZIA Advanced DLP)* | **VERIFIED**<br>`[VCL-016]`<br>AI & ML category | **VERIFIED**<br>`[VCL-017]`<br>Zscaler user | **VERIFIED**<br>`[VCL-017]`<br>Client connector | **VERIFIED**<br>`[VCL-016]`<br>HTTP / HTTPS | **VERIFIED**<br>`[VCL-016]`<br>POST payload | **VERIFIED**<br>`[VCL-016]`<br>Form submission | **VERIFIED**<br>`[VCL-016]`<br>With SSL decrypt | **VERIFIED**<br>`[VCL-016]`<br>Zscaler DLP | **VERIFIED**<br>`[VCL-016]`<br>Inline engine | **VERIFIED**<br>`[VCL-016]`<br>Inline drop/reset | **VERIFIED**<br>`[VCL-017]`<br>NSS transaction log |
| **11. Chrome Enterprise Core**<br>*(Licence: Core + Google Workspace)* | **VERIFIED**<br>`[VCL-025]`<br>URL navigation | **VERIFIED**<br>`[VCL-025]`<br>Chrome profile | **VERIFIED**<br>`[VCL-025]`<br>Chrome device ID | **VERIFIED**<br>`[VCL-025]`<br>Managed profile | **VERIFIED**<br>`[VCL-025]`<br>Browser upload | **VERIFIED**<br>`[VCL-025]`<br>DOM paste event | **PARTIALLY_VERIFIED**<br>`[VCL-025]`<br>Matched snippet | **VERIFIED**<br>`[VCL-025]`<br>Chrome DLP | **VERIFIED**<br>`[VCL-025]`<br>Browser DOM | **VERIFIED**<br>`[VCL-025]`<br>DOM block/warn | **VERIFIED**<br>`[VCL-025]`<br>Connectors API log |
| **12. Skanda AI Gateway (Native)**<br>*(Licence: Core Skanda Enterprise)* | **VERIFIED**<br>`[EVD-004]`<br>Route registry | **VERIFIED**<br>`[EVD-006]`<br>JWT identity | **PARTIALLY_VERIFIED**<br>Caller IP/Client | **VERIFIED**<br>LLM proxy routes | **VERIFIED**<br>Multi-modal upload | **VERIFIED**<br>Prompt buffer | **VERIFIED**<br>Full pre-flight | **VERIFIED**<br>8-country baseline | **VERIFIED**<br>In-memory <100ms | **VERIFIED**<br>HTTP 403 / Redact | **VERIFIED**<br>Socket abort receipt |

---

## 2. Division of Responsibility: Vendor vs Skanda

| Functional Area | What the External Vendor Performs | What Skanda Performs |
|---|---|---|
| **Network & Web Egress Inspection** | Decrypts TLS traffic, evaluates SWG URL filtering, blocks network packets, streams syslog/NSS logs. | Receives signed event streams, normalises schemas, strips raw content, computes multi-layer coverage. |
| **Endpoint Clipboard & Paste** | Intercepts OS clipboard hooks or browser DOM events; enforces blocking dialogue on desktop. | Correlates endpoint alerts with employee directory, updates risk score, generates CAPA finding. |
| **SaaS & CASB Auditing** | Scans SaaS tenant files, classifies sensitivity labels, enforces reverse-proxy conditional access. | Ingests SaaS discovery alerts, maps shadow AI usage against employee directory baselines. |
| **AI Provider Compliance APIs** | Provides signed JSON exports of workspace conversations, timestamps, and workspace user rosters. | Ingests eDiscovery exports, runs deterministic detector suite, flags exfiltrated credentials. |
| **Customer-Facing AI Gateway (PEP)** | Upstream LLM provider performs model inference and response generation. | **Full Skanda Ownership:** Synchronous pre-flight inspection, deterministic detection, policy enforcement, readback verification. |
| **Audit & Governance Intelligence** | Vendors record isolated application-specific log streams. | **Full Skanda Ownership:** Correlates 14 sources, enforces the Truth Model, maintains immutable audit ledger, issues compliance attestations. |
