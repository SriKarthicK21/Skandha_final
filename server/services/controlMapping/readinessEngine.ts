// ============================================================================
// SKANDA — Control Mapping Engine: readiness calculation (slice 1)
// Path: server/services/controlMapping/readinessEngine.ts
//
// Pure, deterministic, dependency-free. No I/O, no clock reads, no globals:
// every input is explicit, so the arithmetic is provable by an oracle fixture
// and by property tests.
//
// Rules implemented (see docs/control-mapping/02-calculation-specification.md):
//  R1  The denominator is the framework's requirements minus validated
//      Not-Applicable items. NOT_ASSESSED requirements stay in the denominator
//      and count as not ready.
//  R2  A requirement is credited only through a direct mapping that is
//      VALIDATED, whose approver differs from its proposer, and whose target
//      implementation meets the framework's status/effectiveness threshold.
//  R3  EQUIVALENT credits 1. PARTIAL_ALIGNMENT credits its attested band and
//      must carry a residual gap. RELATED credits 0. DEPENDENT credits 0 and
//      blocks while its prerequisite is unsatisfied.
//  R4  Credit per requirement is capped at 1 (no double counting), and the
//      highest qualifying direct link is used.
//  R5  No transitive inference: only direct links are read. Cycles in
//      DEPENDENT edges are reported, never followed.
//  R6  Evidence counts only when APPROVED, unexpired as of `asOf`, and judged
//      sufficient for that specific link.
//  R7  Not-Applicable is honoured only with a justification, an approver other
//      than the proposer, and a review date.
// ============================================================================
import type {
  ApplicabilityDecision,
  CoverageBand,
  Evidence,
  FrameworkReadiness,
  FrameworkReadinessPolicy,
  Implementation,
  Mapping,
  ReadinessInput,
  ReadinessReasonCount,
  RequirementCoverageStatus,
  RequirementReadiness,
} from './types.js';

export const DEFAULT_READINESS_POLICY: FrameworkReadinessPolicy = {
  minimumImplementationStatus: 'IMPLEMENTED',
  requireEffectiveAssessment: true,
  allowPartialCredit: true,
  requireIndependentAssessor: true,
};

const IMPLEMENTATION_RANK: Record<string, number> = {
  NOT_STARTED: 0,
  PLANNED: 1,
  IN_PROGRESS: 2,
  UNDER_REMEDIATION: 2,
  IMPLEMENTED: 3,
};

function nowMs(asOf: string): number {
  const t = Date.parse(asOf);
  if (Number.isNaN(t)) {
    throw new Error(`readinessEngine: asOf is not a valid ISO timestamp (${asOf})`);
  }
  return t;
}

function isCoverageBand(value: unknown): value is CoverageBand {
  return value === 25 || value === 50 || value === 75 || value === 100;
}

/** R7 — a Not-Applicable decision is honoured only when it is properly governed. */
export function isValidNotApplicable(decision: ApplicabilityDecision | undefined): boolean {
  if (!decision || decision.status !== 'NOT_APPLICABLE') return false;
  if (!decision.justification || decision.justification.trim().length < 10) return false;
  if (!decision.approvedBy || !decision.reviewDate) return false;
  if (!decision.proposedBy) return false;
  return decision.approvedBy !== decision.proposedBy;
}

/** R6 — evidence counts only when approved and valid at the point of assessment. */
function evidenceQualifies(evidence: Evidence | undefined, atMs: number): boolean {
  if (!evidence) return false;
  if (evidence.status !== 'APPROVED') return false;
  if (!evidence.approvedBy) return false;
  if (evidence.validFrom && Date.parse(evidence.validFrom) > atMs) return false;
  if (evidence.validUntil && Date.parse(evidence.validUntil) <= atMs) return false;
  return true;
}

function mappingIsValidated(mapping: Mapping): boolean {
  // Four-eyes is enforced at activation; re-checked here so a mis-stored row
  // cannot silently contribute coverage.
  return (
    mapping.validationStatus === 'VALIDATED' &&
    Boolean(mapping.approverId) &&
    Boolean(mapping.proposerId) &&
    mapping.approverId !== mapping.proposerId
  );
}

function implementationMeetsPolicy(
  implementation: Implementation,
  policy: FrameworkReadinessPolicy
): { ok: boolean; reason?: string } {
  const requiredRank = IMPLEMENTATION_RANK[policy.minimumImplementationStatus];
  const actualRank = IMPLEMENTATION_RANK[implementation.status];
  if (actualRank === undefined || actualRank < requiredRank) {
    return { ok: false, reason: `IMPLEMENTATION_${implementation.status}` };
  }
  if (policy.requireEffectiveAssessment) {
    if (implementation.effectiveness !== 'EFFECTIVE') {
      return { ok: false, reason: `EFFECTIVENESS_${implementation.effectiveness}` };
    }
    if (policy.requireIndependentAssessor) {
      if (!implementation.assessedBy || implementation.assessedBy === implementation.ownerId) {
        return { ok: false, reason: 'ASSESSOR_NOT_INDEPENDENT' };
      }
    }
  }
  return { ok: true };
}

/** Credit a single mapping would contribute, or the reason it contributes nothing. */
function creditForMapping(
  mapping: Mapping,
  implementation: Implementation | undefined,
  atMs: number,
  policy: FrameworkReadinessPolicy,
  evidenceById: Map<string, Evidence>
): { credit: number; reason?: string } {
  if (!mappingIsValidated(mapping)) return { credit: 0, reason: 'MAPPING_NOT_VALIDATED' };
  if (mapping.validationStatus === 'STALE') return { credit: 0, reason: 'MAPPING_STALE' };
  if (mapping.relationship === 'RELATED') return { credit: 0, reason: 'RELATED_IS_INFORMATIONAL' };
  if (mapping.relationship === 'DEPENDENT') return { credit: 0, reason: 'DEPENDENT_GATES_ONLY' };
  if (!implementation) return { credit: 0, reason: 'IMPLEMENTATION_MISSING' };

  const implCheck = implementationMeetsPolicy(implementation, policy);
  if (!implCheck.ok) return { credit: 0, reason: implCheck.reason };

  // Evidence is required for every credited link (R6).
  const evidenceIds = mapping.evidenceIds ?? [];
  if (evidenceIds.length === 0) return { credit: 0, reason: 'NO_EVIDENCE_LINKED' };
  if (!mapping.evidenceSufficient) return { credit: 0, reason: 'EVIDENCE_NOT_SUFFICIENT_HERE' };
  const anyValid = evidenceIds.some((id) => evidenceQualifies(evidenceById.get(id), atMs));
  if (!anyValid) return { credit: 0, reason: 'EVIDENCE_NOT_VALID' };

  if (mapping.relationship === 'EQUIVALENT') return { credit: 1 };

  if (mapping.relationship === 'DIRECT_ALIGNMENT') {
    if (mapping.coverageBand !== undefined && isCoverageBand(mapping.coverageBand)) {
      return { credit: mapping.coverageBand / 100 };
    }
    return { credit: 1 };
  }

  if (mapping.relationship === 'NOT_EQUIVALENT') {
    return { credit: 0, reason: 'NOT_EQUIVALENT_DOCUMENTED' };
  }

  if (mapping.relationship === 'PARTIAL_ALIGNMENT') {
    if (!policy.allowPartialCredit) return { credit: 0, reason: 'PARTIAL_CREDIT_DISABLED' };
    if (!mapping.residualGap || mapping.residualGap.trim().length < 10) {
      return { credit: 0, reason: 'PARTIAL_WITHOUT_RESIDUAL_GAP' };
    }
    if (!isCoverageBand(mapping.coverageBand) || mapping.coverageBand === 100) {
      return { credit: 0, reason: 'PARTIAL_BAND_INVALID' };
    }
    return { credit: mapping.coverageBand / 100 };
  }

  if (mapping.relationship === 'NOT_APPLICABLE') {
    return { credit: 0, reason: 'RELATIONSHIP_NOT_APPLICABLE' };
  }

  return { credit: 0, reason: 'UNKNOWN_RELATIONSHIP' };
}

/**
 * R5 — dependency chains are reported, never traversed for coverage.
 * Returns the cycles found among DEPENDENT edges (empty when acyclic).
 */
export function detectDependencyCycles(mappings: Mapping[]): string[][] {
  const edges = new Map<string, string[]>();
  for (const m of mappings) {
    if (m.relationship !== 'DEPENDENT') continue;
    if (!m.dependsOnRequirementId) continue;
    const list = edges.get(m.requirementId) ?? [];
    list.push(m.dependsOnRequirementId);
    edges.set(m.requirementId, list);
  }

  const cycles: string[][] = [];
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];

  const visit = (node: string) => {
    const s = state.get(node) ?? 0;
    if (s === 1) {
      const start = stack.indexOf(node);
      if (start >= 0) cycles.push([...stack.slice(start), node]);
      return;
    }
    if (s === 2) return;
    state.set(node, 1);
    stack.push(node);
    for (const next of edges.get(node) ?? []) visit(next);
    stack.pop();
    state.set(node, 2);
  };

  for (const node of edges.keys()) visit(node);
  return cycles;
}

/** Returns true when the requirement has an unsatisfied DEPENDENT prerequisite. */
function blockedByDependency(
  requirementId: string,
  mappings: Mapping[],
  creditByRequirement: Map<string, number>
): boolean {
  const deps = mappings.filter(
    (m) => m.requirementId === requirementId && m.relationship === 'DEPENDENT' && m.dependsOnRequirementId
  );
  if (deps.length === 0) return false;
  return deps.some((d) => (creditByRequirement.get(d.dependsOnRequirementId as string) ?? 0) <= 0);
}

export function computeFrameworkReadiness(input: ReadinessInput): FrameworkReadiness {
  const policy: FrameworkReadinessPolicy = { ...DEFAULT_READINESS_POLICY, ...(input.policy ?? {}) };
  const atMs = nowMs(input.asOf);

  const implementationById = new Map(input.implementations.map((i) => [i.id, i]));
  const evidenceById = new Map(input.evidence.map((e) => [e.id, e]));
  const decisionByRequirement = new Map(
    input.applicability.map((d) => [d.requirementId, d])
  );

  const mappingByRequirement = new Map<string, Mapping[]>();
  for (const m of input.mappings) {
    const list = mappingByRequirement.get(m.requirementId) ?? [];
    list.push(m);
    mappingByRequirement.set(m.requirementId, list);
  }

  const verdicts = new Map<
    string,
    { credit: number; mappingId?: string; reason?: string }
  >();

  for (const requirement of input.framework.requirements) {
    const candidates = mappingByRequirement.get(requirement.id) ?? [];
    if (candidates.length === 0) {
      verdicts.set(requirement.id, { credit: 0, reason: 'NO_DIRECT_MAPPING' });
      continue;
    }

    let best: { credit: number; mappingId?: string; reason?: string } = {
      credit: 0,
      reason: 'NO_QUALIFYING_MAPPING',
    };
    for (const mapping of candidates) {
      const result = creditForMapping(
        mapping,
        implementationById.get(mapping.implementationId),
        atMs,
        policy,
        evidenceById
      );
      // R4: highest qualifying direct link wins; equal credit keeps the first
      // by mapping id order for determinism.
      if (result.credit > best.credit) {
        best = { credit: result.credit, mappingId: mapping.id, reason: result.reason };
      } else if (result.credit === 0 && !best.mappingId && result.reason) {
        best = { credit: 0, reason: result.reason };
      }
    }
    verdicts.set(requirement.id, best);
  }

  const creditByRequirement = new Map<string, number>();
  for (const [reqId, v] of verdicts) creditByRequirement.set(reqId, v.credit);

  const results: RequirementReadiness[] = [];
  const reasonBuckets = new Map<string, ReadinessReasonCount>();
  const addReason = (code: string, message: string, requirementId: string) => {
    const existing = reasonBuckets.get(code);
    if (existing) {
      existing.requirementIds.push(requirementId);
    } else {
      reasonBuckets.set(code, { code, message, requirementIds: [requirementId] });
    }
  };

  let applicable = 0;
  let notApplicable = 0;
  let notAssessed = 0;
  let covered = 0;
  let partiallyCovered = 0;
  let notCovered = 0;
  let blocked = 0;
  let creditedSum = 0;

  for (const requirement of input.framework.requirements) {
    const decision = decisionByRequirement.get(requirement.id);
    const applicability = decision?.status ?? 'NOT_ASSESSED';

    if (applicability === 'NOT_APPLICABLE') {
      if (!isValidNotApplicable(decision)) {
        // R7: an ungoverned N/A is not honoured; it is treated as applicable
        // and not ready, and the reason is surfaced.
        applicable++;
        notCovered++;
        addReason(
          'NA_DECISION_UNGOVERNED',
          'Not-Applicable was claimed without justification, a second approver and a review date, so it was not honoured.',
          requirement.id
        );
        results.push({
          requirementId: requirement.id,
          kind: requirement.kind,
          applicability: 'NOT_ASSESSED',
          status: 'NOT_COVERED',
          creditedCoverage: 0,
          reasons: ['NA_DECISION_UNGOVERNED'],
        });
        continue;
      }
      notApplicable++;
      results.push({
        requirementId: requirement.id,
        kind: requirement.kind,
        applicability,
        status: 'NOT_APPLICABLE',
        creditedCoverage: 0,
        reasons: ['VALIDATED_NOT_APPLICABLE'],
      });
      continue;
    }

    applicable++;

    if (applicability === 'NOT_ASSESSED') {
      notAssessed++;
      notCovered++;
      addReason(
        'APPLICABILITY_NOT_ASSESSED',
        'No applicability decision has been recorded, so the requirement counts as not ready.',
        requirement.id
      );
      results.push({
        requirementId: requirement.id,
        kind: requirement.kind,
        applicability,
        status: 'NOT_ASSESSED',
        creditedCoverage: 0,
        reasons: ['APPLICABILITY_NOT_ASSESSED'],
      });
      continue;
    }

    const verdict = verdicts.get(requirement.id) ?? { credit: 0, reason: 'NO_DIRECT_MAPPING' };
    const credit = Math.min(1, Math.max(0, verdict.credit));

    // R5: a DEPENDENT prerequisite gates the requirement regardless of how much
    // coverage the requirement's own links would otherwise contribute.
    if (blockedByDependency(requirement.id, input.mappings, creditByRequirement)) {
      blocked++;
      notCovered++;
      addReason(
        'BLOCKED_BY_DEPENDENCY',
        'A DEPENDENT prerequisite requirement is not satisfied, so this requirement does not count as ready.',
        requirement.id
      );
      results.push({
        requirementId: requirement.id,
        kind: requirement.kind,
        applicability,
        status: 'BLOCKED_BY_DEPENDENCY',
        creditedCoverage: 0,
        reasons: ['BLOCKED_BY_DEPENDENCY'],
      });
      continue;
    }

    creditedSum += credit;

    let status: RequirementCoverageStatus;
    if (credit >= 1) {
      status = 'COVERED';
      covered++;
    } else if (credit > 0) {
      status = 'PARTIALLY_COVERED';
      partiallyCovered++;
    } else {
      status = 'NOT_COVERED';
      notCovered++;
      addReason(
        verdict.reason ?? 'NOT_COVERED',
        REASON_MESSAGES[verdict.reason ?? 'NOT_COVERED'] ?? 'No qualifying mapping contributes coverage.',
        requirement.id
      );
    }

    results.push({
      requirementId: requirement.id,
      kind: requirement.kind,
      applicability,
      status,
      creditedCoverage: credit,
      contributingMappingId: verdict.mappingId,
      reasons: status === 'NOT_COVERED' ? [verdict.reason ?? 'NOT_COVERED'] : ['CREDITED'],
    });
  }

  const denominator = applicable;
  const readinessPercent =
    denominator === 0 ? 0 : Math.round((creditedSum / denominator) * 1000) / 10;

  const formula =
    denominator === 0
      ? 'No applicable requirements: readiness is not defined (0.0% displayed, denominator 0).'
      : `(sum of credited coverage ${Math.round(creditedSum * 100) / 100} ÷ ${denominator} applicable requirements) × 100 = ${readinessPercent}%`;

  return {
    frameworkCode: input.framework.code,
    frameworkVersion: input.framework.version,
    asOf: input.asOf,
    denominator,
    counts: {
      requirements: input.framework.requirements.length,
      applicable,
      notApplicable,
      notAssessed,
      covered,
      partiallyCovered,
      notCovered,
      blockedByDependency: blocked,
    },
    readinessPercent,
    formula,
    deductions: Array.from(reasonBuckets.values()).sort((a, b) => a.code.localeCompare(b.code)),
    requirements: results,
  };
}

const REASON_MESSAGES: Record<string, string> = {
  NO_DIRECT_MAPPING: 'No implementation has been mapped to this requirement.',
  NO_QUALIFYING_MAPPING: 'Mappings exist but none qualifies: each is unvalidated, stale, informational, or lacks valid evidence.',
  MAPPING_NOT_VALIDATED: 'The mapping has not been validated by a second authorised reviewer.',
  MAPPING_STALE: 'The framework version changed, so the mapping must be re-validated.',
  RELATED_IS_INFORMATIONAL: 'A Related mapping is informational and contributes no coverage.',
  DEPENDENT_GATES_ONLY: 'A Dependent relationship gates another requirement and does not satisfy this one.',
  IMPLEMENTATION_MISSING: 'The mapped implementation record does not exist.',
  IMPLEMENTATION_NOT_STARTED: 'The implementation has not started.',
  IMPLEMENTATION_PLANNED: 'The implementation is only planned.',
  IMPLEMENTATION_IN_PROGRESS: 'The implementation is in progress.',
  IMPLEMENTATION_UNDER_REMEDIATION: 'The implementation is under remediation.',
  EFFECTIVENESS_NOT_ASSESSED: 'Effectiveness has not been assessed.',
  EFFECTIVENESS_NEEDS_IMPROVEMENT: 'The assessment found the control needs improvement.',
  EFFECTIVENESS_INEFFECTIVE: 'The assessment found the control ineffective.',
  ASSESSOR_NOT_INDEPENDENT: 'The effectiveness assessor is the control owner, so the assessment is not independent.',
  NO_EVIDENCE_LINKED: 'No evidence is linked to this requirement mapping.',
  EVIDENCE_NOT_SUFFICIENT_HERE: 'The linked evidence was not judged sufficient for this requirement.',
  EVIDENCE_NOT_VALID: 'The linked evidence is not approved or has expired.',
  PARTIAL_WITHOUT_RESIDUAL_GAP: 'A Partial Alignment mapping must record the residual gap it does not cover.',
  PARTIAL_BAND_INVALID: 'A Partial Alignment mapping needs an attested coverage band of 25, 50 or 75.',
  PARTIAL_CREDIT_DISABLED: 'This framework policy does not allow partial credit.',
  RELATIONSHIP_NOT_APPLICABLE: 'The relationship is marked Not Applicable, so it contributes nothing.',
};

// ----------------------------------------------------------------------------
// Mapping governance: activation guard used by every write path.
// No mapping becomes VALIDATED without a second person, a rationale and, for
// partial alignment, a recorded residual gap.
// ----------------------------------------------------------------------------

export type MappingActivationErrorCode =
  | 'FOUR_EYES_REQUIRED'
  | 'RATIONALE_REQUIRED'
  | 'RELATED_HAS_NO_COVERAGE'
  | 'PARTIAL_REQUIRES_RESIDUAL_GAP'
  | 'PARTIAL_REQUIRES_BAND'
  | 'EQUIVALENT_BAND_INVALID'
  | 'APPROVER_UNKNOWN';

// `code`/`message` are declared on the success branch as optional-never so that
// callers can read them without a type assertion (this project compiles with
// strictNullChecks off, where narrowing on a boolean literal is unreliable).
export type MappingActivationResult =
  | { ok: true; code?: undefined; message?: undefined }
  | { ok: false; code: MappingActivationErrorCode; message: string };

export function validateMappingForActivation(
  mapping: Pick<
    Mapping,
    'relationship' | 'rationale' | 'proposerId' | 'approverId' | 'coverageBand' | 'residualGap'
  >
): MappingActivationResult {
  if (!mapping.rationale || mapping.rationale.trim().length < 10) {
    return {
      ok: false,
      code: 'RATIONALE_REQUIRED',
      message: 'A mapping needs a recorded rationale of at least 10 characters.',
    };
  }
  if (!mapping.approverId) {
    return {
      ok: false,
      code: 'APPROVER_UNKNOWN',
      message: 'A mapping can only be activated by a named approver.',
    };
  }
  if (mapping.approverId === mapping.proposerId) {
    return {
      ok: false,
      code: 'FOUR_EYES_REQUIRED',
      message: 'The proposer of a mapping cannot approve it; a second authorised reviewer is required.',
    };
  }
  if ((mapping.relationship === 'RELATED' || mapping.relationship === 'NOT_EQUIVALENT') && mapping.coverageBand !== undefined) {
    return {
      ok: false,
      code: 'RELATED_HAS_NO_COVERAGE',
      message: 'A Related or Not Equivalent mapping is informational and must not carry a coverage band.',
    };
  }
  if (mapping.relationship === 'PARTIAL_ALIGNMENT') {
    if (!mapping.residualGap || mapping.residualGap.trim().length < 10) {
      return {
        ok: false,
        code: 'PARTIAL_REQUIRES_RESIDUAL_GAP',
        message: 'A Partial Alignment mapping must record what it does not cover.',
      };
    }
    if (!isCoverageBand(mapping.coverageBand) || mapping.coverageBand === 100) {
      return {
        ok: false,
        code: 'PARTIAL_REQUIRES_BAND',
        message: 'A Partial Alignment mapping needs an attested band of 25, 50 or 75.',
      };
    }
  }
  if (
    mapping.relationship === 'EQUIVALENT' &&
    mapping.coverageBand !== undefined &&
    mapping.coverageBand !== 100
  ) {
    return {
      ok: false,
      code: 'EQUIVALENT_BAND_INVALID',
      message: 'An Equivalent mapping covers the whole requirement and cannot carry a partial band.',
    };
  }
  return { ok: true };
}
