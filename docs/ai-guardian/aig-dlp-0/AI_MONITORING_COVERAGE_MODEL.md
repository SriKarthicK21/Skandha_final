# SKANDA AI GUARDIAN — Multi-Layer Monitoring Coverage Model (COV-01 to COV-18)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-06 |
| Title | Multi-Layer Workforce Monitoring Coverage Model & Truth Methodology |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Enterprise Architecture Lead, Principal GRC Architect |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Coverage Methodology Specification |
| Sources of Truth | Integration Feasibility Register (`IFR-01`–`12`), Identity Directory Standards |

---

## Executive Summary
This document establishes the mathematical truth model governing workforce AI monitoring coverage across 18 distinct employee populations and access channels (`COV-01` to `COV-18`). Rejecting the industry antipattern of claiming universal coverage upon connecting a single gateway or CASB, Skanda enforces an explicit distinction between monitoring visibility (what can be observed/inspected) and enforcement capability (where actions can be confirmed). Any population cohort lacking telemetry is classified as `UNKNOWN`, and denominators are derived strictly from authoritative identity directories (Entra ID, Google Workspace, Okta) filtered by an active Monitoring Charter.

---

## 1. Monitoring Coverage & Truth Model Architecture

```
                    Authoritative Workforce Population (IdP Directory)
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
     Monitored Channels (Telemetry Active)           Unmonitored Channels (Blind Spots)
     ├── Layer 2: Network Egress (SWG)               ├── Personal BYOD (No agent)
     ├── Layer 3: Endpoint / Managed Browser         ├── Unmanaged Browsers (Firefox/Safari)
     ├── Layer 4: SaaS CASB Auditing                 ├── Direct Home Internet / Cellular
     └── Layer 5: Enterprise AI Gateway              └── Offline / Local LLMs (Ollama)
                  │                                               │
                  ▼                                               ▼
       [ TRUTHFUL COVERAGE STATS ]                     [ EXPLICIT BLIND SPOT ALERTS ]
```

### Coverage Mathematical Principles:
1. **Authoritative Denominator ($U_{\text{Total}}$):** Total active corporate identities in the primary IdP belonging to organizational units within the active Employee Monitoring Charter.
2. **Monitoring Ratio ($R_{\text{Mon}}$):**
   $$R_{\text{Mon}} = \frac{|U_{\text{Observed}}|}{|U_{\text{Total}}|} \times 100$$
3. **Enforcement Ratio ($R_{\text{Enf}}$):**
   $$R_{\text{Enf}} = \frac{|U_{\text{Enforceable}}|}{|U_{\text{Total}}|} \times 100$$
4. **The Non-Universal Rule:** The presence of a connected SWG or CASB never implies $100\%$ coverage. Any employee not generating telemetry within a rolling 14-day window is flagged as `NOT_MONITORED`.

---

## 2. Workforce Population & Channel Coverage Register (COV-01 to COV-18)

| COV ID | Population & Channel Cohort | Observable Telemetry | Content Inspected | Enforceable Actions | What Remains UNKNOWN | Authoritative Denominator Source | Primary Integration Evidence Ref | Prerequisites Required | Monitoring Status | Enforcement Status |
|---|---|---|---|---|---|---|---|---|:---:|:---:|
| **COV-01** | Managed Windows Endpoints | Process exec, network targets, Edge DOM events | DOM paste, file upload | In-page block, clipboard wipe, process isolate | Non-Chrome/Edge browser traffic if SSL uninspected | Intune Device Inventory | `IFR-01` (Purview DLP), `IFR-04` (Sentinel) | Intune enrolled, Purview agent | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-02** | Managed macOS Endpoints | Network connect, browser paste (Chrome) | DOM paste (Chrome) | Chrome DOM block, network drop | Safari prompts, local script execution | Jamf / Intune Mac Inventory | `IFR-11` (Chrome Core), `IFR-10` (Zscaler) | Jamf enrolled, Chrome policy | `PARTIALLY_MONITORED` | `CONFIRMED` |
| **COV-03** | Managed Linux Endpoints | Process exec, outgoing IP/DNS connections | None (TLS encrypted) | Host network isolate (EDR) | Browser prompts, clipboard, user intent | CrowdStrike Host Inventory | `IFR-04` (Falcon), `IFR-10` (Zscaler) | Falcon Linux agent | `PARTIALLY_MONITORED` | `NOT_ENFORCEABLE` |
| **COV-04** | Managed Mobile (iOS/Android) | Managed app network connections via VPN | None | Block app traffic via Mobile Threat Defense | Prompts inside personal mobile apps, native keyboards | Intune / Workspace MDM | `IFR-02` (MDCA), `IFR-10` (Zscaler) | MDM enrolled, Always-on VPN | `PARTIALLY_MONITORED` | `NOT_ENFORCEABLE` |
| **COV-05** | Unmanaged Endpoints (BYOD) | SSO sign-in events to sanctioned AI apps | None | Block sign-in via Conditional Access | All prompts, pasted text, unsanctioned tool use | Entra ID Guest / User Directory | `IFR-03` (Entra ID), `IFR-02` (MDCA) | Conditional Access policy | `NOT_MONITORED` | `NOT_ENFORCEABLE` |
| **COV-06** | Personal Devices (Home PC) | None | None | None (Total blind spot) | Entire device state, local prompts, web sessions | None (Unenrolled) | None (`BLS-01`) | None | `NOT_MONITORED` | `NOT_ENFORCEABLE` |
| **COV-07** | Contractors & Guest Accounts | SSO sign-ins to corporate AI; VDI sessions | VDI browser paste | Block session, terminate VDI session | Use of AI tools on contractor host machine | Entra ID External Identities | `IFR-03` (Entra), `IFR-01` (Purview VDI) | VDI session steering | `PARTIALLY_MONITORED` | `PARTIALLY_VERIFIED` |
| **COV-08** | Virtual Desktops (AVD/Citrix) | Process exec, browser paste in VDI session | VDI browser paste, file upload | Block paste, block file upload | Local client screen scrape, audio redirection | AVD Host Pool Inventory | `IFR-01` (Purview VDI), `IFR-10` (Zscaler) | VDI golden image agent | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-09** | Corporate Managed Browsers | Visited URLs, full DOM text paste, file drops | In-memory DOM paste buffer | Real-time DOM alert dialogue, paste abort | External application windows outside browser | Chrome/Edge Management | `IFR-11` (Chrome), `IFR-01` (Purview Edge) | Browser cloud policy | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-10** | Non-Corporate Browser Profiles | Domain/URL via SWG (if on network) | None | Network block (TCP drop) | DOM events, pre-submission prompts, extensions | Managed Device Inventory | `IFR-10` (Zscaler), `IFR-09` (Netskope) | SWG certificate installed | `PARTIALLY_MONITORED` | `CONFIRMED` |
| **COV-11** | Mobile Browsers | DNS/HTTP egress if on corporate Wi-Fi/VPN | None | DNS sinkhole / HTTP drop | Text typed on mobile screen, mobile copy/paste | MDM Device Roster | `IFR-10` (Zscaler NSS) | Corporate Wi-Fi/VPN | `PARTIALLY_MONITORED` | `PARTIALLY_VERIFIED` |
| **COV-12** | Desktop AI Apps (ChatGPT app) | Process exec, network connections to OpenAI | None (Encrypted app TLS) | Block process launch, drop TCP socket | Prompts typed inside native client UI | Endpoint EDR Inventory | `IFR-04` (Falcon), `IFR-01` (MDE) | EDR active on endpoint | `PARTIALLY_MONITORED` | `CONFIRMED` |
| **COV-13** | AI Features in Enterprise SaaS | Audit logs of AI invocations (e.g. Copilot) | Varies by SaaS API | Restrict user licence, disable AI toggle | Exact prompt context in unsanctioned SaaS | SaaS User Assignment Roster | `IFR-08` (M365 Copilot), `IFR-02` (MDCA) | SaaS compliance API | `PARTIALLY_MONITORED` | `PARTIALLY_VERIFIED` |
| **COV-14** | AI Provider APIs (curl/Python) | HTTP requests routed through Skanda Gateway | Full pre-flight payload | Synchronous HTTP 403, body token redact | Direct API calls bypassing Skanda gateway URL | Gateway Service Account List | `IFR-12` (Skanda AI Gateway) | Gateway URL configuration | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-15** | AI Coding Assistants (Copilot) | IDE extension telemetry via GitHub audit API | Code completion context | Revoke enterprise licence, block IDE plugin | Code snippets typed offline or locally cached | GitHub Enterprise Org Roster | `IFR-04` (MDE), GitHub Audit Log | GitHub Enterprise Cloud | `PARTIALLY_MONITORED` | `PARTIALLY_VERIFIED` |
| **COV-16** | AI Agents & Automations | API invocations passing through Gateway | Agent prompt & tool payload | Abort agent action, return policy violation | Agent-to-agent lateral traffic on unmanaged cloud | Service Principal Registry | `IFR-12` (Skanda AI Gateway) | Gateway integration | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-17** | Corporate LAN Network Access | Egress HTTP/HTTPS, DNS queries | Decrypted web traffic (with SSL cert) | Inline packet reset, firewall block page | Traffic over personal hotspots or cellular | Core Switch / DHCP Roster | `IFR-10` (Zscaler), `IFR-09` (Netskope) | SSL inspection cert | `FULLY_MONITORED` | `CONFIRMED` |
| **COV-18** | Offline / Personal Networks | Local EDR event cache (synchronized on reconnect) | None (Post-facto process logs only) | Host containment (upon next connection) | Real-time prompt submission while offline | Enrolled Endpoint Fleet | `IFR-04` (Falcon), `IFR-01` (MDE) | Local EDR cache buffer | `NOT_MONITORED` | `NOT_ENFORCEABLE` |
