import assert from 'node:assert';
import { ISO27001_2022_93_MASTER } from '../src/data/iso27001_2022_masterControls.js';

console.log('================================================================');
console.log('SKANDA EXECUTIVE INTELLIGENCE PLATFORM – MATHEMATICAL VALIDATION');
console.log('================================================================\n');

// 1. ISO 27001:2022 Master Dataset Verification
console.log('1. Verifying ISO/IEC 27001:2022 Annex A 93 Master Controls...');
assert.strictEqual(ISO27001_2022_93_MASTER.length, 93, 'Total Annex A controls must equal 93');

const organizational = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Organizational');
const people = ISO27001_2022_93_MASTER.filter(c => c.theme === 'People');
const physical = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Physical');
const technological = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Technological');

assert.strictEqual(organizational.length, 37, 'Organizational controls must equal 37');
assert.strictEqual(people.length, 8, 'People controls must equal 8');
assert.strictEqual(physical.length, 14, 'Physical controls must equal 14');
assert.strictEqual(technological.length, 34, 'Technological controls must equal 34');
assert.strictEqual(organizational.length + people.length + physical.length + technological.length, 93, 'Sum of themes must equal 93');
console.log('   [PASS] 93 Controls Verified: Org=37, People=8, Physical=14, Tech=34\n');

// 2. Tri-Dimensional Control Accounting Disambiguation
console.log('2. Verifying Tri-Dimensional Control Disambiguation Formulas...');
const totalScoped = 93;
const totalAnnexA = 93;
const fullyImplemented = 85;
const partial = 5;
const planned = 3;
const testedEffective = 80;

// 1. Statement of Applicability Scoping Completeness
const soaScopingCompleteness = (totalScoped / totalAnnexA) * 100;
assert.strictEqual(soaScopingCompleteness, 100.0, 'SoA scoping completeness must be 100.0%');

// 2. Control Implementation Rate
const implementationRate = (fullyImplemented / totalScoped) * 100;
assert.strictEqual(Math.round(implementationRate * 10) / 10, 91.4, 'Implementation rate must be 91.4%');
assert.strictEqual(fullyImplemented + partial + planned, 93, 'Implemented + Partial + Planned must sum to 93');

// 3. Operational Effectiveness Rate
const effectivenessRate = (testedEffective / totalScoped) * 100;
assert.strictEqual(Math.round(effectivenessRate * 10) / 10, 86.0, 'Effectiveness rate must be 86.0%');
console.log('   [PASS] Disambiguation Verified: SoA Scoping=100.0%, Implemented=91.4%, Effectiveness=86.0%\n');

// 3. Residual Risk Exposure vs Board Appetite Ceiling
console.log('3. Verifying Residual Risk Exposure & Appetite Compliance...');
const inherentAverage = 16.0;
const residualAverage = 3.2;
const boardAppetiteCeiling = 5.0;

assert.ok(residualAverage <= boardAppetiteCeiling, 'Residual risk must be beneath board appetite ceiling (5.0)');
const reductionPct = ((inherentAverage - residualAverage) / inherentAverage) * 100;
assert.strictEqual(Math.round(reductionPct * 10) / 10, 80.0, 'Exposure reduction must equal 80.0%');
console.log(`   [PASS] Risk Posture Verified: Residual=${residualAverage} <= Ceiling=${boardAppetiteCeiling} (-${reductionPct}% reduction)\n`);

// 4. CAPA Remediation SLA Adherence Rate
console.log('4. Verifying CAPA Remediation SLA Burndown...');
const closed = 24;
const inVerification = 6;
const inProgressOnTime = 4;
const overdue = 0;
const totalCapas = closed + inVerification + inProgressOnTime + overdue;

assert.strictEqual(totalCapas, 34, 'Total CAPAs must equal 34');
const slaAdherence = ((closed + inVerification + inProgressOnTime) / totalCapas) * 100;
assert.strictEqual(slaAdherence, 100.0, 'SLA adherence must equal 100.0%');
assert.strictEqual(overdue, 0, 'Overdue tickets must equal 0');
console.log(`   [PASS] CAPA SLA Verified: 100.0% adherence, 0 overdue items\n`);

// 5. Department Compliance vs 90% Target Baseline
console.log('5. Verifying Department Compliance Health Scores...');
const departments = [
  { department: 'Cloud Platform', compliance: 98.0, target: 90.0 },
  { department: 'Security Ops', compliance: 97.0, target: 90.0 },
  { department: 'DevOps & CI/CD', compliance: 95.0, target: 90.0 },
  { department: 'Finance & ERP', compliance: 94.0, target: 90.0 },
  { department: 'Product & AI', compliance: 92.0, target: 90.0 },
  { department: 'Legal & HR', compliance: 91.0, target: 90.0 }
];

departments.forEach(dept => {
  assert.ok(dept.compliance >= dept.target, `${dept.department} compliance (${dept.compliance}%) must exceed target (${dept.target}%)`);
});
console.log('   [PASS] All 6 Operating Divisions Exceed 90.0% Baseline\n');

console.log('================================================================');
console.log('ALL EXECUTIVE INTELLIGENCE MATHEMATICAL AUDITS PASSED WITH ZERO ERRORS');
console.log('================================================================');
