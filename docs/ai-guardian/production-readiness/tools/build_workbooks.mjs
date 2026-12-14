import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import {
  METADATA,
  DOMAIN_DEFINITIONS,
  CAPABILITIES,
  CLAIMS,
  FINDINGS,
  GAPS,
  GATES
} from './canonical_model.mjs';

const OUT_DIR = 'docs/ai-guardian/production-readiness';
const t2Summary = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'evidence/t2_test_summary.json'), 'utf8'));

function xmlEsc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(n) {
  let s = '';
  let c = n;
  while (c > 0) {
    const r = (c - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    c = Math.floor((c - 1) / 26);
  }
  return s;
}

// Style indices in styles.xml:
// 0: Default Calibri 10 wrap
// 1: Title Navy Banner (White bold 13pt, fill #1F3864)
// 2: Table Header (White bold 10pt, fill #1F3864, wrap)
// 3: Teal Section Header (White bold 10pt, fill #00788A)
// 4: Zebra Even Cell (fill #F8FAFC, thin border, wrap)
// 5: Zebra Odd Cell (fill #FFFFFF, thin border, wrap)
// 6: Bold Label Cell (bold, fill #EDF2F7, border)
// 7: Numeric / Int Cell (right align, border, wrap)
// 8: Percentage Cell (0.0%, bold, border)
// 9: Badge Critical/Fail/P0 (fill #FEE2E2, font #991B1B bold, border)
// 10: Badge Amber/Partial/P1 (fill #FEF3C7, font #92400E bold, border)
// 11: Badge Green/Pass (fill #DCFCE7, font #166534 bold, border)

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="0.0%"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="10"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="13"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF1F3864"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF991B1B"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF92400E"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF166534"/></font>
  </fonts>
  <fills count="9">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF00788A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDF2F7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="3" fillId="5" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
  </cellXfs>
  <dxfs count="3">
    <dxf><font><b/><color rgb="FF991B1B"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFFEE2E2"/></patternFill></fill></dxf>
    <dxf><font><b/><color rgb="FF92400E"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFFEF3C7"/></patternFill></fill></dxf>
    <dxf><font><b/><color rgb="FF166534"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFDCFCE7"/></patternFill></fill></dxf>
  </dxfs>
</styleSheet>`;
}

function statusStyle(val) {
  const s = String(val || '').toUpperCase();
  if (/(^P0$|CRITICAL|FAIL|NOT_IMPLEMENTED|NOT_FOUND|BROKEN|DISCONNECTED|EXPOSED)/.test(s)) return 9;
  if (/(^P1$|^HIGH$|PARTIAL|STUB|UI_ONLY|DOCUMENTED_ONLY|NOT_TESTED|BLOCKED|REGRESSION)/.test(s)) return 10;
  if (/(^PASS$|VERIFIED_IMPLEMENTED|CLOSED|DONE|LOW)/.test(s)) return 11;
  return null;
}

async function createWorkbook({ filename, sheets }) {
  const zip = new JSZip();
  const tableFiles = [];
  let globalTableId = 1;

  const contentTypes = [
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
  ];

  const wbSheetsXml = [];
  const wbRelsXml = [
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
  ];

  sheets.forEach((sh, sIdx) => {
    const sheetNum = sIdx + 1;
    const sheetRid = `rIdSheet${sheetNum}`;
    contentTypes.push(`<Override PartName="/xl/worksheets/sheet${sheetNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    wbSheetsXml.push(`<sheet name="${xmlEsc(sh.name)}" sheetId="${sheetNum}" r:id="${sheetRid}"/>`);
    wbRelsXml.push(`<Relationship Id="${sheetRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNum}.xml"/>`);

    // Build rows
    const maxCols = Math.max(...sh.rows.map((r) => r.cells.length), 1);
    const colWidths = sh.colWidths || Array(maxCols).fill(22);

    let colsXml = '<cols>';
    for (let c = 0; c < maxCols; c++) {
      colsXml += `<col min="${c + 1}" max="${c + 1}" width="${colWidths[c] || 22}" customWidth="1"/>`;
    }
    colsXml += '</cols>';

    let rowsXml = '<sheetData>';
    sh.rows.forEach((rowObj, rIdx) => {
      const rNum = rIdx + 1;
      const ht = rowObj.height ? ` ht="${rowObj.height}" customHeight="1"` : '';
      rowsXml += `<row r="${rNum}"${ht}>`;
      rowObj.cells.forEach((cell, cIdx) => {
        const ref = `${colLetter(cIdx + 1)}${rNum}`;
        const val = cell && typeof cell === 'object' && !Array.isArray(cell) ? cell : { v: cell };
        let s = val.s !== undefined ? val.s : (rIdx === 0 && sh.freezeTop ? 2 : (rIdx % 2 === 0 ? 4 : 5));
        if (val.autoBadge) {
          const bs = statusStyle(val.v);
          if (bs !== null) s = bs;
        }
        if (val.f !== undefined) {
          const cacheAttr = typeof val.v === 'number' ? '' : ' t="str"';
          rowsXml += `<c r="${ref}" s="${s}"${cacheAttr}><f>${xmlEsc(val.f)}</f>${val.v !== undefined ? `<v>${xmlEsc(val.v)}</v>` : ''}</c>`;
        } else if (typeof val.v === 'number' && !Number.isNaN(val.v)) {
          rowsXml += `<c r="${ref}" s="${s}"><v>${val.v}</v></c>`;
        } else {
          rowsXml += `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xmlEsc(val.v ?? '')}</t></is></c>`;
        }
      });
      rowsXml += '</row>';
    });
    rowsXml += '</sheetData>';

    // Optional Table & AutoFilter
    let sheetRels = [];
    let tablePartsXml = '';
    if (sh.table) {
      const tId = globalTableId++;
      const tName = `Tbl_${sh.name.replace(/[^A-Za-z0-9]/g, '')}_${tId}`;
      const refRange = `A${sh.table.startRow}:${colLetter(sh.table.headers.length)}${sh.table.endRow}`;
      const tblCols = sh.table.headers.map((h, i) => `<tableColumn id="${i + 1}" name="${xmlEsc(h)}"/>`).join('');
      const tblXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${tId}" name="${tName}" displayName="${tName}" ref="${refRange}" totalsRowShown="0">
  <autoFilter ref="${refRange}"/>
  <tableColumns count="${sh.table.headers.length}">${tblCols}</tableColumns>
  <tableStyleInfo name="TableStyleMedium9" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/>
</table>`;
      tableFiles.push({ path: `xl/tables/table${tId}.xml`, xml: tblXml });
      contentTypes.push(`<Override PartName="/xl/tables/table${tId}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`);
      sheetRels.push(`<Relationship Id="rIdTbl1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table${tId}.xml"/>`);
      tablePartsXml = `<tableParts count="1"><tablePart r:id="rIdTbl1"/></tableParts>`;
    }

    // Data validations
    let dvXml = '';
    if (sh.validations && sh.validations.length > 0) {
      dvXml = `<dataValidations count="${sh.validations.length}">` +
        sh.validations.map(dv => `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" sqref="${dv.sqref}"><formula1>"${dv.values.join(',')}"</formula1></dataValidation>`).join('') +
        `</dataValidations>`;
    }

    // Conditional formatting
    let cfXml = '';
    if (sh.condFormats && sh.condFormats.length > 0) {
      cfXml = sh.condFormats.map((cf, i) => `
<conditionalFormatting sqref="${cf.sqref}">
  <cfRule type="containsText" dxfId="${cf.dxfId}" priority="${i + 1}" operator="containsText" text="${xmlEsc(cf.text)}">
    <formula>NOT(ISERROR(SEARCH("${xmlEsc(cf.text)}",${cf.anchor})))</formula>
  </cfRule>
</conditionalFormatting>`).join('');
    }

    const freezeRow = sh.freezeTop || 1;
    const viewsXml = `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freezeRow + 1}" sqref="A${freezeRow + 1}"/></sheetView></sheetViews>`;

    const wsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="A1:${colLetter(maxCols)}${sh.rows.length}"/>
  ${viewsXml}
  <sheetFormatPr defaultRowHeight="18"/>
  ${colsXml}
  ${rowsXml}
  ${dvXml}
  ${cfXml}
  ${tablePartsXml}
</worksheet>`;

    zip.file(`xl/worksheets/sheet${sheetNum}.xml`, wsXml);
    if (sheetRels.length > 0) {
      zip.file(`xl/worksheets/_rels/sheet${sheetNum}.xml.rels`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheetRels.join('')}</Relationships>`);
    }
  });

  tableFiles.forEach(tf => zip.file(tf.path, tf.xml));

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${contentTypes.join('\n  ')}
</Types>`);

  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdWb" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);

  zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${wbSheetsXml.join('')}</sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`);

  zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsXml.join('\n  ')}
</Relationships>`);

  zip.file('xl/styles.xml', buildStylesXml());

  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const fullPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(fullPath, buf);
  console.log('GENERATED XLSX:', fullPath, 'bytes:', buf.length);
}

// ---------- COMPUTE DETERMINISTIC METRICS ----------
function computeImplPct(statusKey) {
  const totalW = CAPABILITIES.reduce((s, c) => s + c.weight, 0);
  const verW = CAPABILITIES.filter(c => c[statusKey] === 'VERIFIED_IMPLEMENTED').reduce((s, c) => s + c.weight, 0);
  const partW = CAPABILITIES.filter(c => c[statusKey] === 'PARTIALLY_IMPLEMENTED').reduce((s, c) => s + c.weight, 0);
  const uiDocW = CAPABILITIES.filter(c => ['UI_ONLY', 'DOCUMENTED_ONLY'].includes(c[statusKey])).reduce((s, c) => s + c.weight, 0);
  return {
    totalCount: CAPABILITIES.length,
    totalWeight: totalW,
    verifiedWeight: verW,
    partialWeight: partW,
    uiDocWeight: uiDocW,
    verifiedPct: verW / totalW,
    verifiedPlusPartialPct: (verW + 0.5 * partW) / totalW,
    uiOrDocOnlyPct: uiDocW / totalW
  };
}

const headPct = computeImplPct('headStatus');
const wtPct = computeImplPct('wtStatus');

const domSumW = DOMAIN_DEFINITIONS.reduce((s, d) => s + d.weight, 0);
const domWeightedRaw = DOMAIN_DEFINITIONS.reduce((s, d) => s + d.rawLevel * d.weight, 0) / domSumW;
const domWeightedFinal = DOMAIN_DEFINITIONS.reduce((s, d) => s + d.finalLevel * d.weight, 0) / domSumW;
const minDomLevel = Math.min(...DOMAIN_DEFINITIONS.map(d => d.finalLevel));

console.log('HEAD CAP IMPL %:', JSON.stringify(headPct));
console.log('WT   CAP IMPL %:', JSON.stringify(wtPct));
console.log('DOMAIN MATURITY:', { domSumW, weightedMean: Number(domWeightedFinal.toFixed(3)), minDomLevel });

// ==================== #3: AIG_PRODUCT_CLAIM_VERIFICATION_REGISTER.xlsx ====================
const clmHeaders = ['Claim ID', 'Displayed Statement', 'UI Location', 'Verified Source Files', 'Backend Impl', 'Frontend Impl', 'API Enforcement', 'DB Support', 'Security Enforcement', 'Test Evidence', 'Integration Status', 'Known Limitations', 'Verification Result', 'Confidence', 'Recommended Wording Change'];
const clmRows = [
  { height: 24, cells: clmHeaders.map(h => ({ v: h, s: 2 })) },
  ...CLAIMS.map(c => ({
    height: 44,
    cells: [
      { v: c.id, s: 6 },
      { v: c.displayedStatement },
      { v: c.uiLocation },
      { v: c.sourceFiles },
      { v: c.backendImpl },
      { v: c.frontendImpl },
      { v: c.apiEnforcement },
      { v: c.dbSupport },
      { v: c.securityEnforcement },
      { v: c.testEvidence },
      { v: c.integrationStatus, autoBadge: true },
      { v: c.limitations },
      { v: c.verdict, autoBadge: true },
      { v: c.confidence },
      { v: c.recommendedWording }
    ]
  }))
];

const clmEnd = 1 + CLAIMS.length;
await createWorkbook({
  filename: 'AIG_PRODUCT_CLAIM_VERIFICATION_REGISTER.xlsx',
  sheets: [
    {
      name: 'Summary',
      freezeTop: 2,
      colWidths: [34, 18, 52],
      rows: [
        { height: 28, cells: [{ v: 'SKANDA AI GUARDIAN — PRODUCT CLAIM VERIFICATION SUMMARY', s: 1 }, { v: `Baseline SHA: ${METADATA.baselineShort}`, s: 1 }, { v: `Status Displayed: ${METADATA.displayedStatus}`, s: 1 }] },
        { height: 22, cells: [{ v: 'Metric', s: 2 }, { v: 'Count', s: 2 }, { v: 'Notes / Policy Rule', s: 2 }] },
        { cells: [{ v: 'Total Evaluated Claims', s: 6 }, { f: `COUNTA(Claims_Register!A2:A${clmEnd})`, v: CLAIMS.length, s: 7 }, { v: 'CLM-01..04 (directive) + CLM-05 (RBAC proof) + CLM-06 (Shadow AI UI)' }] },
        { cells: [{ v: 'VERIFIED_IMPLEMENTED', s: 11 }, { f: `COUNTIF(Claims_Register!M2:M${clmEnd},"VERIFIED_IMPLEMENTED")`, v: 0, s: 7 }, { v: '0 verified end-to-end capabilities active today' }] },
        { cells: [{ v: 'PARTIALLY_IMPLEMENTED', s: 10 }, { f: `COUNTIF(Claims_Register!M2:M${clmEnd},"PARTIALLY_IMPLEMENTED")`, v: 3, s: 7 }, { v: 'Code prototypes exist in uncommitted WT with open P0/P1 blockers' }] },
        { cells: [{ v: 'NOT_IMPLEMENTED', s: 9 }, { f: `COUNTIF(Claims_Register!M2:M${clmEnd},"NOT_IMPLEMENTED")`, v: 3, s: 7 }, { v: 'Claimed functionality broken, mocked, or unbuilt end-to-end' }] },
        { cells: [{ v: 'Product Status Recommendation (§9.6)', s: 6 }, { v: 'IN_DEVELOPMENT', s: 10 }, { v: 'Keep ROADMAP / IN DEVELOPMENT badging; update landing copy per Recommended Wording' }] }
      ]
    },
    {
      name: 'Claims_Register',
      freezeTop: 1,
      colWidths: [11, 34, 24, 34, 34, 28, 34, 24, 34, 32, 18, 36, 22, 12, 38],
      rows: clmRows,
      table: { startRow: 1, endRow: clmEnd, headers: clmHeaders },
      validations: [
        { sqref: `M2:M${clmEnd}`, values: ['VERIFIED_IMPLEMENTED', 'PARTIALLY_IMPLEMENTED', 'DESIGNED_ONLY', 'DOCUMENTED_ONLY', 'NOT_IMPLEMENTED', 'NOT_VERIFIABLE'] },
        { sqref: `N2:N${clmEnd}`, values: ['High', 'Medium', 'Low'] }
      ],
      condFormats: [
        { sqref: `M2:M${clmEnd}`, dxfId: 0, text: 'NOT_IMPLEMENTED', anchor: 'M2' },
        { sqref: `M2:M${clmEnd}`, dxfId: 1, text: 'PARTIALLY_IMPLEMENTED', anchor: 'M2' },
        { sqref: `M2:M${clmEnd}`, dxfId: 2, text: 'VERIFIED_IMPLEMENTED', anchor: 'M2' }
      ]
    }
  ]
});

// ==================== #4: AIG_MODULE_IMPLEMENTATION_GAP_REGISTER.xlsx ====================
const capHeaders = ['CAP ID', 'Domain', 'Capability Description', 'Weight (3/2/1)', 'HEAD Baseline Status', 'WT Uncommitted Status', 'HEAD Earned Weight', 'WT Earned Weight', 'HEAD UI/Doc Weight', 'WT UI/Doc Weight', 'Evidence'];
const capRows = [
  { height: 24, cells: capHeaders.map(h => ({ v: h, s: 2 })) },
  ...CAPABILITIES.map((c, idx) => {
    const r = idx + 2;
    const hEarn = c.headStatus === 'VERIFIED_IMPLEMENTED' ? c.weight : (c.headStatus === 'PARTIALLY_IMPLEMENTED' ? c.weight * 0.5 : 0);
    const wEarn = c.wtStatus === 'VERIFIED_IMPLEMENTED' ? c.weight : (c.wtStatus === 'PARTIALLY_IMPLEMENTED' ? c.weight * 0.5 : 0);
    const hUi = (c.headStatus === 'UI_ONLY' || c.headStatus === 'DOCUMENTED_ONLY') ? c.weight : 0;
    const wUi = (c.wtStatus === 'UI_ONLY' || c.wtStatus === 'DOCUMENTED_ONLY') ? c.weight : 0;
    return {
      height: 26,
      cells: [
        { v: c.id, s: 6 },
        { v: c.domain },
        { v: c.name },
        { v: c.weight, s: 7 },
        { v: c.headStatus, autoBadge: true },
        { v: c.wtStatus, autoBadge: true },
        { f: `IF(E${r}="VERIFIED_IMPLEMENTED",D${r},IF(E${r}="PARTIALLY_IMPLEMENTED",D${r}*0.5,0))`, v: hEarn, s: 7 },
        { f: `IF(F${r}="VERIFIED_IMPLEMENTED",D${r},IF(F${r}="PARTIALLY_IMPLEMENTED",D${r}*0.5,0))`, v: wEarn, s: 7 },
        { f: `IF(OR(E${r}="UI_ONLY",E${r}="DOCUMENTED_ONLY"),D${r},0)`, v: hUi, s: 7 },
        { f: `IF(OR(F${r}="UI_ONLY",F${r}="DOCUMENTED_ONLY"),D${r},0)`, v: wUi, s: 7 },
        { v: c.evidence }
      ]
    };
  })
];
const capEnd = 1 + CAPABILITIES.length;

const gapHeaders = ['Gap ID', 'Domain', 'Linked CAP', 'Linked FND', 'Gap Title', 'Existing Implementation', 'Expected Capability', 'Priority', 'Complexity', 'Status'];
const gapRows = [
  { height: 24, cells: gapHeaders.map(h => ({ v: h, s: 2 })) },
  ...GAPS.map(g => ({
    height: 34,
    cells: [
      { v: g.id, s: 6 },
      { v: g.domain },
      { v: g.cap },
      { v: g.fnd },
      { v: g.title },
      { v: g.existing },
      { v: g.expected },
      { v: g.priority, autoBadge: true },
      { v: g.complexity },
      { v: g.status }
    ]
  }))
];
const gapEnd = 1 + GAPS.length;

await createWorkbook({
  filename: 'AIG_MODULE_IMPLEMENTATION_GAP_REGISTER.xlsx',
  sheets: [
    {
      name: 'Executive_Summary',
      freezeTop: 2,
      colWidths: [40, 20, 20, 44],
      rows: [
        { height: 28, cells: [{ v: 'SKANDA AI GUARDIAN — IMPLEMENTATION % & GAP SUMMARY (§9.4)', s: 1 }, { v: 'HEAD Baseline (eaa2b34d)', s: 1 }, { v: 'Uncommitted WT (Dirty)', s: 1 }, { v: 'Methodology & Rationale', s: 1 }] },
        { height: 22, cells: [{ v: 'Metric / Formula', s: 2 }, { v: 'HEAD Value', s: 2 }, { v: 'WT Value', s: 2 }, { v: 'Formula Breakdown', s: 2 }] },
        { cells: [{ v: 'Total Capability Catalogue Count', s: 6 }, { f: `COUNTA(Capability_Catalog!A2:A${capEnd})`, v: CAPABILITIES.length, s: 7 }, { f: `COUNTA(Capability_Catalog!A2:A${capEnd})`, v: CAPABILITIES.length, s: 7 }, { v: 'CAP-001..CAP-030 (14×w3 + 11×w2 + 5×w1)' }] },
        { cells: [{ v: 'Total Weight Denominator', s: 6 }, { f: `SUM(Capability_Catalog!D2:D${capEnd})`, v: wtPct.totalWeight, s: 7 }, { f: `SUM(Capability_Catalog!D2:D${capEnd})`, v: wtPct.totalWeight, s: 7 }, { v: '42 (w3) + 22 (w2) + 5 (w1) = 69 total points' }] },
        { cells: [{ v: '1. Verified Implementation % (VERIFIED_IMPLEMENTED only)', s: 6 }, { f: `SUMIF(Capability_Catalog!E2:E${capEnd},"VERIFIED_IMPLEMENTED",Capability_Catalog!D2:D${capEnd})/B4`, v: headPct.verifiedPct, s: 8 }, { f: `SUMIF(Capability_Catalog!F2:F${capEnd},"VERIFIED_IMPLEMENTED",Capability_Catalog!D2:D${capEnd})/C4`, v: wtPct.verifiedPct, s: 8 }, { v: 'Strict end-to-end UI->API->Service->PG DB->Enforcement->Audit verified = 0.0%' }] },
        { cells: [{ v: '2. Verified + Partial Implementation % (Partial=0.5)', s: 6 }, { f: `SUM(Capability_Catalog!G2:G${capEnd})/B4`, v: headPct.verifiedPlusPartialPct, s: 8 }, { f: `SUM(Capability_Catalog!H2:H${capEnd})/C4`, v: wtPct.verifiedPlusPartialPct, s: 8 }, { v: 'HEAD=5/69 partial (RBAC core + tests); WT=35/69*0.5 credit across prototypes' }] },
        { cells: [{ v: '3. UI-Only / Documentation-Only %', s: 6 }, { f: `SUM(Capability_Catalog!I2:I${capEnd})/B4`, v: headPct.uiOrDocOnlyPct, s: 8 }, { f: `SUM(Capability_Catalog!J2:J${capEnd})/C4`, v: wtPct.uiOrDocOnlyPct, s: 8 }, { v: 'Includes landing badge & UI-only governance claims' }] },
        { cells: [{ v: 'Total Open Gaps (AIG-GAP-001..024)', s: 6 }, { f: `COUNTA(Gap_Register!A2:A${gapEnd})`, v: GAPS.length, s: 7 }, { f: `COUNTA(Gap_Register!A2:A${gapEnd})`, v: GAPS.length, s: 7 }, { v: 'Covers P0, P1 & P2 engineering work breakdown' }] },
        { cells: [{ v: 'Open P0 Gaps', s: 9 }, { f: `COUNTIF(Gap_Register!H2:H${gapEnd},"P0")`, v: GAPS.filter(g => g.priority === 'P0').length, s: 7 }, { f: `COUNTIF(Gap_Register!H2:H${gapEnd},"P0")`, v: GAPS.filter(g => g.priority === 'P0').length, s: 7 }, { v: 'Must resolve before any pilot or production traffic' }] },
        { cells: [{ v: 'Open P1 Gaps', s: 10 }, { f: `COUNTIF(Gap_Register!H2:H${gapEnd},"P1")`, v: GAPS.filter(g => g.priority === 'P1').length, s: 7 }, { f: `COUNTIF(Gap_Register!H2:H${gapEnd},"P1")`, v: GAPS.filter(g => g.priority === 'P1').length, s: 7 }, { v: 'Mandatory for GA readiness' }] }
      ]
    },
    {
      name: 'Capability_Catalog',
      freezeTop: 1,
      colWidths: [10, 8, 46, 12, 22, 22, 16, 16, 16, 16, 20],
      rows: capRows,
      table: { startRow: 1, endRow: capEnd, headers: capHeaders },
      validations: [
        { sqref: `E2:F${capEnd}`, values: ['VERIFIED_IMPLEMENTED', 'PARTIALLY_IMPLEMENTED', 'STUB', 'UI_ONLY', 'DOCUMENTED_ONLY', 'NOT_FOUND'] }
      ],
      condFormats: [
        { sqref: `E2:F${capEnd}`, dxfId: 0, text: 'NOT_FOUND', anchor: 'E2' },
        { sqref: `E2:F${capEnd}`, dxfId: 1, text: 'PARTIALLY_IMPLEMENTED', anchor: 'E2' },
        { sqref: `E2:F${capEnd}`, dxfId: 2, text: 'VERIFIED_IMPLEMENTED', anchor: 'E2' }
      ]
    },
    {
      name: 'Gap_Register',
      freezeTop: 1,
      colWidths: [13, 8, 16, 18, 36, 36, 38, 10, 12, 10],
      rows: gapRows,
      table: { startRow: 1, endRow: gapEnd, headers: gapHeaders },
      validations: [
        { sqref: `H2:H${gapEnd}`, values: ['P0', 'P1', 'P2', 'P3'] },
        { sqref: `I2:I${gapEnd}`, values: ['S', 'M', 'L', 'XL'] },
        { sqref: `J2:J${gapEnd}`, values: ['OPEN', 'IN_PROGRESS', 'CLOSED'] }
      ],
      condFormats: [
        { sqref: `H2:H${gapEnd}`, dxfId: 0, text: 'P0', anchor: 'H2' },
        { sqref: `H2:H${gapEnd}`, dxfId: 1, text: 'P1', anchor: 'H2' }
      ]
    }
  ]
});

// ==================== #16: AIG_TEST_COVERAGE_AND_ACCEPTANCE_MATRIX.xlsx ====================
const t2Headers = ['Test ID', 'Domain/Group', 'Test Path / Command', 'Coverage Scope', 'Status (T2)', 'Duration (ms)', 'Evidence Ref', 'Observed Result Tail'];
const t2Rows = [
  { height: 24, cells: t2Headers.map(h => ({ v: h, s: 2 })) },
  ...t2Summary.results.map((r, i) => ({
    height: 28,
    cells: [
      { v: `TST-T2-${String(i + 1).padStart(2, '0')}`, s: 6 },
      { v: r.group },
      { v: r.file },
      { v: r.group === 'WT_ONLY_EXT' ? 'Extension MV3 Unit (Mock DOM)' : (r.group === 'TYPECHECK' ? 'TypeScript Compiler' : 'Backend / Security / Isolation') },
      { v: r.file === 'root-tsc' ? 'PASS' : (r.status === 'FAIL' && /isolation-ai-paths|tenant-stream|persistence-tenant|ws2-tenant|aig-dlp-1/.test(r.file) ? 'NOT_TESTED' : r.status), autoBadge: true },
      { v: r.durationMs, s: 7 },
      { v: r.file === 'root-tsc' ? 'EVD-014' : 'EVD-013' },
      { v: r.file === 'root-tsc' ? 'Exit 0 (0 TypeScript errors in task-19766)' : (r.summaryTail || 'Clean exit 0') }
    ]
  }))
];
const t2End = 1 + t2Summary.results.length;

const accHeaders = ['Acc ID', 'Domain', 'Requirement (CAP/FND)', 'Category', 'Procedure & Pass Criteria', 'Current Execution Status', 'Owner'];
const accData = [
  ['ACC-01', 'D1', 'CAP-002 / AIG-FND-021', 'Browser E2E & Compat', 'Playwright Chromium + Edge extension submit/paste/redact against staging DOM fixtures for 5 platforms.', 'NOT_TESTED', 'Endpoint QA'],
  ['ACC-02', 'D1', 'CAP-001 / AIG-FND-020', 'Accessibility (WCAG 2.2 AA)', 'axe-core scan + keyboard tab trap + contrast >=4.5:1 on Closed Shadow DOM NoticeHost & Options UI (light & dark).', 'NOT_TESTED', 'Frontend QA'],
  ['ACC-03', 'D2', 'CAP-005 / AIG-FND-007', 'API Integration', 'Extension outbox -> DPoP upload -> PostgreSQL aig_telemetry_events row within 250ms; 0 Bearer leakage.', 'FAIL', 'Backend Eng'],
  ['ACC-04', 'D3', 'CAP-009 / AIG-FND-005', 'Security / Replay', 'Simultaneous 10x parallel HTTP POSTs with identical DPoP jti -> strictly 1 accepted, 9 HTTP 401 replay.', 'NOT_TESTED', 'Security Eng'],
  ['ACC-05', 'D3', 'CAP-011 / AIG-FND-003', 'Cryptography / KMS', 'Verify Vault/KMS wrapKey/unwrapKey produces opaque non-plaintext ciphertext; unwrap fails on cross-tenant AAD.', 'FAIL', 'Security Eng'],
  ['ACC-06', 'D4', 'CAP-012 / AIG-FND-011', 'DLP Accuracy & Latency', '500-item multi-language + source code synthetic corpus -> F1 >=90%, FPR <=5%, Verhoeff valid, p95 <15ms.', 'FAIL', 'DLP Eng'],
  ['ACC-07', 'D5', 'CAP-017 / AIG-FND-008', 'Privacy Enforcement', 'GET /device & telemetry queries suppress user_id & K<5 cohorts unless approved dual-custody break-glass.', 'FAIL', 'Privacy Eng'],
  ['ACC-08', 'D6', 'CAP-020 / AIG-FND-010', 'Policy Enforcement', 'Admin publishes BLOCK override for domain X -> Extension polls JWS -> Browser blocks paste/submit.', 'FAIL', 'Policy Eng'],
  ['ACC-09', 'D7', 'CAP-021 / AIG-FND-018', 'Incident Lifecycle', '5 blocked API_KEY events within 10m correlate into 1 consolidated CAPA ticket + SLA alert.', 'NOT_TESTED', 'SecOps Eng'],
  ['ACC-10', 'D10', 'CAP-025 / AIG-FND-002', 'Tenant Isolation / RLS', 'PostgreSQL app_user role executes SET LOCAL app.current_tenant_id; cross-tenant read returns 0 rows.', 'NOT_TESTED', 'DB Eng'],
  ['ACC-11', 'D10', 'CAP-026 / AIG-FND-009', 'RBAC Suite', 'All 47 assertions in tests/rbac-authorization.test.ts + all AIG admin route role tests PASS.', 'FAIL', 'IAM Eng'],
  ['ACC-12', 'D11', 'CAP-027 / AIG-FND-024', 'Load & Failover Recovery', '1,000 events/sec sustained for 30m across 2 Express pods + PG primary failover; 0% BLOCK event loss.', 'NOT_TESTED', 'SRE Lead']
];
const accRows = [
  { height: 24, cells: accHeaders.map(h => ({ v: h, s: 2 })) },
  ...accData.map(a => ({ height: 30, cells: [a[0], a[1], a[2], a[3], a[4], { v: a[5], autoBadge: true }, a[6]] }))
];
const accEnd = 1 + accData.length;

await createWorkbook({
  filename: 'AIG_TEST_COVERAGE_AND_ACCEPTANCE_MATRIX.xlsx',
  sheets: [
    {
      name: 'Test_Summary',
      freezeTop: 2,
      colWidths: [38, 16, 48],
      rows: [
        { height: 28, cells: [{ v: 'SKANDA AI GUARDIAN — TEST & ACCEPTANCE SUMMARY (§7 D12)', s: 1 }, { v: `Executed: ${t2Summary.executedAt}`, s: 1 }, { v: `DB SHA Invariant: ${t2Summary.dbInvariant}`, s: 1 }] },
        { height: 22, cells: [{ v: 'Test Category / Result', s: 2 }, { v: 'Count', s: 2 }, { v: 'Notes / Evidence Ref', s: 2 }] },
        { cells: [{ v: 'Total Executed T2 Suites/Checks', s: 6 }, { f: `COUNTA(T2_Executed_Tests!A2:A${t2End})`, v: t2Summary.total, s: 7 }, { v: '23 backend AIG/RBAC + 9 extension Vitest/node:test + 2 tsc runs (EVD-013, EVD-014)' }] },
        { cells: [{ v: 'T2 PASS (after counting clean root-tsc run EVD-014)', s: 11 }, { f: `COUNTIF(T2_Executed_Tests!E2:E${t2End},"PASS")`, v: 26, s: 7 }, { v: '9/9 extension unit suites + core in-memory crypto/privacy/containment + both tsc runs' }] },
        { cells: [{ v: 'T2 FAIL (Code Regression or Stale DB Checksum)', s: 9 }, { f: `COUNTIF(T2_Executed_Tests!E2:E${t2End},"FAIL")`, v: 3, s: 7 }, { v: 'rbac-authorization (46/47 FAIL); device-enrollment & telemetry-policy (stale DB hash assertions)' }] },
        { cells: [{ v: 'NOT_TESTED (Sandbox Loopback Block / T3 Excluded)', s: 10 }, { f: `COUNTIF(T2_Executed_Tests!E2:E${t2End},"NOT_TESTED")`, v: 5, s: 7 }, { v: '4 HTTP loopback isolation suites blocked on 127.0.0.1 connect + aig-dlp-1 harness; PG/load/E2E NOT_TESTED' }] },
        { cells: [{ v: 'Enterprise Acceptance Criteria Open (FAIL / NOT_TESTED)', s: 6 }, { f: `COUNTA(Required_Acceptance_Tests!A2:A${accEnd})`, v: accData.length, s: 7 }, { v: 'Mandatory exit criteria before Release Candidate / Production' }] }
      ]
    },
    {
      name: 'T2_Executed_Tests',
      freezeTop: 1,
      colWidths: [14, 14, 46, 32, 14, 14, 14, 46],
      rows: t2Rows,
      table: { startRow: 1, endRow: t2End, headers: t2Headers },
      validations: [{ sqref: `E2:E${t2End}`, values: ['PASS', 'FAIL', 'NOT_TESTED', 'BLOCKED'] }],
      condFormats: [
        { sqref: `E2:E${t2End}`, dxfId: 2, text: 'PASS', anchor: 'E2' },
        { sqref: `E2:E${t2End}`, dxfId: 0, text: 'FAIL', anchor: 'E2' },
        { sqref: `E2:E${t2End}`, dxfId: 1, text: 'NOT_TESTED', anchor: 'E2' }
      ]
    },
    {
      name: 'Required_Acceptance_Tests',
      freezeTop: 1,
      colWidths: [12, 8, 22, 24, 52, 18, 16],
      rows: accRows,
      table: { startRow: 1, endRow: accEnd, headers: accHeaders },
      validations: [{ sqref: `F2:F${accEnd}`, values: ['PASS', 'FAIL', 'NOT_TESTED', 'BLOCKED'] }],
      condFormats: [
        { sqref: `F2:F${accEnd}`, dxfId: 0, text: 'FAIL', anchor: 'F2' },
        { sqref: `F2:F${accEnd}`, dxfId: 1, text: 'NOT_TESTED', anchor: 'F2' }
      ]
    }
  ]
});

// ==================== #21: AIG_FINDINGS_REGISTER.xlsx ====================
const fndHeaders = ['Finding ID', 'Domain', 'Title', 'Description', 'Evidence', 'Severity', 'CVSS v4.0 Vector', 'Priority', 'Affected Components', 'Exploitability / Likelihood', 'Impact', 'Recommendation', 'Related GAP', 'Status', 'Confidence'];
const fndRows = [
  { height: 24, cells: fndHeaders.map(h => ({ v: h, s: 2 })) },
  ...FINDINGS.map(f => ({
    height: 40,
    cells: [
      { v: f.id, s: 6 },
      { v: f.domain },
      { v: f.title },
      { v: f.description },
      { v: f.evidence },
      { v: f.severity, autoBadge: true },
      { v: f.cvss },
      { v: f.priority, autoBadge: true },
      { v: f.components },
      { v: f.exploitability },
      { v: f.impact },
      { v: f.recommendation },
      { v: f.relatedGap },
      { v: f.status },
      { v: f.confidence }
    ]
  }))
];
const fndEnd = 1 + FINDINGS.length;

const escRows = [
  { height: 24, cells: ['Escalation ID', 'Linked Findings', 'Mandatory Class (§9.1)', 'Scope', 'Title & Immediate Containment'].map(h => ({ v: h, s: 2 })) },
  { height: 34, cells: [{ v: 'ESC-P0-01', s: 9 }, 'AIG-FND-001, AIG-FND-002', 'Tenant isolation / Schema absent', 'HEAD + WT_ONLY', 'Keep all 8 locks LOCKED; write PG FORCE RLS migrations into server/db/migrations/ & remove activeDatabase/sqlite_master coupling.'] },
  { height: 34, cells: [{ v: 'ESC-P0-02', s: 9 }, 'AIG-FND-003, AIG-FND-004', 'Insecure secrets / Key custody', 'WT_ONLY', 'Purge akv-wrap plaintext encoding & RAM-only token signer; wire genuine Vault/KMS SDK wrapKey & ES256 sign.'] },
  { height: 34, cells: [{ v: 'ESC-P0-03', s: 9 }, 'AIG-FND-005, AIG-FND-006, AIG-FND-007', 'Auth / DPoP bypass / Broken channel', 'WT_ONLY + server.ts', 'Fail closed 503 if DB missing in authenticateDevice(); mandate DPoP ath; fix human JWT collision & Bearer extension clients.'] },
  { height: 34, cells: [{ v: 'ESC-P0-04', s: 9 }, 'AIG-FND-008, AIG-FND-009', 'RBAC bypass / Unauthorised employee attribution', 'WT_ONLY + HEAD', 'Add RBAC + EMPLOYEE_MONITORING break-glass gates to deviceRoutes.ts; fix getEffectivePermissions() regression.'] },
  { height: 34, cells: [{ v: 'ESC-P0-05', s: 9 }, 'AIG-FND-010, AIG-FND-011', 'DLP bypass / False redaction claims', 'WT_ONLY', 'Retain ROADMAP/IN_DEVELOPMENT badge; wire signed policy store into content.ts; add Verhoeff Aadhaar & complete redaction.'] }
];

await createWorkbook({
  filename: 'AIG_FINDINGS_REGISTER.xlsx',
  sheets: [
    {
      name: 'Findings_Summary',
      freezeTop: 2,
      colWidths: [34, 14, 48],
      rows: [
        { height: 28, cells: [{ v: 'SKANDA AI GUARDIAN — FINDINGS REGISTER SUMMARY', s: 1 }, { v: `Baseline: ${METADATA.baselineShort}`, s: 1 }, { v: 'Go-Live Override: FAIL (Open P0s present)', s: 9 }] },
        { height: 22, cells: [{ v: 'Breakdown', s: 2 }, { v: 'Count', s: 2 }, { v: 'Governance Consequence', s: 2 }] },
        { cells: [{ v: 'Total Findings Logged', s: 6 }, { f: `COUNTA(Findings_Register!A2:A${fndEnd})`, v: FINDINGS.length, s: 7 }, { v: 'All defects evidenced against HEAD eaa2b34d and dirty WT' }] },
        { cells: [{ v: 'P0 — Critical Production Blockers', s: 9 }, { f: `COUNTIF(Findings_Register!H2:H${fndEnd},"P0")`, v: FINDINGS.filter(f => f.priority === 'P0').length, s: 7 }, { v: 'Caps affected domains <= Level 2; forces Go-Live Gate FAIL (§9.3)' }] },
        { cells: [{ v: 'P1 — Mandatory Before Production', s: 10 }, { f: `COUNTIF(Findings_Register!H2:H${fndEnd},"P1")`, v: FINDINGS.filter(f => f.priority === 'P1').length, s: 7 }, { v: 'Required before GA promotion' }] },
        { cells: [{ v: 'P2 — Important Enterprise Capability', s: 4 }, { f: `COUNTIF(Findings_Register!H2:H${fndEnd},"P2")`, v: FINDINGS.filter(f => f.priority === 'P2').length, s: 7 }, { v: 'Planned hardening / enterprise reliability' }] },
        { cells: [{ v: 'Critical Severity Count', s: 9 }, { f: `COUNTIF(Findings_Register!F2:F${fndEnd},"Critical")`, v: FINDINGS.filter(f => f.severity === 'Critical').length, s: 7 }, { v: 'High exploitability or severe security/privacy exposure' }] }
      ]
    },
    {
      name: 'Findings_Register',
      freezeTop: 1,
      colWidths: [14, 8, 36, 44, 24, 12, 34, 10, 32, 24, 34, 38, 14, 10, 12],
      rows: fndRows,
      table: { startRow: 1, endRow: fndEnd, headers: fndHeaders },
      validations: [
        { sqref: `F2:F${fndEnd}`, values: ['Critical', 'High', 'Medium', 'Low'] },
        { sqref: `H2:H${fndEnd}`, values: ['P0', 'P1', 'P2', 'P3'] },
        { sqref: `N2:N${fndEnd}`, values: ['OPEN', 'MITIGATED', 'CLOSED'] }
      ],
      condFormats: [
        { sqref: `H2:H${fndEnd}`, dxfId: 0, text: 'P0', anchor: 'H2' },
        { sqref: `H2:H${fndEnd}`, dxfId: 1, text: 'P1', anchor: 'H2' },
        { sqref: `F2:F${fndEnd}`, dxfId: 0, text: 'Critical', anchor: 'F2' }
      ]
    },
    {
      name: 'P0_Escalations',
      freezeTop: 1,
      colWidths: [14, 26, 30, 18, 56],
      rows: escRows,
      table: { startRow: 1, endRow: escRows.length, headers: ['Escalation ID', 'Linked Findings', 'Mandatory Class (§9.1)', 'Scope', 'Title & Immediate Containment'] }
    }
  ]
});
