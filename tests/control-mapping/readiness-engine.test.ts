/**
 * Control Mapping Engine — oracle and property tests for the readiness engine.
 *
 * Every expected number below is hand-computed in the fixture comment, not
 * copied from the engine's output. Synthetic data only.
 */
import {
  computeFrameworkReadiness,
  detectDependencyCycles,
  isValidNotApplicable,
  validateMappingForActivation,
} from '../../server/services/controlMapping/readinessEngine';
import type {
  ApplicabilityDecision,
  Evidence,
  FrameworkVersion,
  Implementation,
  Mapping,
  ReadinessInput,
} from '../../server/services/controlMapping/types';

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`\u2713 PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`\u2717 FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

const AS_OF = '2026-11-16T00:00:00.000Z';

const FW_A: FrameworkVersion = {
  code: 'TEST_FW_A',
  version: '2026.1',
  requirements: [
    { id: 'A-1', kind: 'CONTROL', title: 'Requirement one' },
    { id: 'A-2', kind: 'CONTROL', title: 'Requirement two' },
    { id: 'A-3', kind: 'CONTROL', title: 'Requirement three' },
    { id: 'A-4', kind: 'MANAGEMENT_SYSTEM_REQUIREMENT', title: 'Requirement four' },
    { id: 'A-5', kind: 'CONTROL', title: 'Requirement five' },
    { id: 'A-6', kind: 'CONTROL', title: 'Requirement six' },
  ],
};

const IMPL_OK: Implementation = {
  id: 'IMPL-1',
  controlId: 'CTRL-1',
  status: 'IMPLEMENTED',
  effectiveness: 'EFFECTIVE',
  ownerId: 'user-owner',
  assessedBy: 'user-assessor',
};

const EVIDENCE_APPROVED: Evidence = {
  id: 'EV-1',
  status: 'APPROVED',
  validFrom: '2026-01-01T00:00:00.000Z',
  validUntil: '2027-01-01T00:00:00.000Z',
  approvedBy: 'user-auditor',
};

function mapping(overrides: Partial<Mapping> & Pick<Mapping, 'id' | 'requirementId'>): Mapping {
  return {
    implementationId: 'IMPL-1',
    relationship: 'EQUIVALENT',
    validationStatus: 'VALIDATED',
    rationale: 'Reviewed against the implementation scope.',
    proposerId: 'user-proposer',
    approverId: 'user-approver',
    approvedAt: '2026-02-01T00:00:00.000Z',
    evidenceIds: ['EV-1'],
    evidenceSufficient: true,
    ...overrides,
  };
}

/**
 * ORACLE FIXTURE 1 (hand-computed)
 *   A-1 EQUIVALENT validated, evidence valid .......... credit 1
 *   A-2 PARTIAL 50 with residual gap ................... credit 0.5
 *   A-3 Not Applicable, governed ....................... excluded from denominator
 *   A-4 applicability not assessed ..................... in denominator, credit 0
 *   A-5 mapping PROPOSED (not yet validated) ........... credit 0
 *   A-6 RELATED, validated ............................. credit 0
 *   denominator = 6 - 1 (validated N/A) = 5
 *   credited    = 1 + 0.5 = 1.5
 *   readiness   = 1.5 / 5 * 100 = 30.0
 */
const APPLICABILITY_1: ApplicabilityDecision[] = [
  { requirementId: 'A-1', status: 'APPLICABLE' },
  { requirementId: 'A-2', status: 'APPLICABLE' },
  {
    requirementId: 'A-3',
    status: 'NOT_APPLICABLE',
    justification: 'No cardholder data is stored, processed or transmitted.',
    proposedBy: 'user-proposer',
    approvedBy: 'user-grc-manager',
    approvedAt: '2026-02-01T00:00:00.000Z',
    reviewDate: '2027-02-01T00:00:00.000Z',
  },
  { requirementId: 'A-5', status: 'APPLICABLE' },
  { requirementId: 'A-6', status: 'APPLICABLE' },
];

const MAPPINGS_1: Mapping[] = [
  mapping({ id: 'M-1', requirementId: 'A-1' }),
  mapping({
    id: 'M-2',
    requirementId: 'A-2',
    relationship: 'PARTIAL_ALIGNMENT',
    coverageBand: 50,
    residualGap: 'Does not cover the quarterly access recertification evidence.',
  }),
  mapping({ id: 'M-5', requirementId: 'A-5', validationStatus: 'PROPOSED', approverId: undefined }),
  mapping({ id: 'M-6', requirementId: 'A-6', relationship: 'RELATED', coverageBand: undefined }),
];

function input1(overrides: Partial<ReadinessInput> = {}): ReadinessInput {
  return {
    framework: FW_A,
    asOf: AS_OF,
    applicability: APPLICABILITY_1,
    implementations: [IMPL_OK],
    mappings: MAPPINGS_1,
    evidence: [EVIDENCE_APPROVED],
    ...overrides,
  };
}

function run() {
  console.log('\n--- SUITE 1: ORACLE FIXTURE (HAND-COMPUTED) ---');
  {
    const result = computeFrameworkReadiness(input1());
    assert(result.denominator === 5, 'Denominator excludes only the validated Not-Applicable item', `denominator=${result.denominator}`);
    assert(result.counts.covered === 1, 'One requirement fully covered', `covered=${result.counts.covered}`);
    assert(result.counts.partiallyCovered === 1, 'One requirement partially covered', `partial=${result.counts.partiallyCovered}`);
    assert(result.counts.notCovered === 3, 'Three requirements not covered (A-4 unassessed, A-5 unvalidated, A-6 related)', `notCovered=${result.counts.notCovered}`);
    assert(result.counts.notAssessed === 1, 'The unassessed requirement is counted separately', `notAssessed=${result.counts.notAssessed}`);
    assert(result.readinessPercent === 30, 'Readiness is 30.0% (1.5 / 5)', `readiness=${result.readinessPercent} formula=${result.formula}`);
    assert(
      result.formula.includes('5') && result.formula.includes('30'),
      'The formula is human-readable and repeats the arithmetic',
      result.formula
    );
  }

  console.log('\n--- SUITE 2: RELATIONSHIP SEMANTICS ---');
  {
    const onlyRelated = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-6', kind: 'CONTROL', title: 'six' }] },
        applicability: [{ requirementId: 'A-6', status: 'APPLICABLE' }],
        mappings: [mapping({ id: 'M-6', requirementId: 'A-6', relationship: 'RELATED', coverageBand: undefined })],
      })
    );
    assert(onlyRelated.readinessPercent === 0, 'A Related mapping contributes zero coverage', `readiness=${onlyRelated.readinessPercent}`);
  }
  {
    const partialNoGap = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-2', kind: 'CONTROL', title: 'two' }] },
        applicability: [{ requirementId: 'A-2', status: 'APPLICABLE' }],
        mappings: [
          mapping({ id: 'M-2', requirementId: 'A-2', relationship: 'PARTIAL_ALIGNMENT', coverageBand: 50, residualGap: undefined }),
        ],
      })
    );
    assert(partialNoGap.readinessPercent === 0, 'Partial Alignment without a residual gap is not credited', `readiness=${partialNoGap.readinessPercent}`);
    assert(
      partialNoGap.deductions.some((d) => d.code === 'PARTIAL_WITHOUT_RESIDUAL_GAP'),
      'The deduction names the missing residual gap',
      partialNoGap.deductions.map((d) => d.code).join(',')
    );
  }
  {
    const dependent = computeFrameworkReadiness(
      input1({
        framework: {
          code: 'F',
          version: '1',
          requirements: [
            { id: 'A-1', kind: 'CONTROL', title: 'one' },
            { id: 'A-2', kind: 'CONTROL', title: 'two' },
          ],
        },
        applicability: [
          { requirementId: 'A-1', status: 'APPLICABLE' },
          { requirementId: 'A-2', status: 'APPLICABLE' },
        ],
        mappings: [
          mapping({ id: 'M-1', requirementId: 'A-1', validationStatus: 'REJECTED' }),
          mapping({ id: 'M-2', requirementId: 'A-2', relationship: 'DEPENDENT', dependsOnRequirementId: 'A-1' }),
        ],
      })
    );
    assert(dependent.readinessPercent === 0, 'A Dependent relationship never satisfies a requirement', `readiness=${dependent.readinessPercent}`);
    assert(
      dependent.requirements.find((r) => r.requirementId === 'A-2')?.status === 'BLOCKED_BY_DEPENDENCY',
      'The dependent requirement is reported as blocked, not covered'
    );
  }

  console.log('\n--- SUITE 3: EVIDENCE GATES ---');
  {
    const expired = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-1', kind: 'CONTROL', title: 'one' }] },
        applicability: [{ requirementId: 'A-1', status: 'APPLICABLE' }],
        mappings: [mapping({ id: 'M-1', requirementId: 'A-1' })],
        evidence: [{ id: 'EV-1', status: 'APPROVED', validUntil: '2026-06-01T00:00:00.000Z', approvedBy: 'user-auditor' }],
      })
    );
    assert(expired.readinessPercent === 0, 'Expired evidence withdraws coverage immediately', `readiness=${expired.readinessPercent}`);
    assert(
      expired.deductions.some((d) => d.code === 'EVIDENCE_NOT_VALID'),
      'The deduction names invalid evidence'
    );
  }
  {
    const notSufficientHere = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-1', kind: 'CONTROL', title: 'one' }] },
        applicability: [{ requirementId: 'A-1', status: 'APPLICABLE' }],
        mappings: [mapping({ id: 'M-1', requirementId: 'A-1', evidenceSufficient: false })],
      })
    );
    assert(
      notSufficientHere.readinessPercent === 0,
      'Evidence reuse does not imply sufficiency for another requirement link',
      `readiness=${notSufficientHere.readinessPercent}`
    );
  }

  console.log('\n--- SUITE 4: APPLICABILITY AND INDEPENDENCE ---');
  {
    const ungoverned = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-3', kind: 'CONTROL', title: 'three' }] },
        applicability: [{ requirementId: 'A-3', status: 'NOT_APPLICABLE', justification: 'Not relevant to us at all.' }],
        mappings: [],
      })
    );
    assert(ungoverned.denominator === 1, 'An ungoverned Not-Applicable claim is not excluded from the denominator', `denominator=${ungoverned.denominator}`);
    assert(
      ungoverned.deductions.some((d) => d.code === 'NA_DECISION_UNGOVERNED'),
      'The ungoverned N/A is surfaced as a deduction'
    );
    assert(!isValidNotApplicable({ requirementId: 'A-3', status: 'NOT_APPLICABLE', justification: 'x'.repeat(20), proposedBy: 'u1', approvedBy: 'u1', reviewDate: '2027-01-01' }), 'Self-approved N/A is invalid');
  }
  {
    const selfAssessed = computeFrameworkReadiness(
      input1({
        framework: { code: 'F', version: '1', requirements: [{ id: 'A-1', kind: 'CONTROL', title: 'one' }] },
        applicability: [{ requirementId: 'A-1', status: 'APPLICABLE' }],
        mappings: [mapping({ id: 'M-1', requirementId: 'A-1' })],
        implementations: [{ ...IMPL_OK, assessedBy: IMPL_OK.ownerId }],
      })
    );
    assert(selfAssessed.readinessPercent === 0, 'A control owner assessing their own effectiveness is not credited', `readiness=${selfAssessed.readinessPercent}`);
    assert(selfAssessed.deductions.some((d) => d.code === 'ASSESSOR_NOT_INDEPENDENT'), 'The deduction names the independence failure');
  }

  console.log('\n--- SUITE 5: SHARED IMPLEMENTATION, PER-FRAMEWORK READINESS ---');
  {
    // One implementation and one evidence item support two framework requirements.
    const fwA = computeFrameworkReadiness(
      input1({
        framework: {
          code: 'FW_A',
          version: '1',
          requirements: [
            { id: 'A-1', kind: 'CONTROL', title: 'one' },
            { id: 'A-2', kind: 'CONTROL', title: 'two' },
          ],
        },
        applicability: [
          { requirementId: 'A-1', status: 'APPLICABLE' },
          { requirementId: 'A-2', status: 'APPLICABLE' },
        ],
        mappings: [
          mapping({ id: 'M-1', requirementId: 'A-1' }),
          mapping({ id: 'M-2', requirementId: 'A-2' }),
        ],
      })
    );
    const fwB = computeFrameworkReadiness(
      input1({
        framework: {
          code: 'FW_B',
          version: '1',
          requirements: [
            { id: 'B-1', kind: 'CRITERION', title: 'b one' },
            { id: 'B-2', kind: 'CRITERION', title: 'b two' },
          ],
        },
        applicability: [
          { requirementId: 'B-1', status: 'APPLICABLE' },
          { requirementId: 'B-2', status: 'APPLICABLE' },
        ],
        mappings: [mapping({ id: 'M-B1', requirementId: 'B-1' })],
      })
    );
    assert(fwA.readinessPercent === 100, 'Framework A is fully ready through the shared implementation', `readiness=${fwA.readinessPercent}`);
    assert(
      fwB.readinessPercent === 50,
      'Framework B is only 50% ready: one implementation does not auto-satisfy an unmapped requirement',
      `readiness=${fwB.readinessPercent}`
    );
  }

  console.log('\n--- SUITE 6: CYCLES AND TRANSITIVITY ---');
  {
    const cyclic = detectDependencyCycles([
      mapping({ id: 'D-1', requirementId: 'A-1', relationship: 'DEPENDENT', dependsOnRequirementId: 'A-2' }),
      mapping({ id: 'D-2', requirementId: 'A-2', relationship: 'DEPENDENT', dependsOnRequirementId: 'A-1' }),
    ]);
    assert(cyclic.length === 1, 'A dependency cycle is detected and reported', `cycles=${cyclic.length}`);
    const acyclic = detectDependencyCycles([
      mapping({ id: 'D-1', requirementId: 'A-1', relationship: 'DEPENDENT', dependsOnRequirementId: 'A-2' }),
      mapping({ id: 'D-2', requirementId: 'A-2', relationship: 'DEPENDENT', dependsOnRequirementId: 'A-3' }),
    ]);
    assert(acyclic.length === 0, 'A linear dependency chain is not reported as a cycle');
  }

  console.log('\n--- SUITE 7: MAPPING ACTIVATION GOVERNANCE ---');
  {
    const selfApproval = validateMappingForActivation({
      relationship: 'EQUIVALENT',
      rationale: 'Looks equivalent across standards.',
      proposerId: 'same-user',
      approverId: 'same-user',
    });
    assert(!selfApproval.ok && selfApproval.code === 'FOUR_EYES_REQUIRED', 'The proposer cannot approve their own mapping');

    const noRationale = validateMappingForActivation({
      relationship: 'EQUIVALENT',
      rationale: 'short',
      proposerId: 'u1',
      approverId: 'u2',
    });
    assert(!noRationale.ok && noRationale.code === 'RATIONALE_REQUIRED', 'A mapping needs a substantive rationale');

    const relatedWithBand = validateMappingForActivation({
      relationship: 'RELATED',
      rationale: 'Related topic only, shared vocabulary.',
      proposerId: 'u1',
      approverId: 'u2',
      coverageBand: 25,
    });
    assert(!relatedWithBand.ok && relatedWithBand.code === 'RELATED_HAS_NO_COVERAGE', 'A Related mapping cannot carry coverage');

    const partialNoGap = validateMappingForActivation({
      relationship: 'PARTIAL_ALIGNMENT',
      rationale: 'Covers the policy element but not the technical test.',
      proposerId: 'u1',
      approverId: 'u2',
      coverageBand: 50,
    });
    assert(!partialNoGap.ok && partialNoGap.code === 'PARTIAL_REQUIRES_RESIDUAL_GAP', 'Partial alignment requires a residual gap');

    const goodPartial = validateMappingForActivation({
      relationship: 'PARTIAL_ALIGNMENT',
      rationale: 'Covers the policy element but not the technical test.',
      proposerId: 'u1',
      approverId: 'u2',
      coverageBand: 50,
      residualGap: 'Independent penetration test evidence is not covered here.',
    });
    assert(goodPartial.ok, 'A governed partial mapping is accepted');
  }

  console.log('\n--- SUITE 8: PROPERTIES (SEEDED, REPRODUCIBLE) ---');
  {
    const rand = (() => {
      let seed = 42;
      return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
    })();

    let boundsHeld = true;
    let monotonicHeld = true;
    let noDoubleCountHeld = true;

    for (let iteration = 0; iteration < 200; iteration++) {
      const reqCount = 1 + Math.floor(rand() * 8);
      const reqs = Array.from({ length: reqCount }, (_, i) => ({ id: `R-${i}`, kind: 'CONTROL' as const, title: `r${i}` }));
      const applicability: ApplicabilityDecision[] = reqs
        .map((r) => ({
          requirementId: r.id,
          status: (rand() < 0.15 ? 'NOT_ASSESSED' : rand() < 0.85 ? 'APPLICABLE' : 'NOT_APPLICABLE') as any,
          justification: 'Mandated by a documented scope decision.',
          proposedBy: 'u1',
          approvedBy: 'u2',
          reviewDate: '2027-01-01',
        }));
      const mappings: Mapping[] = reqs
        .filter(() => rand() < 0.7)
        .map((r, i) =>
          mapping({
            id: `M-${iteration}-${i}`,
            requirementId: r.id,
            validationStatus: (rand() < 0.6 ? 'VALIDATED' : 'PROPOSED') as any,
            relationship: (rand() < 0.7 ? 'EQUIVALENT' : 'PARTIAL_ALIGNMENT') as any,
            coverageBand: rand() < 0.5 ? 50 : 75,
            residualGap: 'Not covered: continuous monitoring evidence.',
          })
        );

      const result = computeFrameworkReadiness({
        framework: { code: 'P', version: '1', requirements: reqs },
        asOf: AS_OF,
        applicability,
        implementations: [IMPL_OK],
        mappings,
        evidence: [EVIDENCE_APPROVED],
      });

      if (!(result.readinessPercent >= 0 && result.readinessPercent <= 100)) boundsHeld = false;
      if (result.counts.covered + result.counts.partiallyCovered > result.denominator + 1) boundsHeld = false;
      if (result.requirements.some((r) => r.creditedCoverage > 1)) noDoubleCountHeld = false;

      const fewer = mappings.slice(0, Math.max(0, mappings.length - 1));
      const reduced = computeFrameworkReadiness({
        framework: { code: 'P', version: '1', requirements: reqs },
        asOf: AS_OF,
        applicability,
        implementations: [IMPL_OK],
        mappings: fewer,
        evidence: [EVIDENCE_APPROVED],
      });
      if (reduced.readinessPercent > result.readinessPercent) monotonicHeld = false;
    }

    assert(boundsHeld, 'Readiness always stays within 0..100 across 200 seeded fixtures');
    assert(noDoubleCountHeld, 'No requirement is credited more than once');
    assert(monotonicHeld, 'Removing a mapping never increases readiness (200 comparisons)');
  }

  console.log(`\nTOTAL CONTROL-MAPPING ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
}

run();
