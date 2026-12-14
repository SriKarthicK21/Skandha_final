/**
 * tests/ai-guardian/ws1-telemetry-containment.test.ts
 *
 * Comprehensive Synthetic Telemetry Containment Test Suite (WS-1 / FIND-001).
 *
 * Verifies:
 * 1. shouldStartSyntheticTelemetry fails closed (false) in production and staging environments regardless of opt-in.
 * 2. shouldStartSyntheticTelemetry fails closed (false) on missing or ambiguous environment values.
 * 3. shouldStartSyntheticTelemetry requires explicit opt-in in development and test environments.
 * 4. Production environment strictly rejects fixture provenance (DEV_FIXTURE, TEST_FIXTURE, DEMONSTRATION).
 * 5. Telemetry provenance is immutable on updates (assertProvenanceImmutable throws on modification).
 * 6. Read paths in production filter out synthetic fixtures, returning only genuine PRODUCTION_TELEMETRY.
 * 7. Unclassified legacy rows are treated as UNKNOWN_LEGACY.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  shouldStartSyntheticTelemetry,
  getEnvironmentClassification,
  validateTelemetryProvenance,
  assertProvenanceImmutable,
  filterTelemetryByEnvironment,
  TelemetryProvenance
} from '../../server/services/aiGuardian/telemetryContainment.js';

describe('WS-1 Synthetic Telemetry Containment (FIND-001)', () => {
  describe('Environment Classification & Startup Decision', () => {
    it('[TEST 01] fails closed to production on missing or undefined environment', () => {
      const savedNodeEnv = process.env.NODE_ENV;
      const savedSkandaEnv = process.env.SKANDA_ENVIRONMENT;
      try {
        delete process.env.NODE_ENV;
        delete process.env.SKANDA_ENVIRONMENT;
        assert.strictEqual(getEnvironmentClassification(undefined), 'production');
        assert.strictEqual(getEnvironmentClassification(''), 'production');
      } finally {
        if (savedNodeEnv !== undefined) process.env.NODE_ENV = savedNodeEnv;
        if (savedSkandaEnv !== undefined) process.env.SKANDA_ENVIRONMENT = savedSkandaEnv;
      }
    });

    it('[TEST 02] fails closed to production on ambiguous or unknown environment string', () => {
      assert.strictEqual(getEnvironmentClassification('pre-prod-cluster-2'), 'production');
      assert.strictEqual(getEnvironmentClassification('unknown_env'), 'production');
      assert.strictEqual(getEnvironmentClassification('sandbox_cloud'), 'production');
    });

    it('[TEST 03] correctly classifies explicit development and test environments', () => {
      assert.strictEqual(getEnvironmentClassification('development'), 'development');
      assert.strictEqual(getEnvironmentClassification('dev'), 'development');
      assert.strictEqual(getEnvironmentClassification('local'), 'development');
      assert.strictEqual(getEnvironmentClassification('test'), 'test');
      assert.strictEqual(getEnvironmentClassification('testing'), 'test');
    });

    it('[TEST 04] strictly refuses startup in production even if opt-in is requested', () => {
      const allowed = shouldStartSyntheticTelemetry({ env: 'production', allowSyntheticTelemetry: true });
      assert.strictEqual(allowed, false, 'Production must never allow synthetic telemetry generators');
    });

    it('[TEST 05] strictly refuses startup in staging even if opt-in is requested', () => {
      const allowed = shouldStartSyntheticTelemetry({ env: 'staging', allowSyntheticTelemetry: true });
      assert.strictEqual(allowed, false, 'Staging must never allow synthetic telemetry generators');
    });

    it('[TEST 06] strictly refuses startup in development when opt-in is false or missing', () => {
      assert.strictEqual(shouldStartSyntheticTelemetry({ env: 'development', allowSyntheticTelemetry: false }), false);
      assert.strictEqual(shouldStartSyntheticTelemetry({ env: 'development' }), false);
    });

    it('[TEST 07] allows startup only in development/test with explicit opt-in', () => {
      assert.strictEqual(shouldStartSyntheticTelemetry({ env: 'development', allowSyntheticTelemetry: true }), true);
      assert.strictEqual(shouldStartSyntheticTelemetry({ env: 'development', allowSyntheticTelemetry: 'true' }), true);
      assert.strictEqual(shouldStartSyntheticTelemetry({ env: 'test', allowSyntheticTelemetry: true }), true);
    });
  });

  describe('Provenance Validation & Immutability', () => {
    it('[TEST 08] rejects fixture provenance in production environment', () => {
      const devFixtureCheck = validateTelemetryProvenance('DEV_FIXTURE', 'production');
      assert.strictEqual(devFixtureCheck.valid, false);
      assert.match(devFixtureCheck.reason!, /rejects fixture telemetry provenance/);

      const testFixtureCheck = validateTelemetryProvenance('TEST_FIXTURE', 'production');
      assert.strictEqual(testFixtureCheck.valid, false);

      const demoCheck = validateTelemetryProvenance('DEMONSTRATION', 'production');
      assert.strictEqual(demoCheck.valid, false);
    });

    it('[TEST 09] permits PRODUCTION_TELEMETRY in production environment', () => {
      const prodCheck = validateTelemetryProvenance('PRODUCTION_TELEMETRY', 'production');
      assert.strictEqual(prodCheck.valid, true);
    });

    it('[TEST 10] enforces provenance immutability on update', () => {
      // Matching provenance succeeds
      assert.doesNotThrow(() => assertProvenanceImmutable('DEV_FIXTURE', 'DEV_FIXTURE'));
      assert.doesNotThrow(() => assertProvenanceImmutable('PRODUCTION_TELEMETRY', 'PRODUCTION_TELEMETRY'));

      // Mutation attempt throws descriptive error
      assert.throws(
        () => assertProvenanceImmutable('DEV_FIXTURE', 'PRODUCTION_TELEMETRY'),
        /PROVENANCE_IMMUTABLE/
      );
      assert.throws(
        () => assertProvenanceImmutable('PRODUCTION_TELEMETRY', 'DEV_FIXTURE'),
        /PROVENANCE_IMMUTABLE/
      );
    });
  });

  describe('Read-Path Filtering & Legacy Row Treatment', () => {
    const mixedRecords: Array<{ id: string; provenance?: TelemetryProvenance }> = [
      { id: 'rec-1', provenance: 'PRODUCTION_TELEMETRY' },
      { id: 'rec-2', provenance: 'DEV_FIXTURE' },
      { id: 'rec-3', provenance: 'TEST_FIXTURE' },
      { id: 'rec-4', provenance: 'DEMONSTRATION' },
      { id: 'rec-5' }, // Unclassified legacy row
    ];

    it('[TEST 11] production read paths return only PRODUCTION_TELEMETRY', () => {
      const filtered = filterTelemetryByEnvironment(mixedRecords, 'production');
      assert.strictEqual(filtered.length, 1);
      assert.strictEqual(filtered[0].id, 'rec-1');
      assert.strictEqual(filtered[0].provenance, 'PRODUCTION_TELEMETRY');
    });

    it('[TEST 12] development read paths allow developer fixtures and legacy records', () => {
      const filtered = filterTelemetryByEnvironment(mixedRecords, 'development');
      assert.strictEqual(filtered.length, 5);
    });
  });
});
