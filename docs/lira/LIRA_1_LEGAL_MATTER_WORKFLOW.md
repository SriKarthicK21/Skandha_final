# SKANDA LIRA: LEGAL MATTER & PRIVILEGE WORKFLOW SPECIFICATION (v2)
## Stage LIRA-1A: Legal Matters, Participant ACLs, Privilege Protection & Existence-Leak Defenses
**Document Reference:** `SKD-LIRA-1A-MATTER-001`  
**Classification:** RESTRICTED — ENTERPRISE LEGAL & SECURITY GOVERNANCE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Application Security Architect, Data Governance Specialist  
**Status:** **Implemented and verified**

---

### 1. Legal Matters Architecture & Need-to-Know Access

A **Legal Matter** (`LegalMatter`) represents an isolated, tenant-scoped inquiry, regulatory dispute, privacy investigation, contractual issue, or applicability review. 

#### Core Invariants
1. **Need-to-Know Participant ACLs:** Matter access is governed by an explicit participant list (`lira_matter_participants`) in addition to organizational roles. Being a Tenant Administrator, CISO, or Platform Admin does **not** grant automatic content access to a legal matter.
2. **Two Orthogonal Axes:** Matter confidentiality and legal privilege are separate, independent dimensions:
   - **Confidentiality Classification:** `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED` (Handling boundary).
   - **Privilege Designation:** `NOT_ASSESSED`, `NOT_PRIVILEGED`, `PRIVILEGED` (Formal legal protection).
3. **Privilege is a Human Legal Determination:** The platform **never** infers privilege and never assumes all legal content is privileged. A privilege claim (`PRIVILEGED`) requires:
   - An affirmative determination by an authorized legal counsel.
   - A verified qualification (`Qualification`) for the relevant jurisdiction.
   - A recorded legal basis and date.
4. **Effective Classification & AI Exclusion:** Effective classification is $\max(\text{confidentiality}, \text{privilege})$. Any matter designated `PRIVILEGED` or `NOT_ASSESSED` automatically maps to **`RESTRICTED`**, enforcing strict, hardcoded exclusion from all AI retrieval, tenant-wide search, aggregate metrics, and logging.

---

### 2. Existence-Leak Protections (Zero Existence Disclosure)

To prevent metadata leakage, adverse inference, or corporate intelligence harvesting, restricted legal matters are protected against existence leakage across all user-facing surfaces:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        EXISTENCE-LEAK PROTECTION CONTRACT                              │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ User Surface             │ Defensive Behavior for Unauthorized Requestors              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Matter List Endpoints    │ Filtered server-side. Restricted matters are completely     │
│                          │ omitted from pagination, results, and item counts.          │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Direct Lookup by ID      │ Returns HTTP `404 Not Found` (Identical to non-existent).   │
│                          │ Never returns `401 Unauthorized` or `403 Forbidden`.        │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Global Search / Autocomplete│ Excluded from search indexing. Zero matches returned.     │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Executive Dashboards     │ Aggregates omit restricted matters; renders a neutral       │
│                          │ indicator: "Access restrictions apply to some records".     │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Export Files (CSV/PDF)   │ Restricted records completely excluded; no blank lines.     │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Audit & Telemetry Logs   │ Logs record SHA-256 hashes and UUIDs only; zero titles,     │
│                          │ descriptions, or party names logged.                        │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. Privilege Model & Break-Glass Architecture

#### Zero Administrative Break-Glass in LIRA-1
In accordance with Section 2.3 and Decision **LIRA-D03**:
- **No administrative bypass exists in LIRA-1.** Platform super-administrators and tenant IT administrators cannot override matter ACLs.
- Any future break-glass mechanism (deferred to LIRA-7) will require:
  1. A joint Four-Eyes emergency declaration by the Chief Legal Officer and CISO.
  2. Time-limited, read-only session tokens (maximum 4 hours).
  3. Immediate notification dispatched to the Lead Counsel of the matter.
  4. Real-time cryptographic ledger logging with immutable external SIEM forwarding.

#### Privileged Document Custody Gate
- Storing binary document contents for `PRIVILEGED` matters requires hardware-backed envelope encryption (per-document data encryption keys managed via KMS/HSM).
- **Prerequisite Gate Status:** Platform decision D9 (KMS provider) is unresolved.
- **Mandatory Operating Constraint:** In Stage LIRA-1, LIRA stores **matter metadata, external reference locators, and SHA-256 content hashes only**. Binary content storage for privileged documents is **BLOCKED**.

---

### 4. Legal Hold & Retention Lifecycle

1. **Configurable Retention:** Retention schedules are configured per jurisdiction and matter type (e.g., 7 years post-settlement for regulatory inquiries, 5 years for privacy assessments). Hardcoded retention periods are strictly prohibited.
2. **Active Legal Hold (`legal_hold_active = true`):**
   - Imposed by authorized legal counsel upon notice of investigation, litigation, or regulatory audit.
   - **Completely freezes and suspends all automated purge, archival, or deletion jobs** for the matter and all linked interpretations, evidence items, and audit trails.
   - Lifting a legal hold requires Four-Eyes verification with a recorded legal justification.
3. **Cryptographic Deletion:** When retention expires and no legal hold exists, purge execution permanently deletes matter descriptions, interpretations, and documents while preserving immutable metadata, timestamps, and SHA-256 audit hashes in `cm_audit_log`.
