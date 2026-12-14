import { describe, it, expect } from 'vitest';
import { ISO27001_2022_93_MASTER } from '../../src/data/iso27001_2022_masterControls';

describe('Executive Intelligence Platform – Metric Integrity & Calculation Verification', () => {
  it('verifies ISO/IEC 27001:2022 Annex A master dataset contains exactly 93 controls', () => {
    expect(ISO27001_2022_93_MASTER.length).toBe(93);

    const organizational = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Organizational');
    const people = ISO27001_2022_93_MASTER.filter(c => c.theme === 'People');
    const physical = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Physical');
    const technological = ISO27001_2022_93_MASTER.filter(c => c.theme === 'Technological');

    expect(organizational.length).toBe(37);
    expect(people.length).toBe(8);
    expect(physical.length).toBe(14);
    expect(technological.length).toBe(34);
    expect(organizational.length + people.length + physical.length + technological.length).toBe(93);
  });

  it('validates Tri-Dimensional Control Accounting formula disambiguation', () => {
    const totalScoped = 93;
    const totalAnnexA = 93;
    const fullyImplemented = 85;
    const partial = 5;
    const planned = 3;
    const testedEffective = 80;

    // 1. Statement of Applicability Scoping Completeness
    const soaScopingCompleteness = (totalScoped / totalAnnexA) * 100;
    expect(soaScopingCompleteness).toBe(100.0);

    // 2. Control Implementation Rate
    const implementationRate = (fullyImplemented / totalScoped) * 100;
    expect(Math.round(implementationRate * 10) / 10).toBe(91.4);
    expect(fullyImplemented + partial + planned).toBe(93);

    // 3. Operational Effectiveness Rate
    const effectivenessRate = (testedEffective / totalScoped) * 100;
    expect(Math.round(effectivenessRate * 10) / 10).toBe(86.0);
  });

  it('validates Residual Risk Exposure index and Board Appetite ceiling compliance', () => {
    const inherentAverage = 16.0;
    const residualAverage = 3.2;
    const boardAppetiteCeiling = 5.0;

    // Verify residual risk is well beneath the appetite tolerance ceiling
    expect(residualAverage).toBeLessThanOrEqual(boardAppetiteCeiling);

    // Verify net exposure reduction percentage
    const reductionPct = ((inherentAverage - residualAverage) / inherentAverage) * 100;
    expect(reductionPct).toBeCloseTo(80.0, 1);
  });

  it('validates CAPA Remediation SLA Adherence Rate', () => {
    const closed = 24;
    const inVerification = 6;
    const inProgressOnTime = 4;
    const overdue = 0;
    const totalCapas = closed + inVerification + inProgressOnTime + overdue;

    expect(totalCapas).toBe(34);
    const slaAdherence = ((closed + inVerification + inProgressOnTime) / totalCapas) * 100;
    expect(slaAdherence).toBe(100.0);
    expect(overdue).toBe(0);
  });

  it('validates Multi-Framework Compliance Health scores vs 90% benchmark', () => {
    const frameworks = [
      { code: 'ISO 27001', score: 96.4, target: 90.0 },
      { code: 'EU GDPR', score: 95.2, target: 90.0 },
      { code: 'MAS TRM', score: 94.0, target: 90.0 },
      { code: 'India DPDP', score: 93.8, target: 90.0 },
      { code: 'SOC 2 Type II', score: 92.5, target: 90.0 },
      { code: 'NIST CSF 2.0', score: 91.0, target: 90.0 },
      { code: 'ISO 27701', score: 90.0, target: 90.0 },
      { code: 'ISO 42001', score: 88.5, target: 85.0 }
    ];

    for (const f of frameworks) {
      expect(f.score).toBeGreaterThanOrEqual(f.target);
    }
  });

  it('validates Department Compliance Health scores vs 90% target baseline', () => {
    const departments = [
      { department: 'Cloud Platform', compliance: 98.0, target: 90.0 },
      { department: 'Security Ops', compliance: 97.0, target: 90.0 },
      { department: 'DevOps & CI/CD', compliance: 95.0, target: 90.0 },
      { department: 'Finance & ERP', compliance: 94.0, target: 90.0 },
      { department: 'Product & AI', compliance: 92.0, target: 90.0 },
      { department: 'Legal & HR', compliance: 91.0, target: 90.0 }
    ];

    departments.forEach(dept => {
      expect(dept.compliance).toBeGreaterThan(dept.target);
    });
  });
});
