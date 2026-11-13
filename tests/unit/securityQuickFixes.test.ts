// @vitest-environment node
import { describe, it, expect } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { resolveTenantId, resolveActor, isSafeTenantId } from '../../server/lib/requestIdentity';

const req = (over: any = {}) => ({ headers: {}, query: {}, body: {}, ...over }) as any;

describe('request identity (findings F-03, F-05, F-07)', () => {
  it('uses the verified token tenant and ignores client-supplied values', () => {
    const r = req({ tenantContext: { tenantId: 'tenant-a', email: 'a@x.com', userId: 'u1' }, headers: { 'x-tenant-id': 'tenant-b' } });
    expect(resolveTenantId(r, () => 'tenant-b')).toBe('tenant-a');
    expect(resolveActor(r, () => 'Spoofed CISO')).toBe('a@x.com');
  });

  it('without sign-in, only accepts safe identifiers (no path traversal)', () => {
    expect(resolveTenantId(req(), () => '../../etc')).toBeUndefined();
    expect(resolveTenantId(req(), () => 'tenant_ok-1')).toBe('tenant_ok-1');
    expect(isSafeTenantId('a/b')).toBe(false);
    expect(isSafeTenantId('..')).toBe(false);
  });
});

describe('evidence vault path guard (finding F-03)', () => {
  it('refuses a tenant id that would write outside the vault', async () => {
    const cwd = process.cwd();
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-vault-'));
    process.chdir(tmp);
    try {
      const { secureEvidenceService } = await import('../../server/services/SecureEvidenceService');
      const pdf = Buffer.from('%PDF-1.4\n%test\n');
      await expect(secureEvidenceService.uploadEvidence('../escape', 'u1', 'x.pdf', pdf, 'application/pdf')).rejects.toThrow(/invalid tenant identifier/);
      expect(fs.existsSync(path.join(tmp, 'data', 'escape'))).toBe(false);
    } finally {
      process.chdir(cwd);
    }
  });
});
