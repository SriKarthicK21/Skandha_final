// ============================================================================
// SKANDA ENTERPRISE GRC: DUAL TERMINOLOGY TEST SUITE
// Path: tests/agx/terminology.test.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.1)
// ============================================================================

import { TerminologyService } from '../../src/services/terminology/TerminologyService';
import { TerminologyEntry } from '../../src/types/terminology';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[ASSERTION FAILED] ${message}`);
  }
}

function runSuite(): void {
  console.log('================================================================');
  console.log('SKANDA AGX-1: Dual Terminology & Normative Protection Test Suite');
  console.log('================================================================\n');

  const service = TerminologyService.getInstance();
  const entries = service.getAllEntries();

  // ─── 1. Content Pack Schema & Seed Vocabulary Integrity ───────────────
  console.log('── 1. Seed Vocabulary Integrity & Governance State ──');
  assert(entries.length === 10, `Expected exactly 10 seed term pairs, received ${entries.length}`);
  console.log('  ✓ Exactly 10 seed term pairs loaded');

  const requiredKeys = [
    'isms_scope',
    'asset_inventory',
    'risk_assessment',
    'risk_treatment',
    'statement_of_applicability',
    'control_implementation',
    'evidence_collection',
    'internal_audit',
    'nonconformity',
    'management_review'
  ];

  for (const k of requiredKeys) {
    const entry = service.getEntry(k);
    assert(!!entry, `Missing required seed term key: ${k}`);
    assert(entry!.reviewStatus === 'PENDING_REVIEW', `Entry ${k} must load as PENDING_REVIEW per Section 5.1.1`);
    assert(!!entry!.professionalTerm, `Entry ${k} missing professionalTerm`);
    assert(!!entry!.beginnerLabel, `Entry ${k} missing beginnerLabel`);
    assert(!!entry!.beginnerExplanation, `Entry ${k} missing beginnerExplanation`);
    assert(!!entry!.frameworkReference?.standard, `Entry ${k} missing frameworkReference standard`);
    assert(!!entry!.frameworkReference?.clauseOrControl, `Entry ${k} missing frameworkReference clause`);
  }
  console.log('  ✓ All 10 seed term pairs exist and have reviewStatus === PENDING_REVIEW');

  // ─── 2. Production Safety Rule (Section 5.1.3) ─────────────────────────
  console.log('\n── 2. Unreviewed Pairs Production Safety Invariant ──');
  // In production, unreviewed beginner phrasing MUST NOT be displayed
  const prodResolution = service.resolveTerm('statement_of_applicability', {
    environment: 'production',
    mode: 'BEGINNER_FIRST'
  });
  assert(
    prodResolution.primaryLabel === 'Statement of Applicability (SoA)',
    'In production, primaryLabel must strictly be professionalTerm for unreviewed pairs'
  );
  assert(
    prodResolution.secondaryLabel === '',
    'In production, secondaryLabel must be empty (beginner phrasing suppressed) for unreviewed pairs'
  );
  assert(prodResolution.isPendingReview === true, 'isPendingReview flag must be true');
  console.log('  ✓ In production, unreviewed beginner phrasing is suppressed and professional term is displayed');

  // In development / test, beginner phrasing may show with pending review marker
  const devResolution = service.resolveTerm('statement_of_applicability', {
    environment: 'development',
    mode: 'BEGINNER_FIRST'
  });
  assert(
    devResolution.primaryLabel === 'Checklist of security rules that apply to us (and why)',
    'In development, beginnerLabel is shown as primaryLabel in BEGINNER_FIRST mode'
  );
  assert(
    devResolution.secondaryLabel === '(Statement of Applicability (SoA))',
    'In development, secondaryLabel contains professionalTerm'
  );
  assert(devResolution.isPendingReview === true, 'isPendingReview marker is visible');
  console.log('  ✓ In development, beginner phrasing is shown with visible isPendingReview marker');

  // ─── 3. Preference Modes & Granular Overrides ─────────────────────────
  console.log('\n── 3. User Preference Modes & Independent Switching ──');
  const profModeResolution = service.resolveTerm('nonconformity', {
    environment: 'development',
    mode: 'PROFESSIONAL_FIRST'
  });
  assert(
    profModeResolution.primaryLabel === 'Nonconformity and Corrective Action',
    'In PROFESSIONAL_FIRST mode, primaryLabel is professionalTerm'
  );
  assert(
    profModeResolution.secondaryLabel === 'A gap in fulfilling a requirement, and our permanent fix',
    'In PROFESSIONAL_FIRST mode, secondaryLabel is beginnerLabel'
  );
  console.log('  ✓ PROFESSIONAL_FIRST mode renders professional term as primary');

  // Test mode defaulting from Navigator
  const defaultBeginner = service.getUserPreference('BEGINNER');
  assert(defaultBeginner.displayMode === 'BEGINNER_FIRST', 'Navigator BEGINNER mode defaults to BEGINNER_FIRST');

  const defaultProf = service.getUserPreference('PROFESSIONAL');
  assert(defaultProf.displayMode === 'PROFESSIONAL_FIRST', 'Navigator PROFESSIONAL mode defaults to PROFESSIONAL_FIRST');
  console.log('  ✓ Preference defaults cleanly from Navigator experience modes');

  // ─── 4. Bidirectional Search Integration ──────────────────────────────
  console.log('\n── 4. Bidirectional Terminology Search ──');
  // Searching professional term
  const searchProf = service.searchTerms('Applicability');
  assert(searchProf.some(e => e.key === 'statement_of_applicability'), 'Search for "Applicability" must match SoA');

  // Searching beginner wording
  const searchBegin = service.searchTerms('security plan covers');
  assert(searchBegin.some(e => e.key === 'isms_scope'), 'Search for "security plan covers" must match isms_scope');

  // Searching searchTokens
  const searchToken = service.searchTerms('capa');
  assert(searchToken.some(e => e.key === 'nonconformity'), 'Search for "capa" token must match nonconformity');
  console.log('  ✓ Search matches professional terms, beginner phrases, and semantic tokens');

  // ─── 5. Normative Content Protection Invariant (Section 5.1.5) ────────
  console.log('\n── 5. Normative Content Protection Invariant ──');
  const syntheticStandardClause = {
    clause: 'ISO/IEC 27001:2022 Clause 6.1.3',
    requirementText: 'The organization shall define and apply an information security risk treatment process.'
  };

  const protectedClause = service.protectNormativeCatalogueContent(syntheticStandardClause);

  assert(
    protectedClause.clause === syntheticStandardClause.clause,
    'Clause reference must remain 100% immutable'
  );
  assert(
    protectedClause.requirementText === syntheticStandardClause.requirementText,
    'Requirement text must not be altered by terminology translation'
  );
  assert(Object.isFrozen(protectedClause), 'Protected catalogue object must be frozen');
  console.log('  ✓ Normative standard requirements are strictly protected and immutable');

  console.log('\n================================================================');
  console.log('Results: All Terminology & Normative Protection Assertions Passed');
  console.log('================================================================\n');
}

runSuite();
