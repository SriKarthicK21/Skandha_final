/**
 * Migration 013 (control mapping engine) + 014 (cross-framework RLS fix) —
 * PostgreSQL integration suite.
 *
 * Needs a PostgreSQL superuser URL that may create and drop a scratch database:
 *   CM_PG_ADMIN_URL=postgres://postgres@localhost:5432/postgres \
 *     tsx tests/control-mapping/migration-013.pg.test.ts
 * Without CM_PG_ADMIN_URL the suite reports SKIPPED and exits 0, so it never
 * blocks a machine that has no database. Only synthetic data is used, in a
 * database the suite creates and drops itself.
 *
 * Covers: forward apply, idempotent re-apply, library count-integrity gate,
 * mapping governance (four-eyes, human-only validation, relationship
 * semantics, transitions, immutability), applicability and assessor rules,
 * tenant isolation under RLS as a non-superuser role, cross-tenant foreign
 * references, hash-chained audit log incl. tamper detection, snapshot bounds,
 * the 014 policy fix, and rollback + re-apply.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const ADMIN_URL = process.env.CM_PG_ADMIN_URL;
const here = path.dirname(fileURLToPath(import.meta.url));
const MIG = path.resolve(here, '../../server/db/migrations');
const read = (rel: string) => fs.readFileSync(path.join(MIG, rel), 'utf8');

let total = 0;
let passed = 0;
function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✓ PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

// Runs a statement that must fail with an error matching `pattern`.
// Inside an open transaction it isolates the attempt with a savepoint;
// otherwise it uses its own transaction and rolls it back.
async function attempt(client: pg.Client, inTx: boolean, sql: string, params: unknown[], pattern: RegExp): Promise<string> {
  await client.query(inTx ? 'SAVEPOINT sp' : 'BEGIN');
  try {
    await client.query(sql, params);
    await client.query(inTx ? 'RELEASE SAVEPOINT sp' : 'ROLLBACK');
    return 'NO_ERROR';
  } catch (e: any) {
    await client.query(inTx ? 'ROLLBACK TO SAVEPOINT sp' : 'ROLLBACK');
    return pattern.test(String(e.message)) ? 'OK' : `WRONG_ERROR: ${e.message}`;
  }
}
const rejects = (c: pg.Client, sql: string, params: unknown[], pattern: RegExp) => attempt(c, false, sql, params, pattern);
const rejectsTx = (c: pg.Client, sql: string, params: unknown[], pattern: RegExp) => attempt(c, true, sql, params, pattern);

const T_A = '11111111-1111-1111-1111-111111111111';
const T_B = '22222222-2222-2222-2222-222222222222';

async function run() {
  if (!ADMIN_URL) {
    console.log('SKIPPED: set CM_PG_ADMIN_URL to a PostgreSQL superuser URL to run the migration 013 suite.');
    return;
  }
  const dbName = `cm_mig_test_${process.pid}`;
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${dbName}`);
  await admin.query(`CREATE DATABASE ${dbName}`);
  const url = new URL(ADMIN_URL);
  url.pathname = `/${dbName}`;
  const su = new pg.Client({ connectionString: url.toString() });
  await su.connect();

  try {
    console.log('--- SUITE 1: FORWARD APPLY ---');
    for (const f of ['001_canonical_schema.sql', '002_rls_policies.sql', '009_cross_framework_compliance_engine.sql']) {
      await su.query(read(f));
    }
    await su.query(read('013_control_mapping_engine.sql'));
    await su.query(read('014_fix_cross_framework_rls.sql'));
    const tables = await su.query(`SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relname LIKE 'cm\\_%'`);
    assert(tables.rowCount === 17, 'Migration 013 creates 17 cm_* tables', `tables=${tables.rowCount}`);
    assert(tables.rows.every((r) => r.relrowsecurity && r.relforcerowsecurity), 'Every cm_* table has RLS enabled and forced');
    await su.query(read('013_control_mapping_engine.sql'));
    await su.query(read('014_fix_cross_framework_rls.sql'));
    assert(true, 'Migrations 013 and 014 re-apply idempotently');

    // ---- fixtures (superuser bypasses RLS) ----
    await su.query(`INSERT INTO tenants (id, tenant_code, name, slug, contact_email, industry_type, country) VALUES
      ($1,'tenant-a','Tenant A','tenant-a','a@a.test','TEST','IN'), ($2,'tenant-b','Tenant B','tenant-b','b@b.test','TEST','IN')`, [T_A, T_B]);
    const fw = (await su.query(`INSERT INTO frameworks (framework_code, name, version_label) VALUES ('ISO_27001','ISO/IEC 27001','2022') RETURNING id`)).rows[0].id;
    const prov = (await su.query(`INSERT INTO cm_content_provenance (framework_id, edition, publisher, source_reference, licence_basis, permitted_scope, checksum_sha256, imported_by)
      VALUES ($1,'2022','ISO/IEC','synthetic test fixture','IDENTIFIERS_ONLY','identifiers only', repeat('a',64), 'test') RETURNING id`, [fw])).rows[0].id;
    const fv = (await su.query(`INSERT INTO cm_framework_versions (framework_id, version_label, content_kind, provenance_id, expected_requirement_count, expected_count_source)
      VALUES ($1,'2022','CERTIFIABLE_STANDARD',$2,3,'synthetic fixture') RETURNING id`, [fw, prov])).rows[0].id;
    const reqIds: Record<string, string> = {};
    for (const [code, i] of [['R.1', 1], ['R.2', 2]] as const) {
      reqIds[code] = (await su.query(`INSERT INTO cm_requirements (framework_version_id, requirement_code, requirement_type, hierarchy_path, sort_order)
        VALUES ($1,$2,'CONTROL',$2,$3) RETURNING id`, [fv, code, i])).rows[0].id;
    }

    console.log('\n--- SUITE 2: LIBRARY INTEGRITY ---');
    let r = await rejects(su, `UPDATE cm_framework_versions SET status='ACTIVE', activated_by='content-admin', activated_at=NOW() WHERE id=$1`, [fv], /CM_COUNT_INTEGRITY/);
    assert(r === 'OK', 'Activation is blocked while imported count (2) differs from expected (3)', r);
    reqIds['R.3'] = (await su.query(`INSERT INTO cm_requirements (framework_version_id, requirement_code, requirement_type, hierarchy_path, sort_order)
      VALUES ($1,'R.3','CONTROL','R.3',3) RETURNING id`, [fv])).rows[0].id;
    await su.query(`UPDATE cm_framework_versions SET status='ACTIVE', activated_by='content-admin', activated_at=NOW() WHERE id=$1`, [fv]);
    assert(true, 'Activation succeeds once the count matches');
    r = await rejects(su, `INSERT INTO cm_requirements (framework_version_id, requirement_code, requirement_type, hierarchy_path) VALUES ($1,'R.4','CONTROL','R.4')`, [fv], /CM_VERSION_FROZEN/);
    assert(r === 'OK', 'Requirements of an ACTIVE version are frozen', r);
    const cco = (await su.query(`INSERT INTO cm_common_control_objectives (cco_code, title, objective, category) VALUES ('CCO-IAM-01','Access control','SKANDA-authored objective','TECHNOLOGICAL') RETURNING id`)).rows[0].id;

    // tenant implementations + evidence
    const impl = async (tenant: string, code: string) => (await su.query(`INSERT INTO tenant_control_implementations
      (tenant_id, control_code, title, owner, technical_custodian, implementation_details, next_test_due_date)
      VALUES ($1,$2,'Impl','owner@x.test','custodian','synthetic', CURRENT_DATE + 90) RETURNING id`, [tenant, code])).rows[0].id;
    const implA = await impl(T_A, 'CTRL-A-1');
    const implB = await impl(T_B, 'CTRL-B-1');
    const evB = (await su.query(`INSERT INTO evidence (tenant_id, evidence_code, name, file_name, file_size_bytes, file_type, storage_url, sha256_hash, owner, valid_until)
      VALUES ($1,'EV-B-1','ev','f.pdf',1,'application/pdf','s3://x', repeat('b',64),'o', NOW() + interval '1 year') RETURNING id`, [T_B])).rows[0].id;

    console.log('\n--- SUITE 3: MAPPING GOVERNANCE ---');
    const insMap = `INSERT INTO cm_requirement_mappings (tenant_id, source_requirement_id, target_kind, target_requirement_id, relationship, rationale, coverage_band, coverage_method, residual_gap, validation_status, source_kind, proposed_by, ai_model_version)
      VALUES ($1,$2,'REQUIREMENT',$3,$4,'rationale text',$5,$6,$7,$8,$9,$10,$11) RETURNING id`;
    r = await rejects(su, insMap, [null, reqIds['R.1'], reqIds['R.2'], 'EQUIVALENT', null, 'NONE', null, 'VALIDATED', 'USER', 'alice', null], /CM_INSERT_STATUS/);
    assert(r === 'OK', 'A mapping cannot be created already VALIDATED', r);
    r = await rejects(su, insMap, [null, reqIds['R.1'], reqIds['R.2'], 'RELATED', 50, 'REVIEWER_ATTESTED_BAND', null, 'PROPOSED', 'USER', 'alice', null], /ck_cm_map_related_zero/);
    assert(r === 'OK', 'A RELATED mapping cannot carry coverage', r);
    r = await rejects(su, insMap, [null, reqIds['R.1'], reqIds['R.2'], 'EQUIVALENT', null, 'NONE', null, 'PROPOSED', 'AI_ASSISTANT', 'alice', null], /ck_cm_map_ai_source/);
    assert(r === 'OK', 'An AI-sourced mapping must carry an ai: proposer and model version', r);
    r = await rejects(su, insMap, [null, reqIds['R.1'], reqIds['R.2'], 'EQUIVALENT', null, 'NONE', null, 'PROPOSED', 'PLATFORM_SEED', 'seed', null], /ck_cm_map_seed_status/);
    assert(r === 'OK', 'Seeded content enters as SEEDED, never as PROPOSED', r);
    r = await rejects(su, insMap, [null, reqIds['R.1'], reqIds['R.1'], 'EQUIVALENT', null, 'NONE', null, 'PROPOSED', 'USER', 'alice', null], /ck_cm_map_target/);
    assert(r === 'OK', 'A requirement cannot be mapped to itself', r);

    const m1 = (await su.query(insMap, [null, reqIds['R.1'], reqIds['R.2'], 'EQUIVALENT', 100, 'REVIEWER_ATTESTED_BAND', null, 'PROPOSED', 'USER', 'alice', null])).rows[0].id;
    r = await rejects(su, `UPDATE cm_requirement_mappings SET validation_status='VALIDATED', validated_by='bob', validated_at=NOW() WHERE id=$1`, [m1], /CM_INVALID_TRANSITION/);
    assert(r === 'OK', 'PROPOSED cannot jump straight to VALIDATED', r);
    await su.query(`UPDATE cm_requirement_mappings SET validation_status='UNDER_REVIEW' WHERE id=$1`, [m1]);
    r = await rejects(su, `UPDATE cm_requirement_mappings SET validation_status='VALIDATED', validated_by='alice', validated_at=NOW() WHERE id=$1`, [m1], /ck_cm_map_validation/);
    assert(r === 'OK', 'The proposer cannot validate their own mapping (four-eyes)', r);
    r = await rejects(su, `UPDATE cm_requirement_mappings SET validation_status='VALIDATED', validated_by='ai:mapper', validated_at=NOW() WHERE id=$1`, [m1], /ck_cm_map_validation/);
    assert(r === 'OK', 'An AI identity cannot validate a mapping', r);
    await su.query(`UPDATE cm_requirement_mappings SET validation_status='VALIDATED', validated_by='bob', validated_at=NOW() WHERE id=$1`, [m1]);
    const rv = (await su.query(`SELECT row_version FROM cm_requirement_mappings WHERE id=$1`, [m1])).rows[0].row_version;
    assert(rv === 3, 'A second person validates; row_version advances for optimistic concurrency', `row_version=${rv}`);
    r = await rejects(su, `UPDATE cm_requirement_mappings SET rationale='edited' WHERE id=$1`, [m1], /CM_MAPPING_IMMUTABLE/);
    assert(r === 'OK', 'A validated mapping cannot be edited in place', r);
    r = await rejects(su, `UPDATE cm_requirement_mappings SET validation_status='REJECTED' WHERE id=$1`, [m1], /ck_cm_map_rejection/);
    assert(r === 'OK', 'Rejection requires a reason', r);
    await su.query(`UPDATE cm_requirement_mappings SET validation_status='STALE' WHERE id=$1`, [m1]);
    await su.query(`UPDATE cm_requirement_mappings SET validation_status='UNDER_REVIEW' WHERE id=$1`, [m1]);
    const reopened = (await su.query(`SELECT validated_by FROM cm_requirement_mappings WHERE id=$1`, [m1])).rows[0];
    assert(reopened.validated_by === null, 'A stale mapping returning to review loses its previous validation');

    const m2 = (await su.query(`INSERT INTO cm_requirement_mappings (source_requirement_id, target_kind, target_cco_id, relationship, rationale, coverage_band, coverage_method, source_kind, proposed_by)
      VALUES ($1,'CCO',$2,'PARTIAL_ALIGNMENT','partial',50,'REVIEWER_ATTESTED_BAND','USER','alice') RETURNING id`, [reqIds['R.3'], cco])).rows[0].id;
    await su.query(`UPDATE cm_requirement_mappings SET validation_status='UNDER_REVIEW' WHERE id=$1`, [m2]);
    r = await rejects(su, `UPDATE cm_requirement_mappings SET validation_status='VALIDATED', validated_by='bob', validated_at=NOW() WHERE id=$1`, [m2], /ck_cm_map_partial_gap/);
    assert(r === 'OK', 'A partial alignment cannot be validated without a residual gap', r);
    r = await rejects(su, `INSERT INTO cm_requirement_mappings (source_requirement_id, target_kind, target_cco_id, relationship, rationale, source_kind, proposed_by)
      VALUES ($1,'CCO',$2,'RELATED','dup','USER','carol')`, [reqIds['R.3'], cco], /uq_cm_map_live/);
    assert(r === 'OK', 'Only one live mapping per scope, source and target', r);

    console.log('\n--- SUITE 4: APPLICABILITY, ASSESSMENT, APPEND-ONLY ---');
    const insApp = `INSERT INTO cm_applicability_decisions (tenant_id, requirement_id, status, justification, proposed_by, approved_by, approved_at, review_due_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`;
    r = await rejects(su, insApp, [T_A, reqIds['R.1'], 'NOT_APPLICABLE', null, 'alice', 'bob', new Date(), '2027-01-01'], /ck_cm_na_justified/);
    assert(r === 'OK', 'Not Applicable without a justification is blocked', r);
    r = await rejects(su, insApp, [T_A, reqIds['R.1'], 'NOT_APPLICABLE', 'No physical data centre in scope; all hosting is outsourced.', 'alice', 'alice', new Date(), '2027-01-01'], /ck_cm_na_approved/);
    assert(r === 'OK', 'Not Applicable approved by its proposer is blocked', r);
    r = await rejects(su, insApp, [T_A, reqIds['R.1'], 'NOT_APPLICABLE', 'No physical data centre in scope; all hosting is outsourced.', 'alice', 'bob', new Date(), null], /ck_cm_na_approved/);
    assert(r === 'OK', 'Not Applicable without a review date is blocked', r);
    await su.query(insApp, [T_A, reqIds['R.1'], 'NOT_APPLICABLE', 'No physical data centre in scope; all hosting is outsourced.', 'alice', 'bob', new Date(), '2027-01-01']);
    r = await rejects(su, insApp, [T_A, reqIds['R.1'], 'APPLICABLE', null, 'carol', null, null, null], /uq_cm_applicability/);
    assert(r === 'OK', 'One applicability decision per tenant and requirement', r);

    r = await rejects(su, `INSERT INTO cm_assessments (tenant_id, implementation_id, effectiveness, method, implementation_owner, assessed_by) VALUES ($1,$2,'EFFECTIVE','INSPECTION','owner@x.test','owner@x.test')`, [T_A, implA], /ck_cm_assessor_independent/);
    assert(r === 'OK', 'An owner cannot assess their own implementation', r);
    const asmt = (await su.query(`INSERT INTO cm_assessments (tenant_id, implementation_id, effectiveness, method, implementation_owner, assessed_by) VALUES ($1,$2,'EFFECTIVE','INSPECTION','owner@x.test','assessor@x.test') RETURNING id`, [T_A, implA])).rows[0].id;
    r = await rejects(su, `UPDATE cm_assessments SET effectiveness='INEFFECTIVE' WHERE id=$1`, [asmt], /CM_APPEND_ONLY/);
    assert(r === 'OK', 'Assessments are append-only', r);
    r = await rejects(su, `INSERT INTO cm_readiness_snapshots (tenant_id, framework_version_id, as_of, engine_version, calculation_spec_version, denominator, credited, readiness_percent, formula) VALUES ($1,$2,NOW(),'1','1',5,6,120,'x')`, [T_A, fv], /ck_cm_snapshot_bounds|readiness_percent_check/);
    assert(r === 'OK', 'A readiness snapshot cannot exceed its denominator or 100%', r);
    r = await rejects(su, `INSERT INTO cm_readiness_snapshots (tenant_id, framework_version_id, as_of, engine_version, calculation_spec_version, denominator, credited, readiness_percent, formula) VALUES ($1,$2,NOW(),'1','1',0,0,0,'x')`, [T_A, fv], /ck_cm_snapshot_null_when_empty/);
    assert(r === 'OK', 'An empty denominator reports readiness as not measured (NULL), not 0', r);

    console.log('\n--- SUITE 5: TENANT ISOLATION AS A NON-SUPERUSER ---');
    await su.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='cm_app') THEN CREATE ROLE cm_app LOGIN PASSWORD 'cm_app' NOSUPERUSER NOBYPASSRLS; END IF; END $$`);
    await su.query(`GRANT USAGE ON SCHEMA public TO cm_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cm_app; GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO cm_app`);
    // seed tenant-B rows as superuser
    await su.query(insApp, [T_B, reqIds['R.2'], 'APPLICABLE', null, 'bob', null, null, null]);
    await su.query(`INSERT INTO cm_implementation_links (tenant_id, implementation_id, requirement_id, linked_by) VALUES ($1,$2,$3,'bob')`, [T_B, implB, reqIds['R.2']]);
    await su.query(`INSERT INTO cm_requirement_mappings (tenant_id, source_requirement_id, target_kind, target_cco_id, relationship, rationale, source_kind, proposed_by) VALUES ($1,$2,'CCO',$3,'RELATED','tenant B overlay','USER','bob')`, [T_B, reqIds['R.2'], cco]);

    const appUrl = new URL(url.toString());
    appUrl.username = 'cm_app';
    appUrl.password = 'cm_app';
    const app = new pg.Client({ connectionString: appUrl.toString() });
    await app.connect();
    await app.query('BEGIN');
    const none = await app.query(`SELECT count(*)::int AS n FROM cm_applicability_decisions`);
    assert(none.rows[0].n === 0, 'With no tenant in the session, tenant tables return nothing (fail closed)');
    await app.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [T_A]);
    const ownApp = await app.query(`SELECT tenant_id FROM cm_applicability_decisions`);
    assert(ownApp.rowCount === 1 && ownApp.rows[0].tenant_id === T_A, 'Tenant A sees only its own applicability decisions', `rows=${ownApp.rowCount}`);
    const links = await app.query(`SELECT count(*)::int AS n FROM cm_implementation_links`);
    assert(links.rows[0].n === 0, 'Tenant A cannot see tenant B implementation links');
    const maps = await app.query(`SELECT tenant_id FROM cm_requirement_mappings`);
    assert(maps.rows.length > 0 && maps.rows.every((x) => x.tenant_id === null),
      'Tenant A sees global library mappings but not tenant B overlays', `rows=${maps.rowCount}`);
    r = await rejectsTx(app, insApp, [T_B, reqIds['R.3'], 'APPLICABLE', null, 'mallory', null, null, null], /row-level security/);
    assert(r === 'OK', 'Tenant A cannot write a row for tenant B (RLS WITH CHECK)', r);
    r = await rejectsTx(app, `INSERT INTO cm_requirement_mappings (source_requirement_id, target_kind, target_cco_id, relationship, rationale, source_kind, proposed_by) VALUES ($1,'CCO',$2,'RELATED','x','USER','mallory')`, [reqIds['R.1'], cco], /row-level security/);
    assert(r === 'OK', 'A tenant session cannot write global library mappings', r);
    r = await rejectsTx(app, `INSERT INTO cm_common_control_objectives (cco_code, title, objective, category) VALUES ('CCO-X','x','x','PEOPLE')`, [], /row-level security/);
    assert(r === 'OK', 'A tenant session cannot write the global control objective library', r);
    r = await rejectsTx(app, `INSERT INTO cm_implementation_links (tenant_id, implementation_id, requirement_id, linked_by) VALUES ($1,$2,$3,'mallory')`, [T_A, implB, reqIds['R.3']], /CM_TENANT_MISMATCH/);
    assert(r === 'OK', 'Tenant A cannot link tenant B\'s implementation, even by id', r);
    r = await rejectsTx(app, `INSERT INTO cm_evidence_links (tenant_id, evidence_id, requirement_id, linked_by) VALUES ($1,$2,$3,'mallory')`, [T_A, evB, reqIds['R.3']], /CM_TENANT_MISMATCH/);
    assert(r === 'OK', 'Tenant A cannot link tenant B\'s evidence, even by id', r);
    await app.query(`INSERT INTO cm_implementation_links (tenant_id, implementation_id, requirement_id, linked_by) VALUES ($1,$2,$3,'alice')`, [T_A, implA, reqIds['R.3']]);
    assert(true, 'Tenant A can link its own implementation to a requirement');
    await app.query('COMMIT');

    console.log('\n--- SUITE 6: HASH-CHAINED AUDIT LOG ---');
    await app.query('BEGIN');
    await app.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [T_A]);
    for (let i = 0; i < 3; i++) {
      await app.query(`INSERT INTO cm_audit_log (tenant_id, actor_id, actor_role, action, entity_type, entity_id, after_state, seq, prev_hash, hash)
        VALUES ($1,'alice','GRC_MANAGER','APPLICABILITY_SET','REQUIREMENT',$2,$3,999,'x','y')`, [T_A, `R.${i}`, JSON.stringify({ i })]);
    }
    const chain = await app.query(`SELECT seq, prev_hash, hash FROM cm_audit_log WHERE tenant_id=$1 ORDER BY seq`, [T_A]);
    assert(chain.rows.map((x) => Number(x.seq)).join(',') === '1,2,3' && chain.rows[1].prev_hash === chain.rows[0].hash,
      'The trigger assigns sequence and hash links; caller-supplied values are ignored');
    const ok = await app.query(`SELECT * FROM cm_verify_audit_chain($1)`, [T_A]);
    assert(ok.rowCount === 0, 'An intact chain verifies cleanly');
    r = await rejectsTx(app, `UPDATE cm_audit_log SET action='EDITED' WHERE tenant_id=$1`, [T_A], /CM_APPEND_ONLY/);
    assert(r === 'OK', 'Audit log entries cannot be updated', r);
    r = await rejectsTx(app, `DELETE FROM cm_audit_log WHERE tenant_id=$1`, [T_A], /CM_APPEND_ONLY/);
    assert(r === 'OK', 'Audit log entries cannot be deleted', r);
    await app.query('COMMIT');
    await su.query(`ALTER TABLE cm_audit_log DISABLE TRIGGER trg_cm_audit_append_only`);
    await su.query(`UPDATE cm_audit_log SET after_state='{"i":42}' WHERE tenant_id=$1 AND seq=2`, [T_A]);
    await su.query(`ALTER TABLE cm_audit_log ENABLE TRIGGER trg_cm_audit_append_only`);
    const tampered = await su.query(`SELECT * FROM cm_verify_audit_chain($1)`, [T_A]);
    assert(tampered.rowCount === 1 && Number(tampered.rows[0].broken_seq) === 2,
      'Tampering with an entry (by a privileged operator) is detected at the altered entry', JSON.stringify(tampered.rows[0]));
    await app.end();

    console.log('\n--- SUITE 7: MIGRATION 014 (CROSS-FRAMEWORK RLS) ---');
    const cfm = `INSERT INTO cross_framework_mappings (id, tenant_id, framework_code, framework_version, requirement_id, requirement_title, organizational_control_id, relationship_type, mapping_rationale, source_provenance, verification_status, reviewer, approver, effective_date, last_review_date)
      VALUES ($1,$2,'ISO_27001_2022','2022','A.5.15','-','CTRL','PARTIAL','r','test','PROPOSED','r','a',NOW(),NOW())`;
    await su.query(cfm, ['M-A', 'tenant-a']);
    await su.query(cfm, ['M-B', 'tenant-b']);
    const app2 = new pg.Client({ connectionString: appUrl.toString() });
    await app2.connect();
    await app2.query('BEGIN');
    await app2.query(`SELECT set_config('app.current_tenant_id', 'tenant-a', true)`);
    const vis = await app2.query(`SELECT id FROM cross_framework_mappings`);
    assert(vis.rowCount === 1 && vis.rows[0].id === 'M-A', 'With the variable the platform sets, a tenant sees its own cross-framework rows (was zero before 014)');
    r = await rejectsTx(app2, cfm, ['M-X', 'tenant-b'], /row-level security/);
    assert(r === 'OK', 'A tenant cannot insert a cross-framework row for another tenant', r);
    await app2.query('COMMIT');
    await app2.end();

    console.log('\n--- SUITE 8: ROLLBACK AND RE-APPLY ---');
    const tenantsBefore = (await su.query(`SELECT count(*)::int AS n FROM tenants`)).rows[0].n;
    await su.query(read('rollback/014_fix_cross_framework_rls.down.sql'));
    const pol = (await su.query(`SELECT qual FROM pg_policies WHERE tablename='cross_framework_mappings'`)).rows[0].qual;
    assert(/app\.current_tenant'/.test(pol), '014 rollback restores the original 009 policy text', pol);
    await su.query(read('rollback/013_control_mapping_engine.down.sql'));
    const left = (await su.query(`SELECT count(*)::int AS n FROM pg_class WHERE relname LIKE 'cm\\_%'`)).rows[0].n;
    const fns = (await su.query(`SELECT count(*)::int AS n FROM pg_proc WHERE proname LIKE 'cm\\_%'`)).rows[0].n;
    const tenantsAfter = (await su.query(`SELECT count(*)::int AS n FROM tenants`)).rows[0].n;
    const implsAfter = (await su.query(`SELECT count(*)::int AS n FROM tenant_control_implementations`)).rows[0].n;
    assert(left === 0 && fns === 0, '013 rollback removes every cm_* relation and function', `relations=${left} functions=${fns}`);
    assert(tenantsAfter === tenantsBefore && implsAfter === 2, '013 rollback leaves 001 tables and their data intact');
    await su.query(read('013_control_mapping_engine.sql'));
    await su.query(read('014_fix_cross_framework_rls.sql'));
    const again = (await su.query(`SELECT count(*)::int AS n FROM pg_tables WHERE tablename LIKE 'cm\\_%'`)).rows[0].n;
    assert(again === 17, 'Migrations 013 and 014 apply again after rollback');
  } finally {
    await su.end();
    await admin.query(`DROP DATABASE IF EXISTS ${dbName}`);
    await admin.end();
  }

  console.log(`\nTOTAL MIGRATION-013 ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
