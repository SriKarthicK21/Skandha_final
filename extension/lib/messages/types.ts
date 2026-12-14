// ============================================================================
// SKANDA AI GUARDIAN — DISCRIMINATED UNION MESSAGE SCHEMAS
// Path: extension/lib/messages/types.ts
//
// In accordance with WS-3.3:
// Strict, typed discriminated-union message schemas between content scripts
// and background service worker.
//
// Security Constraints:
// 1. Unknown message types rejected immediately.
// 2. Strict size limits (max 64 KB payload).
// 3. Sender origin validated against PLATFORM_REGISTRY by background handler.
// 4. Zero raw prompt or document content transmitted in messages.
// ============================================================================

import type { ClassBDecisionPayload, ClassCDiagnosticPayload } from '../privacy/dataClasses';

export type ExtensionMessage =
  | {
      readonly type: 'AIG_LOG_DECISION';
      readonly payload: ClassBDecisionPayload;
    }
  | {
      readonly type: 'AIG_LOG_DIAGNOSTIC';
      readonly payload: ClassCDiagnosticPayload;
    }
  | {
      readonly type: 'AIG_GET_PROTECTION_STATUS';
    }
  | {
      readonly type: 'AIG_GET_DEVICE_INFO';
    }
  | {
      readonly type: 'AIG_TAMPER_ALERT';
      readonly payload: {
        readonly platformId: string;
        readonly tamperReason: string;
        readonly attemptCount: number;
      };
    };

export interface MessageResponse<T = unknown> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: string;
  readonly code?: string;
}

export const MAX_MESSAGE_PAYLOAD_BYTES = 64 * 1024; // 64 KB maximum message boundary

export function validateMessage(message: unknown): ExtensionMessage {
  if (typeof message !== 'object' || message === null) {
    throw new Error('INVALID_MESSAGE: Message must be an object');
  }

  const msg = message as Record<string, unknown>;
  const msgType = msg.type;

  if (typeof msgType !== 'string') {
    throw new Error('INVALID_MESSAGE: Missing message type');
  }

  switch (msgType) {
    case 'AIG_LOG_DECISION': {
      if (typeof msg.payload !== 'object' || msg.payload === null) {
        throw new Error('INVALID_MESSAGE: AIG_LOG_DECISION payload missing');
      }
      return message as ExtensionMessage;
    }
    case 'AIG_LOG_DIAGNOSTIC': {
      if (typeof msg.payload !== 'object' || msg.payload === null) {
        throw new Error('INVALID_MESSAGE: AIG_LOG_DIAGNOSTIC payload missing');
      }
      return message as ExtensionMessage;
    }
    case 'AIG_GET_PROTECTION_STATUS':
    case 'AIG_GET_DEVICE_INFO':
      return message as ExtensionMessage;
    case 'AIG_TAMPER_ALERT': {
      const p = msg.payload as Record<string, unknown>;
      if (!p || typeof p.platformId !== 'string' || typeof p.tamperReason !== 'string') {
        throw new Error('INVALID_MESSAGE: AIG_TAMPER_ALERT payload invalid');
      }
      return message as ExtensionMessage;
    }
    default:
      throw new Error(`INVALID_MESSAGE: Unknown message type: ${String(msgType)}`);
  }
}
