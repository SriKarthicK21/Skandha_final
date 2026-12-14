# SKANDA AI GUARDIAN — Monitoring Blind Spot Register (BLS-01 to BLS-12)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-09 |
| Title | Workforce AI Monitoring Blind Spot Register & Architectural Gap Analysis |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Enterprise Security Architect, Threat Intelligence Lead |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Threat Exposure Assessment |
| Sources of Truth | Coverage Model (`COV-01`–`18`), Network Egress Architecture Standards |

---

## Executive Summary
This register establishes an inventory of 12 distinct workforce monitoring blind spots (`BLS-01` to `BLS-12`) where employee generative AI usage cannot be observed, inspected, or prevented by network and endpoint security controls. In alignment with Skanda's Truth Model, blind spots are explicitly surfaced on executive dashboards rather than concealed behind assumed zero-incident metrics. Each entry articulates the technical root cause, affected employee populations, compensating controls required to narrow the gap, and an expert severity rating explicitly designated as architectural judgment.

---

## 1. Severity Rating Criteria (Architectural Judgment)

Impact ratings represent qualitative architectural risk judgments based on potential exfiltration volume and regulatory exposure:
* **Critical Judgment:** High likelihood of unmonitored bulk source code, credentials, or regulated PII exfiltration without audit receipt; zero technical controls present.
* **High Judgment:** Unmonitored channel frequently used by knowledge workers; visibility limited to out-of-band metadata or delayed logs ($>1\text{ hour}$).
* **Medium Judgment:** Constrained channel (e.g. mobile text entry or restricted API) with partial compensating identity controls.
* **Low Judgment:** Low volume or self-limiting channel with high user friction.

---

## 2. Workforce Blind Spot Register (BLS-01 to BLS-12)

| BLS ID | Blind Spot Name & Description | Affected Populations | Root Cause: Why Blind Spot Exists | Compensating Controls to Narrow Gap | Impact Rating (Architectural Judgment) |
|---|---|---|---|---|:---:|
| **BLS-01** | **Personal Unmanaged Devices (BYOD & Home PCs)**<br>Employees accessing consumer ChatGPT/Claude from personal home computers or laptops. | Remote employees, contractors, mobile staff (`COV-05`, `COV-06`) | Device lacks MDM enrollment, endpoint EDR agents, or enterprise TLS inspection certificates. | Enforce Entra ID Conditional Access blocking corporate logins from unmanaged devices; mandatory VDI steering. | **Critical** |
| **BLS-02** | **Unmanaged Browsers on Managed Devices**<br>Employees using personal Firefox, Safari, or Brave on corporate laptops where Chrome/Edge DLP is deployed. | Developers, executives on macOS/Windows (`COV-02`, `COV-10`) | Native browser DLP hooks (e.g. Chrome Enterprise Core) do not attach to third-party browser DOM rendering engines. | AppLocker / Intune application control blocking unapproved browsers; Layer 2 SWG TLS inspection. | **High** |
| **BLS-03** | **Cellular Tethering & Direct Hotspotting**<br>Laptops tethered to personal mobile phones, bypassing corporate perimeter firewall and DNS filters. | Traveling executives, remote workers, field staff (`COV-17`, `COV-18`) | Traffic routes directly through cellular carrier infrastructure, bypassing on-premises egress gateways. | Enforce "Always-On" GlobalProtect or Zscaler Client Connector VPN tunnel; block local breakout. | **High** |
| **BLS-04** | **Personal Mobile Devices & Keyboard Input**<br>Employees copying sensitive documents to personal phones and pasting into mobile AI apps. | All workforce with personal smartphones (`COV-04`, `COV-06`) | Mobile operating systems (iOS/Android) sandbox applications and prevent third-party background keystroke inspection. | Enterprise Mobility Management (EMM) wiping; containerised work profiles; contractual acceptable use policy. | **High** |
| **BLS-05** | **Offline Local LLMs & Developer Runtimes**<br>Software engineers running local models (`ollama`, `llama.cpp`, `LM Studio`) directly on company laptops. | Software engineers, data scientists (`COV-01`, `COV-03`) | Prompts and inference execute entirely within local RAM and GPU cores without network transmission. | Endpoint EDR process monitoring (CrowdStrike/MDE) blocking execution of unapproved model runtimes. | **High** |
| **BLS-06** | **Encrypted Desktop Application Windows**<br>Native desktop AI clients (e.g. Notion AI, ChatGPT for Mac/Windows) using proprietary TLS certificate pinning. | Knowledge workers, designers (`COV-12`) | Desktop applications utilizing certificate pinning fail when subjected to corporate SWG MITM decryption. | EDR process termination; network firewall drops to desktop app backends; enforce web-only access. | **Medium** |
| **BLS-07** | **Direct Script & CLI AI Invocations**<br>Developers using Python, curl, or Node.js scripts invoking OpenAI/Anthropic APIs directly with personal API keys. | DevOps, engineering staff (`COV-14`) | Traffic does not route through the Skanda AI Gateway URL; personal API keys bypass corporate billing quotas. | SWG proxy rules enforcing HTTP header injection or blocking raw API endpoints (`api.openai.com`) from developer machines. | **High** |
| **BLS-08** | **AI Features Embedded in Shadow SaaS**<br>Employees using generative AI features inside unmanaged cloud collaboration tools (e.g. Canva Magic, Otter.ai). | Marketing, sales, HR personnel (`COV-13`) | Traffic appears as standard HTTPS traffic to approved or uncategorized SaaS domains; prompt text is embedded in JSON. | Deep packet inspection with CASB reverse proxy; continuous Shadow AI discovery via MDCA. | **High** |
| **BLS-09** | **Multi-Turn Fragmented Exfiltration**<br>Employees fragmenting sensitive intellectual property across dozens of small prompts to evade single-turn DLP limits. | Malicious insiders, negligent staff (`T-53`) | Standard DLP engines evaluate stateless prompts independently without session-level accumulation. | Multi-turn conversational session windowing; cumulative token and entity threshold tracking across session history. | **High** |
| **BLS-10** | **Voice & Audio Transcription Prompts**<br>Employees using AI voice mode (e.g. ChatGPT Advanced Voice) to speak confidential strategy into microphones. | Executives, mobile workers | Audio streams (WebRTC / Opus) bypass text-based DLP inspection algorithms and regex engines. | Restrict microphone access permissions via browser policy; block WebRTC connections to consumer AI endpoints. | **Medium** |
| **BLS-11** | **Camera & Optical AI Exfiltration**<br>Employees taking smartphone photos of confidential computer monitors and processing them via mobile vision models. | On-site and remote employees | Physical air-gap exfiltration beyond the reach of any host OS, browser, or network software control. | Clean desk policy, physical security controls, dynamic digital watermarking on sensitive application screens. | **Critical** |
| **BLS-12** | **Third-Party Guest & Contractor AI Use**<br>Contractors working on client projects who use their own parent company's sanctioned AI accounts. | External contractors, consultants (`COV-07`) | Telemetry logs to the contractor's employer tenant rather than the client organization's Skanda instance. | Mandatory dedicated VDI desktops for external contractors; block all direct code/document copy-paste. | **Medium** |
