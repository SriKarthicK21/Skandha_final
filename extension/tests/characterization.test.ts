// ============================================================================
// SKANDA AI GUARDIAN — INCREMENT 1 CHARACTERIZATION TESTS
// Path: extension/tests/characterization.test.ts
//
// Pins pre-refactoring detection, scoring, redaction, and destination behaviors
// on synthetic prompt inputs. Document and approve nothing: pins baseline
// behavior so all subsequent modifications are intentional and auditable.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import { scanText, scoreFindings, redactText } from '../lib/detectors.js';
import { identifyDestination, DESTINATIONS } from '../lib/destinations.js';
import type { Finding, Decision } from '../lib/types.js';

// Local decision emulator matching entrypoints/content.ts:50-57 exactly
function localDecision(findings: Finding[], uninspectable: number = 0): { decision: Decision; score: number; reasons: string[] } {
  const score = scoreFindings(findings);
  const cats = new Set(findings.map(f => f.category));
  if ([...cats].some(c => ['private_key', 'api_key', 'credential', 'payment_card'].includes(c))) {
    return { decision: 'block', score: Math.max(90, score), reasons: ['Critical credential or payment-card data detected'] };
  }
  if (uninspectable > 0) {
    return { decision: 'block', score: Math.max(80, score), reasons: ['One or more attachments could not be inspected'] };
  }
  if ([...cats].some(c => ['aadhaar', 'pan', 'internal_confidential', 'bank_account'].includes(c)) || score >= 55) {
    return { decision: 'approval', score: Math.max(65, score), reasons: ['Sensitive personal or organizational information detected'] };
  }
  if (findings.length) {
    return { decision: 'warn', score, reasons: ['Potentially sensitive information detected'] };
  }
  return { decision: 'allow', score: 0, reasons: ['No local detection findings'] };
}

test('Characterization 1: Clean business prompt yields ALLOW with 0 score', () => {
  const prompt = 'Draft a business proposal for quarterly marketing budget allocation.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 0);
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'allow');
  assert.strictEqual(decision.score, 0);
});

test('Characterization 2: Email address yields WARN with low score', () => {
  const prompt = 'Contact support at admin@skanda-compliance.com for assistance.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'email');
  assert.strictEqual(findings[0].severity, 'low');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'warn');
  assert.strictEqual(decision.score, 8);
});

test('Characterization 3: AWS API key yields BLOCK with >= 90 score', () => {
  const prompt = 'Deploying with access key AKIA1234567890ABCDEF to production.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'api_key');
  assert.strictEqual(findings[0].severity, 'critical');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'block');
  assert.ok(decision.score >= 90);
});

test('Characterization 4: Private key material yields BLOCK with >= 90 score', () => {
  const prompt = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA0...\n-----END RSA PRIVATE KEY-----';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'private_key');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'block');
  assert.ok(decision.score >= 90);
});

test('Characterization 5: Password assignment yields BLOCK with >= 90 score', () => {
  const prompt = 'Configuration: password="SuperSecretPassword123!"';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'credential');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'block');
  assert.ok(decision.score >= 90);
});

test('Characterization 6: PAN identifier yields APPROVAL with >= 65 score', () => {
  const prompt = 'Employee tax PAN number is ABCDE1234F for HR compliance.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'pan');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'approval');
  assert.ok(decision.score >= 65);
});

test('Characterization 7: Aadhaar identifier yields APPROVAL with >= 65 score', () => {
  const prompt = 'National ID number: 1234 5678 9012.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'aadhaar');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'approval');
  assert.ok(decision.score >= 65);
});

test('Characterization 8: Confidentiality marking yields APPROVAL with >= 65 score', () => {
  const prompt = 'This technical roadmap is STRICTLY CONFIDENTIAL and internal only.';
  const findings = scanText(prompt);
  assert.ok(findings.some(f => f.category === 'internal_confidential'));
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'approval');
  assert.ok(decision.score >= 65);
});

test('Characterization 9: Payment card with valid Luhn yields BLOCK', () => {
  // 4532015000000007 is a valid 16-digit Luhn test number
  const prompt = 'Card on file: 4532015000000007 expiring 12/28.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 1);
  assert.strictEqual(findings[0].category, 'payment_card');
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'block');
  assert.ok(decision.score >= 90);
});

test('Characterization 10: Payment card with invalid Luhn is discarded', () => {
  // 4532015000000008 is Luhn invalid
  const prompt = 'Card on file: 4532015000000008 expiring 12/28.';
  const findings = scanText(prompt);
  assert.strictEqual(findings.length, 0);
  const decision = localDecision(findings);
  assert.strictEqual(decision.decision, 'allow');
});

test('Characterization 11: Text redaction transforms sensitive patterns', () => {
  const raw = 'Key: AKIA1234567890ABCDEF, Pass: password="secret1234", PAN: ABCDE1234F, Email: test@example.com';
  const redacted = redactText(raw);
  assert.ok(redacted.includes('[API_KEY_REDACTED]'));
  assert.ok(redacted.includes('[CREDENTIAL_REDACTED]'));
  assert.ok(redacted.includes('[PAN_REDACTED]'));
  assert.ok(redacted.includes('[EMAIL_REDACTED]'));
  assert.ok(!redacted.includes('AKIA1234567890ABCDEF'));
  assert.ok(!redacted.includes('secret1234'));
});

test('Characterization 12: Destination identification maps known GenAI domains', () => {
  assert.strictEqual(identifyDestination('chatgpt.com')?.name, 'ChatGPT');
  assert.strictEqual(identifyDestination('chat.openai.com')?.name, 'ChatGPT');
  assert.strictEqual(identifyDestination('claude.ai')?.name, 'Claude');
  assert.strictEqual(identifyDestination('gemini.google.com')?.name, 'Google Gemini');
  assert.strictEqual(identifyDestination('copilot.microsoft.com')?.name, 'Microsoft Copilot');
  assert.strictEqual(identifyDestination('perplexity.ai')?.name, 'Perplexity AI');
  assert.strictEqual(identifyDestination('unregistered-bank.com'), null);
});
