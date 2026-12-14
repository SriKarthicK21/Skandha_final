/**
 * A-4 regression suite — seeded crosswalk content must not claim human validation.
 *
 * Before the fix, ISO 42001 and MAS crosswalk rules carried humanVerified: true,
 * named or role-titled reviewers, review dates and confidence percentages, and
 * the framework catalogue labelled SKANDA-authored edges as OFFICIAL_MAPPING.
 * No review record exists for any of them. MAP-AI-05 also cited ISO 42001
 * "A.5.1", which is not in SKANDA's own Annex A control list.
 */
import { ISO42001_CROSS_MAPPINGS } from '../../src/data/iso42001MasterData';
import { CROSS_FRAMEWORK_MAPPINGS } from '../../src/data/masRegulatoryMasterData';
import { MASTER_CROSS_FRAMEWORK_MAPPINGS } from '../../src/data/frameworkMasterCatalogData';
import { FULL_ISO42001_SOA_CONTROLS } from '../../src/data/iso42001ExtendedMasterData';
import { ISO27001_2022_93_MASTER } from '../../src/data/iso27001_2022_masterControls';
import { ComplianceProgramEngine } from '../../src/services/compliance/ComplianceProgramEngine';

let total = 0;
let passed = 0;
function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✓ PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

// CROSS_FRAMEWORK_MAPPINGS already spreads in the ISO 42001 rules; de-duplicate by id.
const rules = Array.from(new Map([...ISO42001_CROSS_MAPPINGS, ...CROSS_FRAMEWORK_MAPPINGS].map((r: any) => [r.id, r])).values());
const iso42001Ids = new Set(FULL_ISO42001_SOA_CONTROLS.map((c: any) => c.controlCode));
const iso27001Ids = new Set(ISO27001_2022_93_MASTER.map((c: any) => c.controlCode));

console.log('--- SUITE 1: CROSSWALK RULES (ISO 42001 + MAS) ---');
assert(rules.length === 17, 'Both seeded rule sets are loaded (12 MAS + 5 ISO 42001, unique)', `rules=${rules.length}`);
const claimed = rules.filter((r: any) => r.humanVerified === true);
assert(claimed.length === 0, 'No seeded rule claims human verification', claimed.map((r: any) => r.id).join(', '));
const named = rules.filter((r: any) => r.verifiedBy || r.verifiedDate);
assert(named.length === 0, 'No seeded rule names a reviewer or review date', named.map((r: any) => r.id).join(', '));
const scored = rules.filter((r: any) => typeof r.confidenceScore === 'number');
assert(scored.length === 0, 'No seeded rule carries an uncalibrated confidence percentage', scored.map((r: any) => r.id).join(', '));
assert(rules.every((r: any) => r.validationStatus === 'SEEDED_PENDING_VALIDATION'), 'Every seeded rule is marked SEEDED_PENDING_VALIDATION');

console.log('\n--- SUITE 2: CITATION INTEGRITY AGAINST SKANDA LIBRARIES ---');
const bad42001 = ISO42001_CROSS_MAPPINGS.filter((r: any) => !iso42001Ids.has(r.sourceRequirementCode));
assert(bad42001.length === 0, 'Every ISO 42001 source ID exists in the 42001 control list',
  bad42001.map((r: any) => `${r.id}:${r.sourceRequirementCode}`).join(', '));
const ai05 = ISO42001_CROSS_MAPPINGS.find((r: any) => r.id === 'MAP-AI-05') as any;
assert(ai05?.sourceRequirementCode === 'A.5.2', 'MAP-AI-05 cites A.5.2 (AI system impact assessment process)');
const isoTargets = rules.filter((r: any) => /27001/.test(r.targetFramework))
  .flatMap((r: any) => String(r.targetControlOrClauseCode).split('/').map((s: string) => ({ id: r.id, code: s.trim() })))
  .filter((t) => /^A\.\d+\.\d+$/.test(t.code));
const badIso = isoTargets.filter((t) => !iso27001Ids.has(t.code));
assert(isoTargets.length > 0 && badIso.length === 0, 'Every ISO 27001 Annex A target cited exists in the 27001 library',
  `checked=${isoTargets.length} missing=${badIso.map((t) => `${t.id}:${t.code}`).join(', ')}`);

console.log('\n--- SUITE 3: FRAMEWORK CATALOGUE EDGES ---');
const official = MASTER_CROSS_FRAMEWORK_MAPPINGS.filter((e: any) => e.provenance === 'OFFICIAL_MAPPING');
assert(official.length === 0, 'No catalogue edge claims an official publisher mapping without a source on record',
  official.map((e: any) => e.mappingId).join(', '));
assert(MASTER_CROSS_FRAMEWORK_MAPPINGS.every((e: any) => !e.verifiedBy && !e.verifiedAt && e.validationStatus === 'SEEDED_PENDING_VALIDATION'),
  'Every catalogue edge is pending validation with no named verifier');

console.log('\n--- SUITE 4: CONSUMERS DO NOT RE-INVENT CONFIDENCE ---');
const harmonized = ComplianceProgramEngine.harmonizeControls([{ id: 'c1', controlCode: 'A.5.1', implementationStatus: 'Implemented' } as any]);
const reqs = harmonized[0].mappedRequirements;
assert(reqs.length > 0 && reqs.every((m) => m.confidenceScore === null && m.validationStatus === 'SEEDED_PENDING_VALIDATION'),
  'Harmonised mappings report confidence as null and status as pending, not a default 95%', `mapped=${reqs.length}`);
const links = ComplianceProgramEngine.getEvidenceCrossFrameworkLinkages('EV-1', 'A.5.1');
assert(links.length > 0 && links.every((l) => l.confidence === null), 'Evidence linkages report confidence as null, not a default 94%');

console.log(`\nTOTAL SEEDED-ATTESTATION ASSERTIONS: ${total}`);
console.log(`PASSED: ${passed}`);
console.log(`FAILED: ${total - passed}`);
if (passed !== total) process.exit(1);
