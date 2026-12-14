# SKANDA ENTERPRISE AI GUARDIAN – DESTINATION DOMAIN TELEMETRY ASSESSMENT
## Cryptographic Privacy Analysis, Dictionary Recovery Risks, and Data Minimization Recommendations

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-003` (Sections 4.4, 8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Analysis Mode:** `ANALYTICAL (Mode D Documented Analysis)`
- **Standing Rule:** In accordance with Section 4, all conclusions in this assessment are strictly analytical derived from cryptographic principles and privacy engineering standards.

---

## 1. Executive Summary & Privacy Problem Statement

Enterprise telemetry schemas frequently seek to record the destination endpoint of user interactions. In the context of AI tools, administrators often request logging the target website (e.g., `https://chatgpt.com` or `https://claude.ai`).

However, collecting web destinations from employee browser extensions presents significant cryptographic, regulatory, and privacy risks:
1. **The Inversion Problem:** A cryptographic hash (e.g., SHA-256) of a low-entropy string like a web domain is **not anonymization**.
2. **The Key Exposure Problem:** Distributing a tenant-keyed HMAC secret to the browser extension exposes the secret to device holders, defeating pseudonymization.
3. **The Regulatory Problem:** Tracking specific employee web browsing destinations triggers stringent works-council co-determination and Data Protection Officer (DPO) approval thresholds under European (GDPR Art. 88 / BDSG § 26) and global privacy laws.

---

## 2. Cryptographic Analysis of Domain Pseudonymization

### 2.1 The Vulnerability of Unsalted SHA-256 Hashing
- **Analytical Finding:** The space of publicly accessible Generative AI web domains is small (fewer than $10,000$ active platforms globally).
- **Attack Vector (Dictionary Precomputation):** An adversary or unauthorized viewer possessing an unsalted hash $H = \text{SHA-256}(\text{"chatgpt.com"})$ can precompute hashes of the top 1 million global domains in $< 50$ milliseconds using commodity hardware. 
- **Conclusion:** Standard SHA-256 hashing of domain names provides **zero cryptographic privacy**. It represents transparent pseudonymization that is 100% reversible by anyone with access to the telemetry database.

### 2.2 The Flaw of Endpoint-Keyed HMAC
To mitigate dictionary precomputation, a tenant-specific secret key $K_{\text{tenant}}$ is often proposed:
$$\text{Tag} = \text{HMAC-SHA256}(K_{\text{tenant}}, \ \text{domain})$$
- **Architectural Reality:** The browser extension executes on employee workstations and must calculate this tag locally before network transmission.
- **Key Exposure Vector:** The key $K_{\text{tenant}}$ must be distributed to the extension inside the signed policy package. Once cached on the workstation, any employee, local administrator, or endpoint process can extract $K_{\text{tenant}}$ from IndexedDB or memory.
- **Offline Inversion:** Armed with $K_{\text{tenant}}$, the local actor can compute HMAC tags for any candidate domains offline, completely negating the protection.
- **Cross-Tenant Correlation Risk:** While a tenant HMAC prevents cross-tenant tracking, it does not protect the employee from employer-side surveillance or insider threat queries.

---

## 3. Regulatory & Works Council Compliance Assessment

- **Employee Monitoring Classification:** In multiple jurisdictions (notably Germany, France, and the Netherlands), transmitting full hostnames or domain indicators that reveal specific employee browsing habits is legally classified as **behavioral performance monitoring**.
- **Capability Lock Dependency:** Under Skanda governance, collecting individual-level destination telemetry requires the server-side `EMPLOYEE_MONITORING` capability to be unlocked under formal legal and works-council authorization.
- **Data Minimization Mandate (GDPR Art. 5(1)(c)):** Telemetry must collect only what is strictly necessary to assess policy compliance and detect accidental data leakage.

---

## 4. Authoritative Recommendation: The Closed Platform Taxonomy

In accordance with Section 3 and Section 4.4, the recommended architectural stance for Skanda AI Guardian is **Strict Data Minimization**:

```
+----------------------------------------------------------------------------------------------------+
|                                    RECOMMENDED TELEMETRY ENUMERATIONS                              |
+------------------------------------+---------------------------------------------------------------+
| Target Platform Category           | Transmitted Telemetry Value                                   |
+------------------------------------+---------------------------------------------------------------+
| Recognized Enterprise AI Platform  | Closed Enumeration: `chatgpt`, `claude`, `gemini`, `copilot`  |
+------------------------------------+---------------------------------------------------------------+
| Unrecognized / Third-Party AI Site | Generic Closed Enumeration: `UNAPPROVED_AI_TOOL`              |
+------------------------------------+---------------------------------------------------------------+
| Raw Domain Name or Domain Hash     | COMPLETELY OMITTED FROM TELEMETRY                             |
+------------------------------------+---------------------------------------------------------------+
```

### 4.1 Benefits of the Closed Taxonomy:
1. **100% Dictionary Recovery Immunity:** Because no hash or string is transmitted for external sites, dictionary attacks are impossible.
2. **Zero Works Council Friction:** Transmitting high-level operational tags (`UNAPPROVED_AI_TOOL`) satisfies security monitoring requirements without tracking individual employee browsing histories.
3. **Bandwidth & Storage Optimization:** Minimizes telemetry payload sizes and eliminates secondary domain index tables in the backend database.

---

## 5. Analytical Conclusion

- **Default Stance in Force:** Absent an explicit, approved human decision with documented legal counsel authorization, **destination-domain telemetry is permanently disabled**.
- **Telemetry Payload Constraint:** `destination_domain_hash` is omitted from active event generation, and only registered `adapter_id` enumerations are transmitted.
