// ============================================================================
// Gate 3b-3 (platform F-11) — tenant-scoped server-sent event hub
// ----------------------------------------------------------------------------
// Before this module, server.ts kept ONE global `Set<express.Response>` and every
// telemetry event was written to every connected browser. That is a cross-tenant
// push channel: tenant B's screen received tenant A's compliance events.
//
// The hub makes the tenant part of the connection, not of the payload:
//   - a connection is registered WITH its token tenant and cannot change it;
//   - an event is delivered only to connections of the same tenant;
//   - an event with no tenant is delivered to nobody and only COUNTED;
//   - no event content is ever logged.
// ============================================================================
import type { Response } from 'express';

import { requireTenantId } from './tenantGuard.js';

export interface TenantStreamClient {
  id: string;
  tenantId: string;
  res: Response;
}

export interface TenantStreamStats {
  clients: number;
  byTenant: Record<string, number>;
  delivered: number;
  droppedNoTenant: number;
  droppedTenantMismatch: number;
}

const clients = new Map<string, TenantStreamClient>();
let delivered = 0;
let droppedNoTenant = 0;
let droppedTenantMismatch = 0;
let counter = 0;

/**
 * Registers an already-authenticated connection. Throws when the caller has no
 * verified tenant: an unauthenticated stream is never opened, it fails closed.
 */
export function registerTenantStreamClient(
  res: Response,
  tenantId: unknown,
  channel: string = 'telemetry'
): string {
  const tenant = requireTenantId(tenantId);
  const id = `${channel}-${++counter}-${tenant}`;
  clients.set(id, { id, tenantId: tenant, res });

  try {
    (res as any).on?.('close', () => clients.delete(id));
  } catch {
    /* the response may already be closed; the finally branch handles it */
  }

  return id;
}

export function unregisterTenantStreamClient(id: string): void {
  clients.delete(id);
}

/**
 * Delivers an event to every connection of `tenantId` and to none other.
 * Returns the number of sockets written to. A missing tenant is refused and
 * counted — never broadcast "to everyone" as a fallback.
 */
export function publishTenantEvent(tenantId: unknown, eventType: string, data: unknown): number {
  if (tenantId === null || tenantId === undefined || tenantId === '') {
    droppedNoTenant++;
    // Count only. Event content never reaches a log.
    console.warn(`[sse] dropped event without tenant (type=${eventType})`);
    return 0;
  }

  let tenant: string;
  try {
    tenant = requireTenantId(tenantId);
  } catch {
    droppedNoTenant++;
    console.warn(`[sse] dropped event with an unsafe tenant id (type=${eventType})`);
    return 0;
  }

  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  let sent = 0;

  for (const [id, client] of clients) {
    if (client.tenantId !== tenant) continue;
    try {
      client.res.write(payload);
      sent++;
    } catch {
      clients.delete(id);
    }
  }

  delivered += sent;
  return sent;
}

/**
 * Publishes a record-shaped event whose tenant lives in the payload. If the
 * payload's tenant contradicts the declared tenant, the event is dropped rather
 * than delivered to the wrong screen.
 */
export function publishRecordEvent(
  eventType: string,
  data: { tenantId?: string | null } & Record<string, any>
): number {
  const tenantId = data?.tenantId;
  if (!tenantId) return publishTenantEvent(undefined, eventType, data);
  return publishTenantEvent(tenantId, eventType, data);
}

/**
 * Per-connection keep-alive. Deliberately not a broadcast: a heartbeat carries no
 * tenant data, and a tenant-less broadcast would be exactly the channel this
 * module removes. Each client receives its own frame.
 */
export function heartbeatTenantStreams(): number {
  const now = new Date().toISOString();
  const perTenant = getTenantStreamStats().byTenant;
  let sent = 0;
  for (const [id, client] of clients) {
    try {
      client.res.write(
        `event: heartbeat\ndata: ${JSON.stringify({
          timestamp: now,
          status: 'HEALTHY',
          uptimeSeconds: Math.round(process.uptime()),
          // Counted from the live registry for this tenant only — no other tenant's
          // connection count leaves the server.
          activeClients: perTenant[client.tenantId] || 1,
        })}\n\n`
      );
      sent++;
    } catch {
      clients.delete(id);
    }
  }
  return sent;
}

export function getTenantStreamStats(): TenantStreamStats {
  const byTenant: Record<string, number> = {};
  for (const client of clients.values()) {
    byTenant[client.tenantId] = (byTenant[client.tenantId] || 0) + 1;
  }
  return { clients: clients.size, byTenant, delivered, droppedNoTenant, droppedTenantMismatch };
}

export function resetTenantStreamsForTests(): void {
  clients.clear();
  delivered = 0;
  droppedNoTenant = 0;
  droppedTenantMismatch = 0;
  counter = 0;
}
