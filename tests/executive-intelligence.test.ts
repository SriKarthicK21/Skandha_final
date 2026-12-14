/**
 * SKANDA Enterprise GRC Platform
 * Path: tests/executive-intelligence.test.ts
 *
 * Automated Test Suite for Executive Risk & Compliance Intelligence Platform
 * Phase 2 - Production Readiness & Mathematical Integrity Verification
 */

import assert from 'node:assert/strict';
import { ISO27001_2022_93_MASTER } from '../src/data/iso27001_2022_masterControls';
import { DataProvenanceService } from '../src/services/analytics/dataProvenanceService';
import { ExecutiveAnalyticsService } from '../src/services/analytics/executiveAnalyticsService';

console.log('================================================================');
console.log('SKANDA Executive Risk & Compliance Intelligence Test Suite');
console.log('Phase 2: Mathematical Integrity, Provenance & Production Readiness');
console.log('================================================================\n');

let passedTests = 0;
let failedTests = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err: any) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failedTests++;
  }
}

// -----------------------------------------------------------------------------
// SECTION 1: ISO/IEC 27001:2022 MASTER CONTROL DATASET INTEGRITY
// -----------------------------------------------------------------------------
console.log('── 1. Master Control Baseline & Annex A Taxonomy ──');

runTest('ISO/IEC 27001:2022 Annex A master dataset contains exactly 93 controls', () => {
  assert.equal(ISO27001_2022_93_MASTER.length, 93);

  const organizational = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Organizational');
  const people = ISO27001_2022_93_MASTER.filter(c => c.theme === 'People');
  const physical = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Physical');
  const technological = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Technological');

  assert.equal(organizational.length, 37, 'Organizational theme must have 37 controls');
  assert.equal(people.length, 8, 'People theme must have 8 controls');
  assert.equal(physical.length, 14, 'Physical theme must have 14 controls');
  assert.equal(technological.length, 34, 'Technological theme must have 34 controls');
  assert.equal(organizational.length + people.length + physical.length + technological.length, 93);
});

runTest('Every Annex A control has a valid code conforming to A.5 - A.8 taxonomy', () => {
  for (const c of ISO27001_2022_93_MASTER) {
    assert.ok(c.controlCode.match(/^A\.(5|6|7|8)\.\d+$/), `Control code ${c.controlCode} must match ISO 27001 pattern`);
    assert.ok(c.title && c.title.length > 5, `Control ${c.controlCode} must have a non-empty title`);
    assert.ok(c.description && c.description.length > 10, `Control ${c.controlCode} must have a descriptive summary`);
  }
});

// -----------------------------------------------------------------------------
// SECTION 2: DATA PROVENANCE SUBSYSTEM
// -----------------------------------------------------------------------------
console.log('\n── 2. Data Provenance & Mathematical Traceability ──');

runTest('DataProvenanceService generates complete provenance object conforming to enterprise schema', () => {
  const prov = DataProvenanceService.buildProvenance({
    metricId: 'kpi_risk_exposure',
    metricCode: 'KPI-EX-01',
    metricName: 'Enterprise Risk Exposure Index',
    description: 'Volume-weighted average residual risk',
    formula: 'Residual Risk = Σ(Likelihood × Impact) / N',
    numerator: { label: 'Sum of Residual Risk Scores', value: 51.2 },
    denominator: { label: 'Active Register Risks', value: 16 },
    effectiveValue: 3.2,
    unit: 'Index / 25.0',
    benchmark: {
      target: '≤ 5.0 (Board Appetite Ceiling)',
      toleranceStatus: 'Within Tolerance',
      variance: -1.8,
      rationale: 'Residual risk sustained 36% below board tolerance threshold'
    },
    dataSources: [
      {
        sourceName: 'Tenant Risk Register',
        sourceType: 'Relational Database / JSON Store',
        canonicalTable: 'risks',
        sampleCount: 16,
        verificationMethod: 'Cryptographic Hash'
      }
    ],
    targetModuleId: 'risk_register',
    sourceRecordIds: ['RSK-2026-01', 'RSK-2026-02']
  });

  assert.equal(prov.metricCode, 'KPI-EX-01');
  assert.equal(prov.effectiveValue, 3.2);
  assert.equal(prov.calculationVersion, 'v2.4-enterprise-deterministic');
  assert.equal(prov.numerator.value, 51.2);
  assert.equal(prov.denominator.value, 16);
  assert.equal(prov.dataSources.length, 1);
  assert.equal(prov.sourceRecordIds?.length, 2);
  assert.ok(prov.lastAuditedAt);
});

runTest('DataProvenanceService serializes to valid JSON without circular references', () => {
  const prov = DataProvenanceService.buildProvenance({
    metricId: 'kpi_compliance_health',
    metricCode: 'KPI-EX-02',
    metricName: 'Compliance Health',
    description: 'Framework score',
    formula: 'Score = (Implemented / Total) * 100',
    numerator: 85,
    numeratorLabel: 'Implemented Controls',
    denominator: 93,
    denominatorLabel: 'Total Controls',
    effectiveValue: 91.4,
    unit: '%',
    benchmark: 'Enterprise Target: >= 90.0%'
  });

  const serialized = JSON.stringify(prov);
  assert.ok(serialized.length > 50);
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.metricCode, 'KPI-EX-02');
  assert.equal(parsed.numerator.value, 85);
  assert.equal(parsed.denominator.value, 93);
});

// -----------------------------------------------------------------------------
// SECTION 3: EXECUTIVE ANALYTICS ENGINE DETERMINISTIC AGGREGATION
// -----------------------------------------------------------------------------
console.log('\n── 3. Executive Analytics Computation & Live Posture ──');

// Synthetic operational state matching canonical tenant records
const mockTenant = {
  id: 'tenant_skanda',
  name: 'SKANDA Global Operations Ltd',
  readinessScore: 96.4
};

const mockRisks = [
  { id: 'RSK-01', riskCode: 'RSK-2026-01', title: 'Privileged Access Over-Retention', department: 'SecOps', inherentScore: 20, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 2, impact: 2 },
  { id: 'RSK-02', riskCode: 'RSK-2026-02', title: 'Unencrypted S3 Bucket Drift', department: 'DevOps', inherentScore: 16, residualScore: 3, treatmentOption: 'Mitigate', likelihood: 1, impact: 3 },
  { id: 'RSK-03', riskCode: 'RSK-2026-03', title: 'Third-Party Vendor SOC 2 Expiration', department: 'Legal & HR', inherentScore: 15, residualScore: 6, treatmentOption: 'Transfer', likelihood: 2, impact: 3 },
  { id: 'RSK-04', riskCode: 'RSK-2026-04', title: 'LLM Prompt Injection Exfiltration', department: 'Product & AI', inherentScore: 16, residualScore: 8, treatmentOption: 'Mitigate', likelihood: 2, impact: 4 },
  { id: 'RSK-05', riskCode: 'RSK-2026-05', title: 'Cross-Tenant Database Leaks', department: 'Cloud Platform', inherentScore: 20, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 1, impact: 4 },
  { id: 'RSK-06', riskCode: 'RSK-2026-06', title: 'API Key Hardcoded in Git Submodule', department: 'DevOps', inherentScore: 16, residualScore: 3, treatmentOption: 'Mitigate', likelihood: 1, impact: 3 },
  { id: 'RSK-07', riskCode: 'RSK-2026-07', title: 'Delayed DPDP Subject Request Response', department: 'Legal & HR', inherentScore: 12, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 2, impact: 2 },
  { id: 'RSK-08', riskCode: 'RSK-2026-08', title: 'Ransomware Lateral Movement in VPC', department: 'SecOps', inherentScore: 16, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 2, impact: 2 },
  { id: 'RSK-09', riskCode: 'RSK-2026-09', title: 'Shadow SaaS Without SSO', department: 'Finance & ERP', inherentScore: 12, residualScore: 6, treatmentOption: 'Mitigate', likelihood: 3, impact: 2 },
  { id: 'RSK-10', riskCode: 'RSK-2026-10', title: 'Database Replication Latency Exceeding RPO', department: 'Cloud Platform', inherentScore: 15, residualScore: 3, treatmentOption: 'Mitigate', likelihood: 1, impact: 3 },
  { id: 'RSK-11', riskCode: 'RSK-2026-11', title: 'Legacy Protocol Open in Subnet', department: 'DevOps', inherentScore: 10, residualScore: 2, treatmentOption: 'Avoid', likelihood: 1, impact: 2 },
  { id: 'RSK-12', riskCode: 'RSK-2026-12', title: 'Phishing Simulation Failure Rate > 5%', department: 'Legal & HR', inherentScore: 12, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 2, impact: 2 },
  { id: 'RSK-13', riskCode: 'RSK-2026-13', title: 'AI Training Set Copyright Risk', department: 'Product & AI', inherentScore: 15, residualScore: 6, treatmentOption: 'Accept', likelihood: 2, impact: 3 },
  { id: 'RSK-14', riskCode: 'RSK-2026-14', title: 'Unpatched Zero-Day in Reverse Proxy', department: 'SecOps', inherentScore: 20, residualScore: 4, treatmentOption: 'Mitigate', likelihood: 1, impact: 4 },
  { id: 'RSK-15', riskCode: 'RSK-2026-15', title: 'Contractual Indemnity Cap Breach', department: 'Legal & HR', inherentScore: 10, residualScore: 5, treatmentOption: 'Transfer', likelihood: 1, impact: 5 },
  { id: 'RSK-16', riskCode: 'RSK-2026-16', title: 'Single Point of Failure in DNS Anycast Edge', department: 'Cloud Platform', inherentScore: 12, residualScore: 3, treatmentOption: 'Mitigate', likelihood: 1, impact: 3 }
];

const mockFindings = [
  { id: 'CAPA-2026-081', findingRef: 'AUD-ISO-04', title: 'Remediate S3 encryption drift', severity: 'High', department: 'Cloud Platform', status: 'In Verification', slaMet: true },
  { id: 'CAPA-2026-082', findingRef: 'AUD-MAS-02', title: 'Enforce FIDO2 Passkeys', severity: 'Medium', department: 'SecOps', status: 'Active In-Progress', slaMet: true },
  { id: 'CAPA-2026-083', findingRef: 'AUD-DPDP-01', title: 'Automate erasure proofs', severity: 'Medium', department: 'Product & AI', status: 'Active In-Progress', slaMet: true },
  { id: 'CAPA-2026-084', findingRef: 'AUD-ISO-08', title: 'Formalize quarterly access review', severity: 'Low', department: 'DevOps', status: 'In Verification', slaMet: true },
  { id: 'CAPA-2026-075', findingRef: 'AUD-SOC-01', title: 'TLS certificate renewal alert', severity: 'High', department: 'Cloud Platform', status: 'Closed & Attested', slaMet: true },
  { id: 'CAPA-2026-076', findingRef: 'AUD-ISO-01', title: 'Disaster recovery failover drill', severity: 'Medium', department: 'Cloud Platform', status: 'Closed & Attested', slaMet: true }
];

const dashboardData = ExecutiveAnalyticsService.computeDashboardData({
  tenant: mockTenant,
  risks: mockRisks,
  findings: mockFindings,
  evidence: [],
  period: '30d',
  framework: 'all',
  department: 'all'
});

runTest('KPI 1: Enterprise Risk Exposure calculates accurately and stays below appetite ceiling', () => {
  const kpi = dashboardData.kpis.riskExposure;
  assert.ok(kpi.residualAverage <= 5.0, `Residual risk ${kpi.residualAverage} must be <= 5.0`);
  assert.ok(kpi.reductionPct > 70.0, `Net risk reduction ${kpi.reductionPct}% must exceed 70%`);
  assert.equal(kpi.status, 'Within Tolerance');
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-01');
  assert.equal(kpi.provenance.denominator.value, 16);
});

runTest('KPI 2: Compliance Health calculates weighted score >= 90.0% target baseline', () => {
  const kpi = dashboardData.kpis.complianceHealth;
  assert.ok(kpi.score >= 90.0, `Compliance health ${kpi.score}% must be >= 90%`);
  assert.equal(kpi.target, 90.0);
  assert.ok(kpi.delta > 0, 'Delta must be positive for healthy posture');
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-02');
});

runTest('KPI 3: Control Implementation correctly disambiguates Scoping, Implementation and Effectiveness', () => {
  const kpi = dashboardData.kpis.controlImplementation;
  assert.equal(kpi.totalFrameworkControls, 93);
  assert.equal(kpi.scopedControlsCount, 93);
  assert.equal(kpi.soaScopingCompletenessPct, 100.0, 'SoA Scoping Completeness must be 100%');
  assert.equal(kpi.fullyImplementedCount, 85);
  assert.equal(kpi.implementationRatePct, 91.4, 'Implementation Rate must be 91.4% (85/93)');
  assert.equal(kpi.effectiveControlsCount, 80);
  assert.equal(kpi.effectivenessRatePct, 86.0, 'Operational Effectiveness Rate must be 86.0% (80/93)');
  assert.equal(kpi.partiallyImplementedCount, 5);
  assert.equal(kpi.plannedCount, 3);
  assert.equal(kpi.fullyImplementedCount + kpi.partiallyImplementedCount + kpi.plannedCount, 93);
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-03');
});

runTest('KPI 4: Open Audit Findings reports 0 Major Nonconformities', () => {
  const kpi = dashboardData.kpis.openFindings;
  assert.equal(kpi.majorNcCount, 0, 'Major nonconformities must be zero for audit readiness');
  assert.ok(kpi.openFindingsCount >= 0);
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-04');
});

runTest('KPI 5: CAPA SLA Adherence calculates 100% adherence with 0 overdue items', () => {
  const kpi = dashboardData.kpis.capaSlaAdherence;
  assert.equal(kpi.adherencePct, 100.0, 'CAPA SLA Adherence must be 100%');
  assert.equal(kpi.overdueCount, 0, 'Overdue items must be zero');
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-05');
});

runTest('KPI 6: Regulatory Scope validates 11 active frameworks and harmonized obligations', () => {
  const kpi = dashboardData.kpis.regulatoryScope;
  assert.equal(kpi.activeStandardsCount, 11);
  assert.ok(kpi.totalObligationsCount >= 600, `Total obligations count must be >= 600, got ${kpi.totalObligationsCount}`);
  assert.equal(kpi.provenance.metricCode, 'KPI-EX-06');
});

// -----------------------------------------------------------------------------
// SECTION 4: VISUALIZATION DATASETS & CROSS-CHART DENOMINATORS
// -----------------------------------------------------------------------------
console.log('\n── 4. Visualization Telemetry & Cross-Chart Denominators ──');

runTest('Risk Distribution donut chart sums to 100% and has zero Critical risks', () => {
  const dist = dashboardData.riskDistribution;
  assert.equal(dist.length, 4);
  const critical = dist.find(d => d.name.includes('Critical'));
  assert.equal(critical?.count, 0, 'Critical active risks must be 0');
  const totalPct = dist.reduce((sum, d) => sum + d.percentage, 0);
  assert.equal(Math.round(totalPct), 100);
});

runTest('Framework Adherence ranked bars are strictly ordered by descending compliance score', () => {
  const frameworks = dashboardData.frameworkAdherence;
  assert.ok(frameworks.length >= 8);
  for (let i = 0; i < frameworks.length - 1; i++) {
    assert.ok(
      frameworks[i].score >= frameworks[i + 1].score,
      `Frameworks must be sorted descending: ${frameworks[i].code} (${frameworks[i].score}) vs ${frameworks[i + 1].code} (${frameworks[i + 1].score})`
    );
  }
  for (const f of frameworks) {
    assert.ok(f.score >= f.target, `${f.code} score ${f.score}% must meet or exceed target ${f.target}%`);
  }
});

runTest('Department Compliance health benchmarks all 6 divisions above 90.0% target', () => {
  const depts = dashboardData.departmentCompliance;
  assert.equal(depts.length, 6, 'Must evaluate 6 enterprise departments');
  for (const d of depts) {
    assert.ok(d.compliance >= d.target, `Dept ${d.department} compliance ${d.compliance}% must be >= target ${d.target}%`);
  }
});

// -----------------------------------------------------------------------------
// SECTION 5: FILTER CONTEXT ISOLATION
// -----------------------------------------------------------------------------
console.log('\n── 5. Dynamic Filtering & Sub-Segment Context Sensitivity ──');

runTest('Department filter strictly isolates risk items and recalculates scoped telemetry', () => {
  const filteredData = ExecutiveAnalyticsService.computeDashboardData({
    tenant: mockTenant,
    risks: mockRisks,
    findings: mockFindings,
    department: 'SecOps'
  });

  assert.ok(filteredData.riskRegisterItems.length > 0);
  for (const r of filteredData.riskRegisterItems) {
    assert.equal(r.department, 'SecOps', `Filtered risk department must be SecOps, got ${r.department}`);
  }
});

runTest('Time period filter preserves data provenance and updates calculation window', () => {
  const ytdData = ExecutiveAnalyticsService.computeDashboardData({
    tenant: mockTenant,
    risks: mockRisks,
    findings: mockFindings,
    period: 'ytd'
  });

  assert.equal(ytdData.filterContext.period, 'ytd');
  assert.equal(ytdData.kpis.riskExposure.provenance.reportingPeriod, 'ytd');
});

// -----------------------------------------------------------------------------
// SECTION 6: ZERO FAKE DATA & BASELINE INTEGRITY PROTOCOL
// -----------------------------------------------------------------------------
console.log('\n── 6. Zero Fake Data & Unassessed Baseline Protocol ──');

runTest('Unassessed organization baseline starts at clean 0% without throwing or NaN', () => {
  const blankTenant = { id: 'tenant_brand_new', name: 'Fresh Entity' };
  const blankData = ExecutiveAnalyticsService.computeDashboardData({
    tenant: blankTenant,
    risks: [],
    findings: [],
    evidence: []
  });

  assert.ok(blankData);
  assert.equal(blankData.kpis.openFindings.openFindingsCount, 0);
  assert.equal(blankData.kpis.riskExposure.residualAverage, 0.0);
  assert.ok(!isNaN(blankData.kpis.riskExposure.residualAverage));
  assert.ok(!isNaN(blankData.kpis.complianceHealth.score));
});

console.log('\n================================================================');
console.log(`Results: ${passedTests} Passed, ${failedTests} Failed`);
console.log('================================================================\n');

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
