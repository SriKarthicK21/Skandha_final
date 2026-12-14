import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const files = [
  'AIG_PRODUCT_CLAIM_VERIFICATION_REGISTER.xlsx',
  'AIG_MODULE_IMPLEMENTATION_GAP_REGISTER.xlsx',
  'AIG_TEST_COVERAGE_AND_ACCEPTANCE_MATRIX.xlsx',
  'AIG_FINDINGS_REGISTER.xlsx'
];

const dir = 'docs/ai-guardian/production-readiness';
let allOk = true;

for (const f of files) {
  const full = path.join(dir, f);
  const buf = fs.readFileSync(full);
  const zip = await JSZip.loadAsync(buf);
  const entries = Object.keys(zip.files);

  const wbXml = await zip.file('xl/workbook.xml').async('string');
  const hasCalc = wbXml.includes('fullCalcOnLoad="1"');
  const sheetEntries = entries.filter(e => /^xl\/worksheets\/sheet\d+\.xml$/.test(e));
  const tableEntries = entries.filter(e => /^xl\/tables\/table\d+\.xml$/.test(e));

  let frozenCount = 0;
  let dvCount = 0;
  let cfCount = 0;
  let formulaCount = 0;
  let tblPartCount = 0;
  let xmlBalanced = true;

  for (const se of sheetEntries) {
    const sXml = await zip.file(se).async('string');
    if (sXml.includes('state="frozen"')) frozenCount++;
    if (sXml.includes('<dataValidations')) dvCount++;
    if (sXml.includes('<conditionalFormatting')) cfCount++;
    if (sXml.includes('<tableParts')) tblPartCount++;
    const fMatches = sXml.match(/<f>/g);
    if (fMatches) formulaCount += fMatches.length;
    if (!sXml.startsWith('<?xml') || !sXml.trim().endsWith('</worksheet>')) xmlBalanced = false;
    if (/>undefined</.test(sXml) || />NaN</.test(sXml)) xmlBalanced = false;
  }

  const ok = hasCalc && sheetEntries.length >= 2 && tableEntries.length >= 1 && frozenCount === sheetEntries.length && dvCount >= 1 && cfCount >= 1 && formulaCount >= 3 && xmlBalanced;
  if (!ok) allOk = false;
  console.log(`${ok ? 'VALID' : 'INVALID'} ${f} | sheets=${sheetEntries.length} tables=${tableEntries.length} tblParts=${tblPartCount} frozen=${frozenCount} dv=${dvCount} cf=${cfCount} formulas=${formulaCount} fullCalc=${hasCalc}`);
}

if (!allOk) process.exit(1);
console.log('ALL 4 OOXML WORKBOOKS RE-OPENED & VERIFIED!');
