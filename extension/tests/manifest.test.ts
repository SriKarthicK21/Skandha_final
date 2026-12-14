// ============================================================================
// SKANDA AI GUARDIAN — MANIFEST & PERMISSIONS SECURITY TESTS
// Path: extension/tests/manifest.test.ts
//
// In accordance with Section 3.2.1:
// Verifies on the built production manifest:
// 1. Host and optional permission validation against PLATFORM_REGISTRY.
// 2. Registry equals manifest (zero divergence).
// 3. Absolute absence of universal all-sites wildcard ('https://*/*').
// 4. Absolute absence of localhost or development origins.
// 5. Unnecessary permission detection (only 'storage' and 'alarms' held).
// 6. Strict CSP configuration.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { getBaselineHostPatterns, getOptionalHostPatterns, BACKEND_API_ORIGIN } from '../lib/registry/platforms.js';

const MANIFEST_PATH = fs.existsSync(path.resolve('extension/.output/chrome-mv3/manifest.json'))
  ? path.resolve('extension/.output/chrome-mv3/manifest.json')
  : path.resolve('.output/chrome-mv3/manifest.json');

function loadBuiltManifest() {
  assert.ok(fs.existsSync(MANIFEST_PATH), `Built manifest missing at ${MANIFEST_PATH}. Run wxt build first.`);
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
}

test('Manifest Security 1: Absolute absence of universal all-sites pattern', () => {
  const manifest = loadBuiltManifest();
  const allHostPerms = [
    ...(manifest.host_permissions || []),
    ...(manifest.optional_host_permissions || []),
    ...(manifest.content_scripts?.flatMap((c: any) => c.matches || []) || [])
  ];

  for (const pattern of allHostPerms) {
    assert.notStrictEqual(pattern, 'https://*/*', 'Universal HTTPS pattern https://*/* must never appear in manifest');
    assert.notStrictEqual(pattern, 'http://*/*', 'Universal HTTP pattern must never appear in manifest');
    assert.notStrictEqual(pattern, '<all_urls>', '<all_urls> pattern must never appear in manifest');
  }
});

test('Manifest Security 2: Absolute absence of localhost or development origins', () => {
  const manifest = loadBuiltManifest();
  const allHostPerms = [
    ...(manifest.host_permissions || []),
    ...(manifest.optional_host_permissions || []),
    ...(manifest.content_scripts?.flatMap((c: any) => c.matches || []) || [])
  ];

  for (const pattern of allHostPerms) {
    assert.ok(!pattern.includes('localhost'), `Localhost pattern ${pattern} must not appear in production manifest`);
    assert.ok(!pattern.includes('127.0.0.1'), `Loopback pattern ${pattern} must not appear in production manifest`);
  }
});

test('Manifest Security 3: Built manifest host permissions match PLATFORM_REGISTRY exactly', () => {
  const manifest = loadBuiltManifest();
  const expectedBaseline = [...getBaselineHostPatterns(), BACKEND_API_ORIGIN].sort();
  const actualHostPerms = [...(manifest.host_permissions || [])].sort();
  assert.deepStrictEqual(actualHostPerms, expectedBaseline, 'Manifest host_permissions must match PLATFORM_REGISTRY baseline + backend origin');

  const expectedOptional = getOptionalHostPatterns().sort();
  const actualOptional = [...(manifest.optional_host_permissions || [])].sort();
  assert.deepStrictEqual(actualOptional, expectedOptional, 'Manifest optional_host_permissions must match PLATFORM_REGISTRY optional');
});

test('Manifest Security 4: Content script matches scoped strictly to baseline registry', () => {
  const manifest = loadBuiltManifest();
  assert.ok(manifest.content_scripts && manifest.content_scripts.length > 0);
  const contentMatches = manifest.content_scripts[0].matches.sort();
  const expectedBaseline = getBaselineHostPatterns().sort();
  assert.deepStrictEqual(contentMatches, expectedBaseline, 'Content script matches must equal baseline platform registry');
});

test('Manifest Security 5: Least privilege permissions check', () => {
  const manifest = loadBuiltManifest();
  const heldPermissions = (manifest.permissions || []).sort();
  assert.deepStrictEqual(heldPermissions, ['alarms', 'storage'], 'Only storage and alarms permissions are permitted');
});

test('Manifest Security 6: Strict extension Content-Security-Policy', () => {
  const manifest = loadBuiltManifest();
  const csp = manifest.content_security_policy?.extension_pages;
  assert.ok(csp, 'Extension pages CSP must be defined');
  assert.ok(csp.includes("script-src 'self'"), 'CSP must enforce script-src self');
  assert.ok(!csp.includes("'unsafe-inline'"), 'CSP must not allow unsafe-inline scripts');
});
