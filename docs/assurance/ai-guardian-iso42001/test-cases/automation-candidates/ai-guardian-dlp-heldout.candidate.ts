/**
 * CANDIDATE AUTOMATION SPEC — Held-Out Synthetic DLP & Checksum Accuracy Gate.
 * Uses synthetic SKANDA-TEST- corpus in docs/assurance/ai-guardian-iso42001/test-cases/dlp-heldout/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { strict as assert } from 'node:assert';
import { scanText, redactText } from '../../../../extension/lib/detectors.js';

export function evaluateHeldoutDlpRegression(repoRoot = process.cwd()) {
  const corpusPath = path.join(repoRoot, 'docs/assurance/ai-guardian-iso42001/test-cases/dlp-heldout/heldout_corpus_v1.json');
  const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'));

  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const item of corpus) {
    const findings = scanText(item.text);
    const detected = findings.length > 0;
    if (item.positive && detected) tp++;
    else if (!item.positive && detected) fp++;
    else if (item.positive && !detected) fn++;
    else tn++;
    if (item.mustRedactToken && detected) {
      const redacted = redactText(item.text);
      assert.equal(redacted.includes(item.mustRedactToken), false, `Token leaked after redaction for ${item.id}`);
    }
  }

  const recall = tp / (tp + fn || 1);
  const fpr = fp / (fp + tn || 1);
  assert.ok(recall >= 0.90, `DLP Recall ${(recall * 100).toFixed(2)}% below 90% release target`);
  assert.ok(fpr <= 0.10, `DLP FPR ${(fpr * 100).toFixed(2)}% above 10% release target`);
}
