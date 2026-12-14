// ============================================================================
// SKANDA ENTERPRISE GRC: AUTHENTICATION SECURITY HARDENING TEST SUITE
// Path: tests/auth-security-hardening.test.ts
//
// Tests security hardening specifications for Enterprise Identity Gateway:
// 1. Dev unlock environment authorization (dev only, blocked in prod/staging)
// 2. Brute-force lockout enforcement & account enumeration prevention
// 3. Trusted device management (explicit consent, privileged role session caps)
// 4. Device session revocation
// 5. Substantiated cryptographic claims (zero unsubstantiated FIPS claims)
// ============================================================================

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {
  authenticateCredentials,
  unlockAccount,
  isDevUnlockAllowed,
  revokeDeviceSessions
} from '../server/services/AuthSessionService.js';

let passed = 0;
let failed = 0;

function it(description: string, fn: () => void | Promise<void>) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${description}`);
    passed++;
  } catch (err: any) {
    console.error(`  ✗ [FAIL] ${description}`);
    console.error(`     ${err.message}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n================================================================');
  console.log('SKANDA ENTERPRISE IDENTITY GATEWAY: SECURITY HARDENING TEST SUITE');
  console.log('================================================================\n');

  // Ensure clean test baseline
  process.env.NODE_ENV = 'development';
  process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
  unlockAccount('srikarthik@skanda.security', '127.0.0.1');

  console.log('--- 1. Development Unlock Environment Authorization ---');

  it('1.1: isDevUnlockAllowed returns false in production environment', () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origDevUnlock = process.env.SKANDA_ALLOW_DEV_UNLOCK;
    try {
      process.env.NODE_ENV = 'production';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
      assert.strictEqual(isDevUnlockAllowed(), false, 'Dev unlock must be disallowed in production');
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }
  });

  it('1.2: isDevUnlockAllowed returns false in staging environment', () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origDevUnlock = process.env.SKANDA_ALLOW_DEV_UNLOCK;
    try {
      process.env.NODE_ENV = 'staging';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
      assert.strictEqual(isDevUnlockAllowed(), false, 'Dev unlock must be disallowed in staging');
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }
  });

  it('1.3: isDevUnlockAllowed returns false in dev if SKANDA_ALLOW_DEV_UNLOCK != true', () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origDevUnlock = process.env.SKANDA_ALLOW_DEV_UNLOCK;
    try {
      process.env.NODE_ENV = 'development';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'false';
      assert.strictEqual(isDevUnlockAllowed(), false, 'Dev unlock requires explicit opt-in flag');
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }
  });

  it('1.4: isDevUnlockAllowed returns true only in development with explicit flag', () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origDevUnlock = process.env.SKANDA_ALLOW_DEV_UNLOCK;
    try {
      process.env.NODE_ENV = 'development';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
      assert.strictEqual(isDevUnlockAllowed(), true, 'Dev unlock must be allowed in dev with explicit flag');
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }
  });

  it('1.5: unlockAccount enforces environment gate and returns 403 in production', () => {
    const origNodeEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      const result = unlockAccount('srikarthik@skanda.security', '127.0.0.1');
      assert.strictEqual(result.ok, false);
      assert.strictEqual(result.status, 403);
    } finally {
      process.env.NODE_ENV = origNodeEnv;
    }
  });

  console.log('\n--- 2. Brute-Force Lockout & Account Enumeration Protection ---');

  it('2.1: Non-existent email returns safe generic failure message', () => {
    const result = authenticateCredentials('nonexistent-corp-user-12345@unknown.org', 'WrongPass123!', '127.0.0.1');
    assert.strictEqual(result.ok, false);
    assert.strictEqual(result.status, 401);
    assert.strictEqual(result.code, 'INVALID_CREDENTIALS');
    assert.strictEqual(result.message, 'Unable to authenticate with the supplied credentials.');
  });

  it('2.2: Invalid password for existing user returns identical safe message', () => {
    const result = authenticateCredentials('srikarthik@skanda.security', 'TotallyWrongPassword999!', '127.0.0.1');
    assert.strictEqual(result.ok, false);
    assert.strictEqual(result.status, 401);
    assert.strictEqual(result.code, 'INVALID_CREDENTIALS');
    assert.strictEqual(result.message, 'Unable to authenticate with the supplied credentials.');
  });

  it('2.3: 5 consecutive failed attempts trigger account lockout (423)', () => {
    const testEmail = 'srikarthik@skanda.security';
    const testIp = '192.168.1.100';

    // Ensure clean starting state
    const origNodeEnv = process.env.NODE_ENV;
    const origDevUnlock = process.env.SKANDA_ALLOW_DEV_UNLOCK;
    try {
      process.env.NODE_ENV = 'development';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
      unlockAccount(testEmail, testIp);
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }

    for (let i = 0; i < 4; i++) {
      const res = authenticateCredentials(testEmail, 'badpass', testIp);
      assert.strictEqual(res.status, 401);
    }
    const fifth = authenticateCredentials(testEmail, 'badpass', testIp);
    assert.strictEqual(fifth.ok, false);
    assert.strictEqual(fifth.status, 423);
    assert.strictEqual(fifth.code, 'ACCOUNT_LOCKED');

    // Unlock using dev unlock
    try {
      process.env.NODE_ENV = 'development';
      process.env.SKANDA_ALLOW_DEV_UNLOCK = 'true';
      const unlockRes = unlockAccount(testEmail, testIp);
      assert.strictEqual(unlockRes.ok, true);
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SKANDA_ALLOW_DEV_UNLOCK = origDevUnlock;
    }
  });

  console.log('\n--- 3. Trusted Device Management & Session TTL Policy ---');

  it('3.1: Standard authentication without rememberDevice issues default 1-hour TTL', () => {
    const res = authenticateCredentials('srikarthik@skanda.security', 'password123', '127.0.0.1', {
      rememberDevice: false
    });
    assert.strictEqual(res.ok, true);
    assert.ok(res.session);
    const ttl = res.session.expiresAt - res.session.issuedAt;
    assert.strictEqual(ttl, 3600, 'Default session TTL must be 3600 seconds');
    assert.strictEqual(res.session.remembered, false);
  });

  it('3.2: Privileged account (COMPANY_ADMIN) with rememberDevice is capped at 12 hours (43,200s)', () => {
    const res = authenticateCredentials('srikarthik@skanda.security', 'password123', '127.0.0.1', {
      rememberDevice: true,
      deviceId: 'device-test-admin-1'
    });
    assert.strictEqual(res.ok, true);
    assert.ok(res.session);
    const ttl = res.session.expiresAt - res.session.issuedAt;
    assert.strictEqual(ttl, 12 * 3600, 'Privileged role session TTL must be capped at 12 hours (43,200s)');
    assert.strictEqual(res.session.remembered, true);
    assert.strictEqual(res.session.deviceId, 'device-test-admin-1');
  });

  it('3.3: Device session revocation revokes all sessions for that device', () => {
    const res1 = authenticateCredentials('srikarthik@skanda.security', 'password123', '127.0.0.1', {
      rememberDevice: true,
      deviceId: 'device-to-revoke-99'
    });
    assert.strictEqual(res1.ok, true);
    assert.ok(res1.user);

    const revokedCount = revokeDeviceSessions(res1.user.id, 'device-to-revoke-99');
    assert.ok(revokedCount >= 1, 'Must revoke at least 1 session for the registered device');
  });

  console.log('\n--- 4. Cryptographic Claim Verification (No Fake FIPS Claims) ---');

  it('4.1: LoginPage.tsx contains ZERO occurrences of FIPS 140-3', () => {
    const loginPageContent = fs.readFileSync(path.resolve('src/components/auth/LoginPage.tsx'), 'utf-8');
    assert.strictEqual(loginPageContent.includes('FIPS 140-3'), false, 'LoginPage must not claim FIPS 140-3 without substantiation');
  });

  it('4.2: EnterpriseArchitectureVisual.tsx contains ZERO occurrences of FIPS 140-3', () => {
    const visualContent = fs.readFileSync(path.resolve('src/components/auth/EnterpriseArchitectureVisual.tsx'), 'utf-8');
    assert.strictEqual(visualContent.includes('FIPS 140-3'), false, 'Architecture visual must not claim FIPS 140-3');
  });

  it('4.3: Truthful cryptographic standards are displayed in UI badges', () => {
    const loginPageContent = fs.readFileSync(path.resolve('src/components/auth/LoginPage.tsx'), 'utf-8');
    assert.ok(loginPageContent.includes('TLS 1.3 · SHA-256 Ledger'), 'LoginPage must show substantiated TLS 1.3 · SHA-256 Ledger badge');
    assert.ok(loginPageContent.includes('AES-256-GCM · TLS 1.3'), 'Residency must show substantiated AES-256-GCM · TLS 1.3 badge');
  });

  console.log('\n================================================================');
  console.log(`SECURITY HARDENING TEST SUMMARY: ${passed}/${passed + failed} PASSED`);
  if (failed === 0) {
    console.log('All Identity Gateway Security Hardening Controls Verified.');
  }
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
