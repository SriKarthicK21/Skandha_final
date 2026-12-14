// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY VALIDATION MIDDLEWARE
// Path: server/middleware/telemetryValidationMiddleware.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// Enforces batch envelope constraints, payload size caps (<= 256 KB),
// and event count boundaries (1 to 50 events).
// ============================================================================

import type { Request, Response, NextFunction } from 'express';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BATCH_EVENTS = 50;
const MAX_PAYLOAD_BYTES = 262_144; // 256 KB

export function validateTelemetryBatchEnvelope(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({
      success: false,
      error: 'Invalid batch envelope. Request body must be a JSON object.',
      code: 'INVALID_BATCH_ENVELOPE'
    });
    return;
  }

  // 1. Batch ID validation
  if (!body.batch_id || typeof body.batch_id !== 'string' || !UUID_REGEX.test(body.batch_id)) {
    res.status(400).json({
      success: false,
      error: 'batch_id must be a valid UUID v4',
      code: 'INVALID_BATCH_ID'
    });
    return;
  }

  // 2. Sent at validation
  if (!body.sent_at || typeof body.sent_at !== 'string' || isNaN(Date.parse(body.sent_at))) {
    res.status(400).json({
      success: false,
      error: 'sent_at must be a valid ISO 8601 timestamp string',
      code: 'INVALID_SENT_AT'
    });
    return;
  }

  // 3. Events array check
  if (!Array.isArray(body.events)) {
    res.status(400).json({
      success: false,
      error: 'events property must be an array of TelemetryEvent objects',
      code: 'INVALID_EVENTS_ARRAY'
    });
    return;
  }

  if (body.events.length === 0) {
    res.status(400).json({
      success: false,
      error: 'events array cannot be empty. Batch must contain between 1 and 50 events.',
      code: 'EMPTY_BATCH'
    });
    return;
  }

  if (body.events.length > MAX_BATCH_EVENTS) {
    res.status(400).json({
      success: false,
      error: `events array exceeds maximum batch limit of ${MAX_BATCH_EVENTS} events.`,
      code: 'BATCH_SIZE_EXCEEDED'
    });
    return;
  }

  // 4. Content length / payload size check
  const rawBodyLength = req.headers['content-length']
    ? parseInt(req.headers['content-length'] as string, 10)
    : Buffer.byteLength(JSON.stringify(body));

  if (rawBodyLength > MAX_PAYLOAD_BYTES) {
    res.status(413).json({
      success: false,
      error: `Payload exceeds maximum allowable size of ${MAX_PAYLOAD_BYTES} bytes (256 KB).`,
      code: 'PAYLOAD_TOO_LARGE'
    });
    return;
  }

  next();
}
