// ============================================================================
// SKANDA ENTERPRISE LOGIN COLOUR ENHANCEMENT AUDIT SUITE
// Path: scripts/validateLoginColours.ts
// ============================================================================

import { readFileSync } from 'fs';

let totalChecks = 0;
let passedChecks = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalChecks++;
  if (condition) {
    passedChecks++;
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName} - Detail: ${detail || 'Assertion failed'}`);
  }
}

console.log('\n============================================================');
console.log('SKANDA ENTERPRISE LOGIN: COLOUR ENHANCEMENT VERIFICATION');
console.log('============================================================\n');

const loginCode = readFileSync('src/components/auth/LoginPage.tsx', 'utf-8');
const coreCode = readFileSync('src/components/auth/SkandaIntelligenceCore.tsx', 'utf-8');
const tokenCode = readFileSync('src/styles/designTokens.ts', 'utf-8');

// 1. Audit Light Mode Palette Tokens
console.log('Requirement 1: Auditing Light Mode Sovereign Tokens');
const requiredLightTokens = [
  { name: 'Background #F3F6FD', hex: '#F3F6FD' },
  { name: 'Primary Surface #FFFFFF', hex: '#FFFFFF' },
  { name: 'Secondary Surface #EAF0FF', hex: '#EAF0FF' },
  { name: 'Primary Text #101828', hex: '#101828' },
  { name: 'Secondary Text #475569', hex: '#475569' },
  { name: 'Muted Text #64748B', hex: '#64748B' },
  { name: 'Primary Blue #3157D5', hex: '#3157D5' },
  { name: 'Electric Blue #4263FF', hex: '#4263FF' },
  { name: 'Cyan #06B6D4', hex: '#06B6D4' },
  { name: 'Violet #7C3AED', hex: '#7C3AED' },
  { name: 'Teal #0D9488', hex: '#0D9488' },
  { name: 'Border #D8E2F2', hex: '#D8E2F2' },
];

for (const t of requiredLightTokens) {
  const found = loginCode.includes(t.hex) || coreCode.includes(t.hex) || tokenCode.includes(t.hex);
  assert(found, `Light Mode Token: ${t.name}`);
}

// 2. Audit Dark Mode Palette Tokens
console.log('\nRequirement 2: Auditing Dark Mode Sovereign Tokens');
const requiredDarkTokens = [
  { name: 'Background #070B16', hex: '#070B16' },
  { name: 'Primary Surface #101A30', hex: '#101A30' },
  { name: 'Secondary Surface #15223A', hex: '#15223A' },
  { name: 'Primary Text #F8FAFC', hex: '#F8FAFC' },
  { name: 'Secondary Text #CBD5E1', hex: '#CBD5E1' },
  { name: 'Muted Text #94A3B8', hex: '#94A3B8' },
  { name: 'Primary Blue #4F7DFF', hex: '#4F7DFF' },
  { name: 'Electric Cyan #22D3EE', hex: '#22D3EE' },
  { name: 'Violet #A78BFA', hex: '#A78BFA' },
  { name: 'Border #293750', hex: '#293750' },
];

for (const t of requiredDarkTokens) {
  const found = loginCode.includes(t.hex) || coreCode.includes(t.hex) || tokenCode.includes(t.hex);
  assert(found, `Dark Mode Token: ${t.name}`);
}

// 3. Audit Background Enhancement
console.log('\nRequirement 3: Auditing Layered Background & Atmospheric Illumination');
assert(loginCode.includes('#F3F6FD') && loginCode.includes('linear-gradient'), 'Subtle blue-to-lavender gradient applied to page container');
assert(loginCode.includes('rgba(6, 182, 212') || loginCode.includes('rgba(34, 211, 238'), 'Soft cyan illumination layer positioned behind GRC network');
assert(loginCode.includes('rgba(66, 99, 255') || loginCode.includes('rgba(79, 125, 255'), 'Restrained atmospheric blue lighting positioned near login card');
assert(loginCode.includes('precision technical grid') || loginCode.includes('rgba(216, 226, 242, 0.55)'), 'Faint technical grid present in canvas renderer');
assert(loginCode.includes('particleCount'), 'Subtle floating decorative particles rendered in canvas');

// 4. Audit Headline Enhancement
console.log('\nRequirement 4: Auditing Headline Typography & Gradient');
assert(loginCode.includes('One Platform.'), 'Headline "One Platform." preserved');
assert(loginCode.includes('text-[#101828] dark:text-[#F8FAFC]'), 'Headline "One Platform." set in dark navy (#101828) for high contrast');
assert(loginCode.includes('Complete GRC Intelligence.'), 'Headline "Complete GRC Intelligence." preserved');
assert(loginCode.includes('from-[#3157D5] via-[#4263FF] to-[#06B6D4]'), 'Refined blue-to-cyan gradient applied to "Complete GRC Intelligence."');

// 5. Audit GRC Intelligence Network Domain Colors
console.log('\nRequirement 5: Auditing GRC Domain Accents in Network Core');
assert(coreCode.includes("id: 'gov'") && coreCode.includes('#3157D5') && coreCode.includes('#4F7DFF'), 'Governance: Blue accent (#3157D5 / #4F7DFF)');
assert(coreCode.includes("id: 'risk'") && coreCode.includes('#7C3AED') && coreCode.includes('#A78BFA'), 'Risk Management: Violet accent (#7C3AED / #A78BFA)');
assert(coreCode.includes("id: 'comp'") && coreCode.includes('#2563EB') && coreCode.includes('#3B82F6'), 'Compliance: Royal blue accent (#2563EB / #3B82F6)');
assert(coreCode.includes("id: 'priv'") && coreCode.includes('#0D9488') && coreCode.includes('#14B8A6'), 'Privacy & Sovereignty: Teal accent (#0D9488 / #14B8A6)');
assert(coreCode.includes("id: 'evidence'") && coreCode.includes('#06B6D4') && coreCode.includes('#22D3EE'), 'Evidence Ledger: Cyan accent (#06B6D4 / #22D3EE)');
assert(coreCode.includes("id: 'audit'") && coreCode.includes('#4F46E5') && coreCode.includes('#6366F1'), 'Audit & Assurance: Indigo accent (#4F46E5 / #6366F1)');
assert(coreCode.includes("id: 'reg'") && coreCode.includes('#9333EA') && coreCode.includes('#C084FC'), 'Regulatory Intel: Violet accent (#9333EA / #C084FC)');
assert(coreCode.includes("id: 'monitor'") && coreCode.includes('#0D9488') && coreCode.includes('#2DD4BF'), 'Continuous Monitoring: Teal accent (#0D9488 / #2DD4BF)');
assert(coreCode.includes('#06B6D4') && coreCode.includes('animateMotion'), 'Cyan energy packet animations highlight selected paths');
assert(coreCode.includes('r={58}') || coreCode.includes('r={82}'), 'Soft blue concentric rings surround central SKANDA node');

// 6. Audit Login Card Surface & Shadow
console.log('\nRequirement 6: Auditing Login Card Surface & Elevation');
assert(loginCode.includes('border-[#D8E2F2]'), 'Login card border uses subtle blue-tinted border #D8E2F2');
assert(loginCode.includes('rgba(49, 87, 213, 0.08)'), 'Layered enterprise shadow with blue ambient tint applied');
assert(loginCode.includes('bg-white'), 'Light mode authentication card retains pure white primary surface');

// 7. Audit Primary Authentication Button
console.log('\nRequirement 7: Auditing Primary Authentication Button Gradient & States');
assert(loginCode.includes('from-[#3157D5] via-[#4263FF] to-[#4F46E5]'), 'Primary button uses blue-to-indigo gradient in Light Mode');
assert(loginCode.includes('from-[#4F7DFF] via-[#3B66E0] to-[#6366F1]'), 'Primary button uses blue-to-indigo gradient in Dark Mode');
assert(loginCode.includes('active:scale-[0.99]'), 'Tactile scale depression (scale 0.99) on button press');
assert(loginCode.includes('hover:brightness-105') || loginCode.includes('hover:shadow-md'), 'Clear hover brightness/elevation state');

// 8. Audit Form Input Fields
console.log('\nRequirement 8: Auditing Form Input States');
assert(loginCode.includes('border-[#D8E2F2]') && loginCode.includes('dark:border-[#293750]'), 'Default state uses soft slate-blue border');
assert(loginCode.includes('hover:border-[#B8CBE6]') && loginCode.includes('dark:hover:border-[#3B4D70]'), 'Hover state darkens border smoothly');
assert(loginCode.includes('focus-within:border-[#3157D5]') && loginCode.includes('focus-within:ring-[#3157D5]/15'), 'Focus state triggers vibrant blue border with soft focus ring');
assert(loginCode.includes('border-rose-500'), 'Error state triggers semantic red border');
assert(loginCode.includes('CheckCircle2'), 'Valid input displays subtle checkmark indicator');

// 9. Audit Method Tabs & Persona Selector
console.log('\nRequirement 9: Auditing Method Tabs & Persona Cards');
assert(loginCode.includes('text-[#3157D5]') && loginCode.includes('active-auth-tab'), 'Active authentication tab highlighted with primary blue');
assert(loginCode.includes('bg-[#EAF0FF]') || loginCode.includes('bg-[#15223A]'), 'Secondary surface applied to persona cards and tab tracks');
assert(loginCode.includes('hover:border-[#3157D5]/40'), 'Persona cards feature subtle hover elevation and blue accent');

// 10. Audit Design Tokens Integration
console.log('\nRequirement 10: Auditing Design Tokens Integration');
assert(tokenCode.includes('gateway: {') && tokenCode.includes('#F3F6FD') && tokenCode.includes('#070B16'), 'Gateway design tokens systematically declared in designTokens.ts');

console.log('\n============================================================');
console.log(`COLOUR AUDIT SUMMARY: ${passedChecks}/${totalChecks} CHECKS PASSED`);
console.log('============================================================\n');

if (passedChecks === totalChecks) {
  process.exit(0);
} else {
  process.exit(1);
}
