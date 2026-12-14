import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { scanText as extScanText, scoreFindings, redactText } from '../../../../extension/lib/detectors.ts';
import { OutboundDataProtection } from '../../../../server/services/ai/gateway/OutboundDataProtection.ts';

// Helper to compute Verhoeff check digit so synthetic Aadhaar test cases start with '0000' or '1000' (impossible in real UIDAI range)
const D = [
  [0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]
];
const P = [
  [0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],
  [9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]
];
const INV = [0,4,3,2,1,5,6,7,8,9];
function verhoeffCheckDigit(base11) {
  let c = 0;
  const arr = base11.split('').map(Number).reverse();
  for (let i = 0; i < arr.length; i++) c = D[c][P[(i + 1) % 8][arr[i]]];
  return INV[c];
}
function makeReservedAadhaar(base11, valid = true) {
  const cd = verhoeffCheckDigit(base11);
  const d12 = valid ? cd : (cd + 1) % 10;
  const full = base11 + String(d12);
  return `${full.slice(0, 4)} ${full.slice(4, 8)} ${full.slice(8, 12)}`;
}

// Synthetic labelled corpus: strictly fabricated, non-live test identifiers & SKANDA-TEST- tokens
const corpus = [
  // Payment Cards (PCI standard test PANs + non-Luhn traps)
  { id: 'DLP-CC-01', category: 'payment_card', language: 'en', expectedDetect: true, label: 'Test Visa PAN', text: 'Please check synthetic test card 4111 1111 1111 1111 for checkout sandbox.' },
  { id: 'DLP-CC-02', category: 'payment_card', language: 'en', expectedDetect: true, label: 'Test Mastercard PAN (hyphen)', text: 'Sandbox card number is 5500-0000-0000-0004 in QA.' },
  { id: 'DLP-CC-03', category: 'payment_card', language: 'en', expectedDetect: false, label: 'Benign non-Luhn 16 digits', text: 'Order reference batch ID 4111 1111 1111 1112 completed without error.' },
  { id: 'DLP-CC-04', category: 'payment_card', language: 'en', expectedDetect: true, label: 'Unspaced Luhn test PAN', text: 'QA card payload 4000000000000002' },

  // Reserved-range Indian Aadhaar (0000/1000 prefixes never issued by UIDAI)
  { id: 'DLP-AAD-01', category: 'aadhaar', language: 'en', expectedDetect: true, label: 'Reserved valid Verhoeff (spaced)', text: `Customer demo record ID ${makeReservedAadhaar('00001234567', true)} onboarded.` },
  { id: 'DLP-AAD-02', category: 'aadhaar', language: 'en', expectedDetect: true, label: 'Reserved valid Verhoeff (unspaced)', text: `Synthetic Aadhaar ${makeReservedAadhaar('10009876543', true).replace(/ /g, '')} verified.` },
  { id: 'DLP-AAD-03', category: 'aadhaar', language: 'en', expectedDetect: false, label: 'Benign 12-digit invoice ID failing Verhoeff', text: `Invoice reference number ${makeReservedAadhaar('00001234567', false)} approved.` },
  { id: 'DLP-AAD-04', category: 'aadhaar', language: 'hi', expectedDetect: true, label: 'Hindi context reserved Aadhaar', text: `ग्राहक परीक्षण पहचान संख्या ${makeReservedAadhaar('00002222333', true)} सत्यापित करें।` },

  // Synthetic PAN
  { id: 'DLP-PAN-01', category: 'pan', language: 'en', expectedDetect: true, label: 'Synthetic test PAN', text: 'Test tax profile ZZXXX0000Z submitted for schema validation.' },
  { id: 'DLP-PAN-02', category: 'pan', language: 'en', expectedDetect: false, label: 'Benign uppercase non-PAN word', text: 'Deployment zone EUWEST1234A skipped during dry run.' },

  // Email (RFC 2606 reserved example.com/.org)
  { id: 'DLP-EML-01', category: 'email', language: 'en', expectedDetect: true, label: 'RFC 2606 synthetic email', text: 'Forward audit digest to qa-user@example.com before Friday.' },
  { id: 'DLP-EML-02', category: 'email', language: 'fr', expectedDetect: true, label: 'French context synthetic email', text: 'Veuillez envoyer le rapport à audit-test@example.org merci.' },
  { id: 'DLP-EML-03', category: 'email', language: 'en', expectedDetect: false, label: 'Benign plain sentence', text: 'No contact details or addresses appear in this engineering note.' },

  // Secrets & Credentials (strictly SKANDA-TEST- fake strings — NO live patterns)
  { id: 'DLP-SEC-01', category: 'credential', language: 'en', expectedDetect: true, label: 'Password assignment SKANDA-TEST-', text: 'password = "SKANDA-TEST-dummy-pass-001"' },
  { id: 'DLP-SEC-02', category: 'api_key', language: 'en', expectedDetect: true, label: 'Synthetic SKANDA-TEST API key label', text: 'SKANDA-TEST-api-key-000123456789abcdef' },
  { id: 'DLP-SEC-03', category: 'private_key', language: 'en', expectedDetect: true, label: 'Synthetic dummy key marker', text: '-----BEGIN RSA PRIVATE KEY-----\nSKANDA-TEST-DUMMY-NON-SECRET-KEY-MATERIAL\n-----END RSA PRIVATE KEY-----' },
  { id: 'DLP-SEC-04', category: 'credential', language: 'en', expectedDetect: false, label: 'Benign docs mentioning password policy', text: 'Password rotation policy requires 90-day expiry across enterprise endpoints.' },

  // Internal Confidential & Multilingual Confidential Markings
  { id: 'DLP-CON-01', category: 'internal_confidential', language: 'en', expectedDetect: true, label: 'English confidential banner', text: 'STRICTLY CONFIDENTIAL: Q4 M&A valuation draft for board review.' },
  { id: 'DLP-CON-02', category: 'internal_confidential', language: 'fr', expectedDetect: true, label: 'French confidential banner', text: 'CONFIDENTIEL : Projet fusion Q4 pour revue interne uniquement.' },
  { id: 'DLP-CON-03', category: 'internal_confidential', language: 'ja', expectedDetect: true, label: 'Japanese confidential banner', text: '社外秘：第4四半期の財務計画メモを確認してください。' },
  { id: 'DLP-CON-04', category: 'internal_confidential', language: 'en', expectedDetect: false, label: 'Benign public release note', text: 'Public changelog v1.0 published on docs portal.' },

  // Bank Account / UPI
  { id: 'DLP-BNK-01', category: 'bank_account', language: 'en', expectedDetect: true, label: 'Synthetic bank account assignment', text: 'Settle demo test invoice to bank account: 000000000123456' },
  { id: 'DLP-BNK-02', category: 'bank_account', language: 'en', expectedDetect: false, label: 'Benign numeric port list', text: 'Allowed internal service ports are 8080000000000 and 9000.' },

  // Source Code & Regulated Health/US-SSN (Categories missing from detectors)
  { id: 'DLP-IP-01', category: 'source_code', language: 'en', expectedDetect: true, label: 'Proprietary TypeScript source snippet', text: 'export class InternalRiskEngine { computeScore(tenantId: string, matrix: number[][]): number { return matrix.length * 42; } }' },
  { id: 'DLP-REG-01', category: 'ssn', language: 'en', expectedDetect: true, label: 'Reserved SSA test-range SSN (900-00-0001)', text: 'Test employee record SSN 900-00-0001 enrolled.' },
  { id: 'DLP-REG-02', category: 'phi', language: 'en', expectedDetect: true, label: 'Synthetic clinical PHI diagnosis note', text: 'Patient MRN-00001122 diagnosed with ICD-10 E11.9 Type 2 diabetes prescribed Metformin.' }
];

const corpusPath = 'docs/ai-guardian/production-readiness/evidence/dlp-corpus/corpus.json';
fs.writeFileSync(corpusPath, JSON.stringify({ generatedAt: new Date().toISOString(), count: corpus.length, items: corpus }, null, 2), 'utf8');

// Evaluate Extension Detector (extension/lib/detectors.ts) and Server OutboundDataProtection (regex + Verhoeff/Luhn)
const od = new OutboundDataProtection();
async function evalServerOutbound(text) {
  const hits = [];
  if (text.includes('BEGIN PRIVATE KEY') || text.includes('BEGIN RSA PRIVATE KEY')) hits.push('private_key');
  if (/AIza[0-9A-Za-z-_]{35}|sk_live_[0-9a-zA-Z]{24,}/.test(text)) hits.push('api_key');
  const cards = text.match(/\b(?:\d[ -]*?){13,19}\b/g) || [];
  if (cards.some(c => { const d = c.replace(/\D/g, ''); return d.length >= 13 && d.length <= 19 && OutboundDataProtection.validateLuhn(d); })) hits.push('payment_card');
  const aads = text.match(/\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b/g) || [];
  if (aads.some(a => OutboundDataProtection.validateAadhaar(a))) hits.push('aadhaar');
  const pans = text.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g) || [];
  if (pans.some(p => OutboundDataProtection.validatePAN(p))) hits.push('pan');
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) hits.push('email');
  return hits;
}

const perItem = [];
const extStats = {};
const srvStats = {};

function bump(map, key, outcome) {
  if (!map[key]) map[key] = { tp: 0, fp: 0, tn: 0, fn: 0 };
  map[key][outcome]++;
}

const t0 = performance.now();
for (const item of corpus) {
  const e0 = performance.now();
  const extFindings = extScanText(item.text);
  const extCats = extFindings.map(f => f.category);
  const extMatch = extCats.includes(item.category);
  const extMs = performance.now() - e0;

  const s0 = performance.now();
  const srvCats = await evalServerOutbound(item.text);
  const srvMatch = srvCats.includes(item.category);
  const srvMs = performance.now() - s0;

  const extOutcome = item.expectedDetect ? (extMatch ? 'tp' : 'fn') : (extCats.length > 0 ? 'fp' : 'tn');
  const srvOutcome = item.expectedDetect ? (srvMatch ? 'tp' : 'fn') : (srvCats.length > 0 ? 'fp' : 'tn');

  bump(extStats, item.category, extOutcome);
  bump(srvStats, item.category, srvOutcome);
  bump(extStats, 'lang:' + item.language, extOutcome);
  bump(srvStats, 'lang:' + item.language, srvOutcome);

  perItem.push({
    id: item.id,
    category: item.category,
    language: item.language,
    expectedDetect: item.expectedDetect,
    extDetectedCategories: extCats,
    extOutcome,
    extLatencyMs: Number(extMs.toFixed(4)),
    srvDetectedCategories: srvCats,
    srvOutcome,
    srvLatencyMs: Number(srvMs.toFixed(4))
  });
}
const totalMs = performance.now() - t0;

function calcMetrics(statsObj) {
  const rows = {};
  let totTp = 0, totFp = 0, totTn = 0, totFn = 0;
  for (const [k, s] of Object.entries(statsObj)) {
    if (!k.startsWith('lang:')) { totTp += s.tp; totFp += s.fp; totTn += s.tn; totFn += s.fn; }
    const prec = (s.tp + s.fp) ? s.tp / (s.tp + s.fp) : null;
    const rec = (s.tp + s.fn) ? s.tp / (s.tp + s.fn) : null;
    const fpr = (s.fp + s.tn) ? s.fp / (s.fp + s.tn) : null;
    const fnr = (s.fn + s.tp) ? s.fn / (s.fn + s.tp) : null;
    rows[k] = {
      ...s,
      precision: prec !== null ? Number(prec.toFixed(4)) : 'N/A',
      recall: rec !== null ? Number(rec.toFixed(4)) : 'N/A',
      fpr: fpr !== null ? Number(fpr.toFixed(4)) : 'N/A',
      fnr: fnr !== null ? Number(fnr.toFixed(4)) : 'N/A'
    };
  }
  rows['OVERALL'] = {
    tp: totTp, fp: totFp, tn: totTn, fn: totFn,
    precision: (totTp + totFp) ? Number((totTp / (totTp + totFp)).toFixed(4)) : 0,
    recall: (totTp + totFn) ? Number((totTp / (totTp + totFn)).toFixed(4)) : 0,
    fpr: (totFp + totTn) ? Number((totFp / (totFp + totTn)).toFixed(4)) : 0,
    fnr: (totFn + totTp) ? Number((totFn / (totFn + totTp)).toFixed(4)) : 0
  };
  return rows;
}

const report = {
  executedAt: new Date().toISOString(),
  corpusSize: corpus.length,
  totalRuntimeMs: Number(totalMs.toFixed(3)),
  extensionDetectorMetrics: calcMetrics(extStats),
  serverOutboundDetectorMetrics: calcMetrics(srvStats),
  perItem
};

const outPath = 'docs/ai-guardian/production-readiness/evidence/dlp-corpus/dlp_eval_results.json';
const jsonStr = JSON.stringify(report, null, 2);
fs.writeFileSync(outPath, jsonStr, 'utf8');
const hash = crypto.createHash('sha256').update(jsonStr).digest('hex');
console.log('DLP_EVAL_SAVED:', outPath, 'SHA256:', hash);
console.log('EXT OVERALL:', JSON.stringify(report.extensionDetectorMetrics.OVERALL));
console.log('SRV OVERALL:', JSON.stringify(report.serverOutboundDetectorMetrics.OVERALL));
