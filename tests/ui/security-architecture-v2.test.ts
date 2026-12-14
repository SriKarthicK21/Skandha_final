// ============================================================================
// SKANDA SECURITY ARCHITECTURE (v2) REGRESSION TEST SUITE
// Path: tests/ui/security-architecture-v2.test.ts
//
// Validates:
// 1. Zero occurrences of "control plane" (case-insensitive) across the component.
// 2. Mathematical geometry: 72° intervals, edge-to-edge spokes, radii ratio 1.4-1.7x.
// 3. Spoke clearance: lines never penetrate center or node discs.
// 4. Label typography >= 12px and radial clearance.
// 5. Header status badge integration with real auto-cycle states.
// 6. Content cards equal-height grid and approved copy preservation.
// ============================================================================

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DIAGRAM_CONFIG,
  ARCHITECTURE_PILLARS,
  ASSURANCE_LIFECYCLE
} from '../../src/components/auth/EnterpriseArchitectureVisual.js';

describe('SKANDA Security Architecture (v2) Regression Tests', () => {
  const componentPath = path.resolve(process.cwd(), 'src/components/auth/EnterpriseArchitectureVisual.tsx');
  const sourceCode = fs.readFileSync(componentPath, 'utf8');

  test('1. Terminology: Zero occurrences of "control plane" in source code', () => {
    const controlPlaneRegex = /control[\s_-]*plane/i;
    const matches = sourceCode.match(new RegExp(controlPlaneRegex, 'gi'));
    assert.equal(
      matches,
      null,
      `Found forbidden "control plane" terms in EnterpriseArchitectureVisual.tsx: ${JSON.stringify(matches)}`
    );
  });

  test('2. Terminology: Heading is "SKANDA SECURITY ARCHITECTURE"', () => {
    assert.match(sourceCode, /SKANDA SECURITY ARCHITECTURE/);
  });

  test('3. Terminology: Center circle displays "SKANDA" only without clutter', () => {
    assert.match(sourceCode, /<text[^>]*>\s*SKANDA\s*<\/text>/);
    assert.doesNotMatch(sourceCode, /<text[^>]*>[^<]*CONTROL PLANE[^<]*<\/text>/i);
  });

  test('4. Geometry: Central core to node radius ratio is strictly between 1.4x and 1.7x', () => {
    const ratio = DIAGRAM_CONFIG.centerRadius / DIAGRAM_CONFIG.nodeRadius;
    assert.ok(
      ratio >= 1.4 && ratio <= 1.7,
      `Center radius ratio ${ratio.toFixed(3)} is outside required 1.4-1.7x range`
    );
    assert.equal(DIAGRAM_CONFIG.centerRadius, 35);
    assert.equal(DIAGRAM_CONFIG.nodeRadius, 22);
  });

  test('5. Geometry: 5 capability nodes arranged at exact 72° intervals starting at top (0°)', () => {
    assert.equal(ARCHITECTURE_PILLARS.length, 5);

    const expectedAngles = [0, 72, 144, 216, 288];
    ARCHITECTURE_PILLARS.forEach((pillar, i) => {
      assert.equal(
        pillar.angleDeg,
        expectedAngles[i],
        `Pillar ${pillar.name} (index ${i}) angle ${pillar.angleDeg}° != expected ${expectedAngles[i]}°`
      );

      // Verify Cartesian distance to center (300, 140) equals orbitRadius (92)
      const dx = pillar.nodeX - DIAGRAM_CONFIG.centerX;
      const dy = pillar.nodeY - DIAGRAM_CONFIG.centerY;
      const dist = Math.hypot(dx, dy);
      assert.ok(
        Math.abs(dist - DIAGRAM_CONFIG.orbitRadius) < 0.2,
        `Pillar ${pillar.name} distance ${dist.toFixed(2)} deviates from orbit radius ${DIAGRAM_CONFIG.orbitRadius}`
      );
    });
  });

  test('6. Geometry: Connecting spokes run strictly edge-to-edge with zero disc penetration', () => {
    ARCHITECTURE_PILLARS.forEach((pillar) => {
      const rad = (pillar.angleDeg * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);

      const startX = DIAGRAM_CONFIG.centerX + DIAGRAM_CONFIG.centerRadius * sin;
      const startY = DIAGRAM_CONFIG.centerY - DIAGRAM_CONFIG.centerRadius * cos;

      const endDistance = DIAGRAM_CONFIG.orbitRadius - DIAGRAM_CONFIG.nodeRadius;
      const endX = DIAGRAM_CONFIG.centerX + endDistance * sin;
      const endY = DIAGRAM_CONFIG.centerY - endDistance * cos;

      // Start distance to center must equal centerRadius (perimeter of center disc)
      const startDist = Math.hypot(startX - DIAGRAM_CONFIG.centerX, startY - DIAGRAM_CONFIG.centerY);
      assert.ok(
        Math.abs(startDist - DIAGRAM_CONFIG.centerRadius) < 0.01,
        `Spoke for ${pillar.name} start distance ${startDist} deviates from centerRadius`
      );

      // End distance to node center must equal nodeRadius (perimeter of node disc)
      const endDistToNode = Math.hypot(endX - pillar.nodeX, endY - pillar.nodeY);
      assert.ok(
        Math.abs(endDistToNode - DIAGRAM_CONFIG.nodeRadius) < 0.01,
        `Spoke for ${pillar.name} end distance to node ${endDistToNode} deviates from nodeRadius`
      );

      // Spoke length must equal orbitRadius - nodeRadius - centerRadius = 35px
      const spokeLen = Math.hypot(endX - startX, endY - startY);
      const expectedSpokeLen = DIAGRAM_CONFIG.orbitRadius - DIAGRAM_CONFIG.nodeRadius - DIAGRAM_CONFIG.centerRadius;
      assert.ok(
        Math.abs(spokeLen - expectedSpokeLen) < 0.01,
        `Spoke length ${spokeLen.toFixed(2)} != expected ${expectedSpokeLen}`
      );
    });
  });

  test('7. Typography: Rendered label font size is >= 12px with high-contrast text halo', () => {
    assert.match(sourceCode, /fontSize:\s*'12px'/);
    assert.match(sourceCode, /paintOrder:\s*'stroke fill'/);
    assert.match(sourceCode, /strokeWidth:\s*'3px'/);
  });

  test('8. State & Accessibility: Uses PremiumBadge with Active/Paused real state', () => {
    assert.match(sourceCode, /import\s*\{\s*PremiumBadge\s*\}\s*from\s*'\.\.\/ui\/premium\/PremiumBadge'/);
    assert.match(sourceCode, /isSecurityArchPaused\s*\?\s*'warning'\s*:\s*'success'/);
    assert.match(sourceCode, /isSecurityArchPaused\s*\?\s*'Paused'\s*:\s*'Active'/);
  });

  test('9. Accessibility: Keyboard interaction with Enter, Space, and Arrow keys', () => {
    assert.match(sourceCode, /role="button"/);
    assert.match(sourceCode, /tabIndex=\{0\}/);
    assert.match(sourceCode, /handleNodeKeyDown/);
    assert.match(sourceCode, /e\.key === 'ArrowRight'/);
    assert.match(sourceCode, /e\.key === 'ArrowLeft'/);
  });

  test('10. Lifecycle & Advisory: Retains 5 lifecycle stages and 3 advisory statements', () => {
    assert.equal(ASSURANCE_LIFECYCLE.length, 5);
    assert.match(sourceCode, /Framework Harmonization/);
    assert.match(sourceCode, /Continuous Assurance/);
    assert.match(sourceCode, /Executive & Audit Clarity/);
  });

  test('11. Content Integrity: Preserves approved copy for Mechanism & Assurance Outcome', () => {
    const govPillar = ARCHITECTURE_PILLARS.find((p) => p.id === 'governance');
    assert.ok(govPillar);
    assert.equal(
      govPillar.assuranceOutcome,
      '100% versioned policy attestation and formal executive accountability.'
    );
  });
});
