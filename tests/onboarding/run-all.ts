// ============================================================================
// SKANDA TENANT ONBOARDING: MASTER TEST SUITE RUNNER (ONB-2 & ONB-3)
// Path: tests/onboarding/run-all.ts
// ============================================================================

import { execSync } from 'child_process';
import path from 'path';

const nodeExe = "C:\\Users\\karthikeyan.j\\AppData\\Local\\Programs\\Skanda-Node22\\node-v22.23.5-win-x64\\node.exe";

const suites = [
  // ONB-2 Core Domain, Sagas & Persistence
  'tests/onboarding/state-machines.test.ts',
  'tests/onboarding/provisioning-saga.test.ts',
  'tests/onboarding/repository-persistence.test.ts',
  'tests/onboarding/security-and-idor.test.ts',

  // ONB-3 Guided Wizard, Questionnaire, Summary & Security
  'tests/onboarding/questionnaire-provider.test.ts',
  'tests/onboarding/profile-and-summary.test.ts',
  'tests/onboarding/api-v2-routes.test.ts',
  'tests/onboarding/persona-walkthroughs.test.ts',
  'tests/onboarding/security-and-regression.test.ts',

  // ONB-4 Dynamic Assessment Engine, 3VL, Packs & Personas A-E
  'tests/onboarding/questionnaire-state-machines.test.ts',
  'tests/onboarding/question-schema-validation.test.ts',
  'tests/onboarding/condition-evaluator-3vl.test.ts',
  'tests/onboarding/questionnaire-versioning.test.ts',
  'tests/onboarding/packs-integrity.test.ts',
  'tests/onboarding/adaptive-selection.test.ts',
  'tests/onboarding/scoring-engine.test.ts',
  'tests/onboarding/migration-018-rehearsal.test.ts',
  'tests/onboarding/security-hardening-v4.test.ts',
  'tests/onboarding/persona-expectations.test.ts',
];

console.log('============================================================');
console.log('SKANDA TENANT ONBOARDING: MASTER TEST SUITE EXECUTION (ONB-2 & ONB-3)');
console.log('============================================================\n');

let totalSuites = suites.length;
let passedSuites = 0;

for (const suite of suites) {
  const suitePath = path.resolve(process.cwd(), suite);
  console.log(`>>> Executing Suite: ${suite}`);
  try {
    execSync(`"${nodeExe}" --import tsx/esm --test "${suitePath}"`, {
      encoding: 'utf-8',
      stdio: 'inherit',
    });
    passedSuites++;
    console.log(`[PASS] ${suite}\n`);
  } catch (err: any) {
    console.error(`!!! Suite FAILED: ${suite}\n`);
    process.exitCode = 1;
  }
}

console.log(`============================================================`);
console.log(`SUITE SUMMARY: ${passedSuites}/${totalSuites} SUITES PASSED`);
console.log('============================================================\n');
