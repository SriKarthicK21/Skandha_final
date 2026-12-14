/**
 * CANDIDATE AUTOMATION SPEC — ISO/IEC 42001 SoD Self-Approval, Immutable ID & Supplier Isolation.
 */
import { strict as assert } from 'node:assert';
import express from 'express';
import { EventEmitter } from 'node:events';
import { iso42001Router } from '../../../../server/iso42001Routes.js';
import { signJwtToken } from '../../../../server/middleware/authMiddleware.js';

export async function runIso42001SecurityGates() {
  const app = express();
  app.use('/api/v1/iso42001', iso42001Router);
  const jwtA = signJwtToken({ userId: 'u-a', email: 'alice@skanda.test', tenantId: 'SKANDA-TEST-A', role: 'CISO' });

  const callRoute = (method: string, url: string, body?: any) =>
    new Promise<{ status: number; body: any }>((resolve) => {
      const req: any = new EventEmitter();
      req.method = method;
      req.url = url;
      req.headers = { host: '127.0.0.1', authorization: `Bearer ${jwtA}`, 'content-type': 'application/json' };
      req.body = body;
      req._body = body !== undefined;
      req.query = {};
      req.socket = { remoteAddress: '127.0.0.1' };
      const res: any = Object.create(app.response);
      EventEmitter.call(res);
      res.locals = {};
      res.statusCode = 200;
      res.req = req;
      res.setHeader = () => res;
      res.getHeader = () => undefined;
      res.removeHeader = () => {};
      res.status = (c: number) => { res.statusCode = c; return res; };
      res.json = (b: any) => resolve({ status: res.statusCode, body: b });
      res.send = (b: any) => resolve({ status: res.statusCode, body: b });
      app.handle(req, res, () => resolve({ status: 404, body: null }));
    });

  // Gate 1: Omitting approvedBy while submitting APPROVED must NOT self-approve
  const rSia = await callRoute('POST', '/api/v1/iso42001/ai-sia', { systemId: 'AI-SYS-001', approvalStatus: 'APPROVED' });
  assert.notEqual(rSia.status, 201, 'Self-approval SoD bypass when approvedBy omitted must be rejected');
}
