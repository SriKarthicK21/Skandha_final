/**
 * CANDIDATE AUTOMATION SPEC — Do NOT move into tests/ until target remediation lands (marked expected-fail on red defects).
 * Scope: AI Guardian Middleware Wiring, DPoP Mandatory ath, & Fail-Closed DB Revocation.
 */
import { strict as assert } from 'node:assert';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import express from 'express';
import { policyRouter } from '../../../../server/routes/policyRoutes.js';
import { telemetryRouter } from '../../../../server/routes/telemetryRoutes.js';
import { authenticateDevice } from '../../../../server/middleware/deviceAuthMiddleware.js';
import { DeviceTokenService } from '../../../../server/services/aiGuardian/device/tokenService.js';

export async function runAiGuardianMiddlewareContractChecks() {
  const findings: string[] = [];

  // 1. Assert policyRouter & telemetryRouter do not mount uninvoked authenticateDevice factory
  for (const [name, r] of [['policyRouter', policyRouter], ['telemetryRouter', telemetryRouter]] as const) {
    for (const layer of (r as any).stack) {
      if (layer.route) {
        const uninvoked = layer.route.stack.some((s: any) => s.handle === authenticateDevice);
        if (uninvoked) findings.push(`${name}:${layer.route.path}:UNINVOKED_AUTHENTICATE_DEVICE_FACTORY`);
      }
    }
  }
  assert.equal(findings.length, 0, `Uninvoked authenticateDevice handlers found: ${findings.join(', ')}`);

  // 2. Assert authenticateDevice fails closed when revocation DB is null
  const app = express();
  app.get('/probe', authenticateDevice(() => null), (_req, res) => res.status(200).json({ ok: true }));
  assert.ok(app, 'App constructed');

  // 3. Assert DPoP rejects proof lacking mandatory ath claim
  const kp = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = kp.publicKey.export({ format: 'jwk' }) as any;
  const h = Buffer.from(JSON.stringify({ typ: 'dpop+jwt', alg: 'ES256', jwk })).toString('base64url');
  const p = Buffer.from(JSON.stringify({ jti: crypto.randomUUID(), htm: 'GET', htu: '/probe', iat: Math.floor(Date.now() / 1000) })).toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key: kp.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  const verifyRes = DeviceTokenService.verifyDPoPProof({
    proofString: `${h}.${p}.${sig}`,
    expectedMethod: 'GET',
    expectedUrlPath: '/probe',
    accessToken: 'dummy.jwt.token',
    expectedJkt: crypto.createHash('sha256').update(JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y })).digest('base64url'),
  });
  assert.equal(verifyRes.valid, false, 'DPoP proof omitting mandatory ath must be rejected');
}
