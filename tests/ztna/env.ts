// Test environment for ZTNA suites. MUST be the first import of every ZTNA test so
// that configuration is in place before any server module is evaluated.
import os from 'os';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-ztna-test-'));
process.env.SQLITE_DB_PATH = path.join(dir, 'ztna-test.sqlite');
process.env.JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32 ? process.env.JWT_SECRET : crypto.randomBytes(48).toString('hex');
process.env.ZTNA_WEBHOOK_SECRET = crypto.randomBytes(32).toString('hex');
process.env.SKANDA_ZTNA_JOBS = 'off';
process.env.SKANDA_ZTNA_STEP_UP_MODE = 'enforce';
process.env.NODE_ENV = 'test';
// L9 database safety guard: schema creation is allowed ONLY for this suite's own temporary database.
process.env.SKANDA_ZTNA_SCHEMA_AUTOCREATE = '1';
process.env.SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST = dir;
export const TEST_DB_DIR = dir;
