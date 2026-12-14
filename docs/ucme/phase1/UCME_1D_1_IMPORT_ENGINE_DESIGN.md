# SKANDA UCME: GOVERNED CONTROL LIBRARY IMPORT ENGINE ARCHITECTURE & DESIGN
**Document Reference:** SKD-UCME-1D-1-ENG-DESIGN  
**Classification:** RESTRICTED — ENTERPRISE GRC PLATFORM ARCHITECTURE  
**Version:** 1.0.0  
**Release Gate:** **UCME-1D-1 (GOVERNED IMPORT ENGINE FOUNDATION)**  
**Author:** Principal Enterprise Software Architect, Database Architect, Application Security Architect  

---

## 1. Executive Summary & Core Mission

Stage **UCME-1D-1** implements the governed, tenant-safe import capability for the Skanda Unified Control Mapping Engine (UCME). The import subsystem transforms external and synthetic compliance artifacts into canonical catalogue entities while upholding the foundational principle:

> **Core Enterprise Principle:** No imported requirement, control, activity, association, or mapping becomes approved, verified, or tenant-visible merely because it was uploaded. Import, source verification, deterministic rule validation, duplicate/conflict review, independent four-eyes approval, and transactional publication are distinct, sequential operations executed by distinct, accountable actors.

This engine extends the existing UCME foundation without creating parallel architectures, redundant services, or unvetted external dependencies.

---

## 2. 12-Entity Relational Domain Model

The import subsystem segregates governance, physical sources, immutable batch revisions, staged records, validation results, and approvals into 12 distinct domain entities:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             1. Import Job                                   │
│  (Scope: GLOBAL/TENANT, State: 12-States, Target: EntityType, RowVersion)   │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │ 1:N
┌──────────────────────▼──────────────────────────────────────────────────────┐
│                            2. Import Source                                 │
│  (FileName, MagicBytes, RawSha256, ScanStatus: NOT_SCANNED, Provenance)     │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │ 1:N (Revisions)
┌──────────────────────▼──────────────────────────────────────────────────────┐
│                            3. Import Batch                                  │
│  (RevisionNumber, CanonicalContentHash, RecordCount, BaseCatalogueVersion)  │
└──────┬───────────────────────┬──────────────────────┬───────────────────────┘
       │ 1:N                   │ 1:N                  │ 1:N
┌──────▼──────────────┐ ┌──────▼──────────────┐ ┌─────▼───────────────────────┐
│  4. Import Record   │ │ 5. Validation Result│ │ 6. Duplicate Detection Res  │
│(ExternalKey, Payload│ │(RuleId, Severity,   │ │(MatchedKey, MatchType,      │
│ ValidationStatus)   │ │ Field, IsBlocking)  │ │ SimilarityScore, IsResolved)│
└─────────────────────┘ └─────────────────────┘ └─────┬───────────────────────┘
                                                      │ 1:1
                                                ┌─────▼───────────────────────┐
                                                │   7. Conflict Resolution    │
                                                │(Decision: KEEP/SUPERSEDE,   │
                                                │ ResolvedBy, Reason)         │
                                                └─────────────────────────────┘

Governance & Publication Lifecycle Entities:
- 8. Review Decision: Reviewer recommendation (RECOMMEND_APPROVAL / REQUEST_CHANGES / RECOMMEND_REJECTION).
- 9. Approval Decision: Four-Eyes bound approval (ApproverId, ContentHash, BaseCatalogueVersion, Expiry, Attestations).
- 10. Publication Event: Transactional commit outcome (TransactionHash, CreatedRecordIds, TargetCatalogueVersion).
- 11. Author Set: Immutable tracking of all contributors (Creator, Uploader, Submitter, Resolvers) for segregation of duties.
- 12. Rollback or Compensation Record: Linked compensating import job superseding or retiring published versions without mutating history.
```

---

## 3. Strict 12-State Workflow & Transition Table

The state machine implements a single authoritative transition table (`server/services/controlMapping/import/stateMachine.ts`) with zero arbitrary jumps:

```
[DRAFT] ───────────────────────────► [SUBMITTED]
   │ (withdraw)                         │
   │                                    ▼
   │                             [SOURCE_VERIFICATION] ──► (gap) ──► [DRAFT]
   │                                    │ (verified)
   │                                    ▼
   │                               [VALIDATING]
   │                                ├──► [VALIDATED]
   │                                └──► [VALIDATION_FAILED] ──► (fix) ──► [DRAFT]
   │                                        │
   │                                        ▼
   │                               [DUPLICATE_REVIEW]
   │                                        │ (resolved / 0 candidates)
   │                                        ▼
   │                                [CONFLICT_REVIEW] ◄─── (base moved) ────┐
   │                                        │ (resolved / 0 conflicts)      │
   │                                        ▼                               │
   │                               [PENDING_APPROVAL] ◄─── (expired) ───┐   │
   │                                        │                           │   │
   │                                        ▼                           │   │
   │                                   [APPROVED] ──────────────────────┴───┘
   │                                        │ (four-eyes, hash-bound)
   │                                        ▼
   ▼                                   [PUBLISHED] (Terminal)
[REJECTED] (Terminal) ◄─────────────────────┘ (rejections from pre-publication states)
```

### Authoritative Transition Rules:
1. **Validation Failure Resumption:** `VALIDATION_FAILED` is not terminal. Creating a correction returns the job to `DRAFT` as revision $N+1$, preserving the audit trail of the failed revision.
2. **Review Auto-Advancement:** `DUPLICATE_REVIEW` and `CONFLICT_REVIEW` are always recorded. When candidate counts are zero, the system records "zero candidates" and advances immediately to the next stage.
3. **Approval Lapsing & Invalidation:**
   - If approval TTL expires before publication, job reverts from `APPROVED` to `PENDING_APPROVAL`.
   - If target catalogue baseline advances before publication, job reverts from `APPROVED` to `CONFLICT_REVIEW`.
4. **Terminal Invariance:** `PUBLISHED` and `REJECTED` possess exactly zero outgoing transitions.
5. **Full Matrix Verification:** All 144 state pairs ($12 \times 12$) are tested (24 permitted, 120 rejected).

---

## 4. Deterministic Canonical Hashing Specification

To decouple integrity checks from formatting or operating system variance, canonical content hashes are computed via `server/services/controlMapping/import/canonicalHasher.ts`:
- **Recursive NFKC Normalization:** All string keys and string values are normalized to Unicode NFKC.
- **Deterministic Key Sorting:** Object entries are normalized and sorted by UTF-16 code point order before serialization.
- **Numeric Normalization:** Finite floats and integers are serialized uniformly without scientific notation discrepancy.
- **KAT Vectors:** Verified against RFC-style Known-Answer Test vectors ensuring identical SHA-256 generation across decomposed vs composed accented characters (`é` vs `e\u0301`).

---

## 5. Architectural Meaning of Publication (Section 11.4 Resolution)

To prevent vocabulary ambiguity between batch state `PUBLISHED` and record lifecycle status `Published`, the engine establishes the following definitive rules:

| Entity Type | Committed Batch State | Resulting Catalogue Record Status | Tenant Selectability | Coverage Impact |
| :--- | :---: | :---: | :---: | :---: |
| **Framework Requirements** | `PUBLISHED` | `ACTIVE` | Selectable (Read-Only) | Denominator only (0% direct coverage) |
| **Unified Controls** | `PUBLISHED` | `APPROVED` | **Not Selectable** (Requires Catalogue Governance in 1D-2) | 0% Coverage |
| **Business Activities** | `PUBLISHED` | `APPROVED` | **Not Selectable** (Requires Catalogue Governance in 1D-2) | 0% Coverage |
| **Activity Associations** | `PUBLISHED` | `PENDING_VALIDATION` | Inactive | 0% Coverage |
| **Framework Mappings** | `PUBLISHED` | `PENDING_VALIDATION` | Inactive (Requires 4-Eyes Mapping Approval) | **0% Coverage** |

**Zero Tenant Overwrite Directive:** Global master publication never mutates tenant overrides or adopted instances. Tenant adoption requires explicit user action via the version-aware adoption workflow.
