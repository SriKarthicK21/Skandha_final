/**
 * Gate 3b-3 (G-02 / ADR-001) — database tenant guard.
 *
 * Two layers are proven here:
 *   1. PostgreSQL transaction scoping via `withTenantScope` + the facade method
 *      `dbConnector.withTenantTransaction`, driven by a fake client that
 *      evaluates the RLS predicates from 002_rls_policies.sql / 007 the way
 *      PostgreSQL would (session tenant or nothing).
 *   2. SQLite predicate guard (`requireTenantId`, `tenantScopedQuery`,
 *      `assertRowTenant`) which is the only DB-level control on the local
 *      backend.
 *
 * No PostgreSQL server is contacted by this file. That is finding O-21:
 * RLS is proven against the same SQL semantics, not against a live server.
 */
import { dbConnector } from '../../server/lib/DbConnector';
import {
  requireTenantId,
  tenantScopedQuery,
  assertRowTenant,
  withTenantScope,
  TenantGuardError,
} from '../../server/lib/tenantGuard';

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`\u2713 PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`\u2717 FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

function expectThrows(fn: () => any, code?: string): any {
  try {
    fn();
  } catch (err: any) {
    if (code && err?.code !== code) {
      throw new Error(`Expected error code ${code}, got ${err?.code}: ${err?.message}`);
    }
    return err;
  }
  throw new Error('Expected a throw, but the call succeeded');
}

async function expectRejects(fn: () => Promise<any>, code?: string): Promise<any> {
  try {
    await fn();
  } catch (err: any) {
    if (code && err?.code !== code) {
      throw new Error(`Expected error code ${code}, got ${err?.code}: ${err?.message}`);
    }
    return err;
  }
  throw new Error('Expected a rejection, but the call resolved');
}

// ---------------------------------------------------------------------------
// A fake PostgreSQL client that applies the real policy semantics:
//   USING / WITH CHECK (tenant_id = current_setting('app.tenant_id'))
// ---------------------------------------------------------------------------
interface FakeRow {
  id: string;
  tenant_id: string;
}

function makeFakePg(initialRows: FakeRow[]) {
  const rows = [...initialRows];
  const log: Array<{ kind: string; text?: string; params?: any[] }> = [];
  let sessionTenant: string | null = null;
  let inTransaction = false;

  const client: any = {
    async query(text: string, params?: any[]) {
      const t = String(text).trim();

      if (t === 'BEGIN') {
        inTransaction = true;
        log.push({ kind: 'BEGIN' });
        return { rows: [], rowCount: 0 };
      }
      if (t === 'COMMIT') {
        log.push({ kind: 'COMMIT' });
        inTransaction = false;
        return { rows: [], rowCount: 0 };
      }
      if (t === 'ROLLBACK') {
        log.push({ kind: 'ROLLBACK' });
        inTransaction = false;
        return { rows: [], rowCount: 0 };
      }

      if (/set_config\('app\.tenant_id'/i.test(t)) {
        if (!inTransaction) throw new Error('set_config(..., true) outside a transaction has no effect');
        if (!params || params.length !== 1) throw new Error('tenant must be bound as exactly one parameter');
        sessionTenant = String(params[0]);
        log.push({ kind: 'SET_CONFIG', text: t, params });
        return { rows: [{ set_config: sessionTenant }], rowCount: 1 };
      }

      const tenantPredicate = () => {
        if (sessionTenant === null) return [] as FakeRow[];
        return rows.filter((r) => r.tenant_id === sessionTenant);
      };

      if (/^select/i.test(t) && /from\s+guard_rows/i.test(t)) {
        log.push({ kind: 'SELECT', text: t, params });
        const visible = tenantPredicate();
        const requested = params && params.length ? String(params[params.length - 1]) : null;
        // A second, application-level tenant predicate must not widen the result.
        const out = requested ? visible.filter((r) => r.tenant_id === requested) : visible;
        return { rows: out.map((r) => ({ ...r })), rowCount: out.length };
      }

      if (/^insert\s+into\s+guard_rows/i.test(t)) {
        log.push({ kind: 'INSERT', text: t, params });
        const [id, tenantId] = params as [string, string];
        // WITH CHECK (tenant_id = get_current_tenant_id_text())
        if (sessionTenant === null || tenantId !== sessionTenant) {
          const err: any = new Error(
            'new row violates row-level security policy for table "guard_rows"'
          );
          err.code = '42501';
          throw err;
        }
        rows.push({ id, tenant_id: tenantId });
        return { rows: [], rowCount: 1 };
      }

      log.push({ kind: 'OTHER', text: t, params });
      return { rows: [], rowCount: 0 };
    },
  };

  return {
    client,
    log,
    rows,
    get sessionTenant() {
      return sessionTenant;
    },
    async runner<T>(scoped: (c: any) => Promise<T>): Promise<T> {
      await client.query('BEGIN');
      try {
        const out = await scoped(client);
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    },
  };
}

async function run() {
  console.log('\n--- SUITE 1: withTenantScope FAILS CLOSED BEFORE ANY QUERY ---');

  {
    let runnerCalls = 0;
    const err = await expectRejects(
      () =>
        withTenantScope(
          undefined as unknown as string,
          async () => 'should not run',
          async () => {
            runnerCalls++;
            return 'should not run' as any;
          }
        ),
      'TENANT_REQUIRED'
    );
    assert(runnerCalls === 0, 'No tenant id => throws and the transaction runner is never invoked', `code=${err.code}, runnerCalls=${runnerCalls}`);
  }

  {
    let runnerCalls = 0;
    await expectRejects(
      () =>
        withTenantScope('', async () => 1, async () => {
          runnerCalls++;
          return 1;
        }),
      'TENANT_REQUIRED'
    );
    assert(runnerCalls === 0, 'An empty tenant id is rejected before any query');
  }

  for (const bad of ['tenant a', 'tenant_a; DROP TABLE guard_rows', '../../etc/passwd', 'x'.repeat(200)]) {
    const err = expectThrows(() => requireTenantId(bad), 'TENANT_REQUIRED');
    assert(err.code === 'TENANT_REQUIRED', `Unsafe tenant id rejected: ${JSON.stringify(bad.slice(0, 40))}`);
  }

  console.log('\n--- SUITE 2: set_config IS PARAMETERISED AND TRANSACTION-SCOPED ---');

  {
    const pg = makeFakePg([
      { id: 'a-1', tenant_id: 'tenant_a' },
      { id: 'a-2', tenant_id: 'tenant_a' },
      { id: 'b-1', tenant_id: 'tenant_b' },
      { id: 'b-2', tenant_id: 'tenant_b' },
    ]);

    const seen = await withTenantScope('tenant_a', async (client) => {
      const res = await client.query('SELECT id, tenant_id FROM guard_rows');
      return res.rows;
    }, pg.runner);

    const setCfg = pg.log.find((l) => l.kind === 'SET_CONFIG');
    assert(!!setCfg, 'SET LOCAL is issued inside the transaction', `statement=${setCfg?.text}`);
    assert(
      !!setCfg && Array.isArray(setCfg.params) && setCfg.params[0] === 'tenant_a',
      'The tenant is passed as a bind parameter, not interpolated into the SQL',
      `params=${JSON.stringify(setCfg?.params)}`
    );
    assert(
      !JSON.stringify(setCfg?.text || '').includes('tenant_a'),
      'The tenant id does not appear anywhere in the SQL text'
    );
    assert(
      pg.log[0].kind === 'BEGIN' && pg.log.findIndex((l) => l.kind === 'SET_CONFIG') === 1,
      'BEGIN happens first, then set_config, then the caller statements',
      `order=${pg.log.map((l) => l.kind).join(' > ')}`
    );
    assert(pg.log[pg.log.length - 1].kind === 'COMMIT', 'COMMIT closes the scope');
    assert(seen.length === 2, 'Tenant A reads exactly its own two rows', `rows=${seen.map((r: any) => r.id).join(',')}`);
  }

  {
    const pg = makeFakePg([
      { id: 'a-1', tenant_id: 'tenant_a' },
      { id: 'b-1', tenant_id: 'tenant_b' },
    ]);
    const seen = await withTenantScope('tenant_b', async (client) => {
      const res = await client.query('SELECT id, tenant_id FROM guard_rows');
      return res.rows;
    }, pg.runner);
    assert(
      seen.length === 1 && seen[0].tenant_id === 'tenant_b',
      'Tenant B reads only its own row; A is invisible',
      `rows=${JSON.stringify(seen)}`
    );
  }

  {
    const pg = makeFakePg([
      { id: 'a-1', tenant_id: 'tenant_a' },
      { id: 'b-1', tenant_id: 'tenant_b' },
    ]);
    const rows = await pg.runner(async (client) => {
      const res = await client.query('SELECT id, tenant_id FROM guard_rows');
      return res.rows;
    });
    assert(rows.length === 0, 'No session tenant => the policy yields zero rows (fail closed)');
  }

  {
    const pg = makeFakePg([]);
    const err = await expectRejects(
      () =>
        withTenantScope('tenant_a', async (client) => {
          await client.query('INSERT INTO guard_rows (id, tenant_id) VALUES ($1, $2)', ['x-1', 'tenant_b']);
        }, pg.runner),
      '42501'
    );
    assert(
      String(err.message).includes('row-level security'),
      'Writing a row for another tenant is refused by the policy (WITH CHECK)',
      `code=${err.code}`
    );
    assert(pg.log.some((l) => l.kind === 'ROLLBACK'), 'The refused write rolls back');
    assert(pg.rows.length === 0, 'Nothing was persisted by the cross-tenant insert');
  }

  console.log('\n--- SUITE 3: THE FACADE METHOD ---');

  {
    const err = await expectRejects(
      () => dbConnector.withTenantTransaction('', async () => 1),
      'TENANT_REQUIRED'
    );
    assert(
      err instanceof TenantGuardError || err?.name === 'TenantGuardError',
      'dbConnector.withTenantTransaction throws TenantGuardError without a tenant',
      `name=${err?.name} code=${err?.code}`
    );
    assert(
      !String(err.message).includes('unconfigured'),
      'It fails on the tenant check, not on database configuration (the pool is never reached)',
      `message=${err.message}`
    );
  }

  {
    const err = await expectRejects(
      () => dbConnector.withTenantTransaction(undefined as unknown as string, async () => 1),
      'TENANT_REQUIRED'
    );
    assert(!!err?.code, 'The facade rejects an undefined tenant identically', `code=${err?.code}`);
  }

  console.log('\n--- SUITE 4: SQLITE PREDICATE GUARD ---');

  {
    const err = expectThrows(() => requireTenantId(undefined), 'TENANT_REQUIRED');
    assert(err.code === 'TENANT_REQUIRED', 'A SQLite read cannot be built without a tenant');
  }

  {
    const q = tenantScopedQuery('tenant_a', 'SELECT * FROM guard_rows');
    assert(
      /WHERE tenant_id = \?$/.test(q.sql),
      'The predicate is appended and parameterised',
      `sql=${q.sql}`
    );
    assert(
      q.params.length === 1 && q.params[0] === 'tenant_a',
      'The tenant is the first bound parameter',
      `params=${JSON.stringify(q.params)}`
    );
  }

  {
    const q = tenantScopedQuery('tenant_a', 'SELECT * FROM guard_rows WHERE id = ?', ['row-1']);
    assert(
      /WHERE id = \? AND tenant_id = \?$/.test(q.sql) && q.params[0] === 'tenant_a',
      'An existing WHERE becomes AND tenant_id = ?, with the tenant still first',
      `sql=${q.sql} params=${JSON.stringify(q.params)}`
    );
  }

  {
    const err = expectThrows(
      () => tenantScopedQuery('tenant_a', 'SELECT * FROM guard_rows WHERE tenant_id = ?', ['tenant_b']),
      'TENANT_PREDICATE_MISSING'
    );
    assert(!!err.code, 'A statement that already narrows tenant_id is refused rather than double-filtered');
  }

  {
    assertRowTenant({ tenant_id: 'tenant_a' }, 'tenant_a');
    assert(true, 'A row owned by the current tenant is accepted');

    const err = expectThrows(() => assertRowTenant({ tenant_id: 'tenant_b' }, 'tenant_a'), 'TENANT_MISMATCH');
    assert(err.code === 'TENANT_MISMATCH', 'A row owned by another tenant is refused');

    const err2 = expectThrows(() => assertRowTenant({ id: 'no-tenant' }, 'tenant_a'), 'TENANT_MISMATCH');
    assert(err2.code === 'TENANT_MISMATCH', 'A tenant-owned row with no tenant_id is refused');
  }

  console.log(`\nTOTAL TENANT DB-GUARD ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
}

run().catch((err) => {
  console.error('SUITE ERROR:', err?.message || err);
  process.exit(1);
});
