// ============================================================================
// SKANDA AI GUARDIAN — SERVICE WORKER RUNTIME & LIFECYCLE
// Path: extension/entrypoints/background.ts
//
// In accordance with WS-4, WS-5, and WS-6:
// 1. All listeners registered synchronously at top-level.
// 2. Zero setInterval / setTimeout for background lifecycle (uses chrome.alarms).
// 3. Static plaintext API credential completely removed.
// 4. Client-asserted tenant/organization/device identifiers eliminated.
// 5. Backend HTTP egress disabled in Increment 1 (local persistence only).
// 6. Cryptographic device identity initialized via WebCrypto in background context.
// 7. Strict message validation with sender verification against PLATFORM_REGISTRY.
// ============================================================================

import { DeviceIdentityManager } from '../lib/crypto/deviceKey';
import { LocalStateStore } from '../lib/storage/db';
import { validateMessage, type ExtensionMessage, type MessageResponse } from '../lib/messages/types';
import { validateOutboundPayload } from '../lib/privacy/dataClasses';
import { identifyPlatform } from '../lib/registry/platforms';
import { SafeLogger } from '../lib/utils/logger';

const logger = new SafeLogger('BackgroundWorker');
const ALARM_NAME = 'aig_health_sync_alarm';
const stateStore = LocalStateStore.getInstance();
const identityMgr = DeviceIdentityManager.getInstance();

export default defineBackground(() => {
  // Synchronous Top-Level Listener: Lifecycle onInstalled
  chrome.runtime.onInstalled.addListener(async (details) => {
    logger.info(`Extension installed/updated. Reason: ${details.reason}`);
    await setupAlarms();
    await runStartupHealthCheck();
  });

  // Synchronous Top-Level Listener: Lifecycle onStartup
  chrome.runtime.onStartup.addListener(async () => {
    logger.info('Browser startup detected.');
    await setupAlarms();
    await runStartupHealthCheck();
  });

  // Synchronous Top-Level Listener: Scheduling via chrome.alarms
  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_NAME) {
      await onPeriodicAlarm();
    }
  });

  // Synchronous Top-Level Listener: Message Dispatcher
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    handleIncomingMessage(message, sender)
      .then(res => sendResponse(res))
      .catch(err => {
        logger.error('Unhandled message error', 'MSG_ERR', err);
        sendResponse({ success: false, error: 'Internal handler failure', code: 'INTERNAL_ERROR' });
      });
    return true; // Keep message channel open for async response
  });

  logger.info('Background service worker listeners initialized synchronously.');
});

/**
 * Ensures idempotent alarm creation respecting platform minimum interval.
 */
async function setupAlarms(): Promise<void> {
  const existing = await chrome.alarms.get(ALARM_NAME);
  if (!existing) {
    chrome.alarms.create(ALARM_NAME, {
      delayInMinutes: 1,
      periodInMinutes: 1
    });
    logger.info(`Scheduled alarm ${ALARM_NAME} with 1-minute period.`);
  }
}

/**
 * Startup health check: verifies keypair self-signature and sets extension badge.
 */
async function runStartupHealthCheck(): Promise<void> {
  try {
    const identity = await identityMgr.initialize();
    logger.info(`Device identity verified. State: ${identity.state}`);

    if (chrome.action?.setBadgeText) {
      await chrome.action.setBadgeText({ text: 'ON' });
      await chrome.action.setBadgeBackgroundColor({ color: '#0284c7' });
    }
  } catch (err) {
    logger.error('Startup health check failed', 'INIT_FAIL', err);
    if (chrome.action?.setBadgeText) {
      await chrome.action.setBadgeText({ text: '!' });
      await chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
    }
  }
}

/**
 * Incoming message handler with strict sender verification.
 */
async function handleIncomingMessage(
  rawMessage: unknown,
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse> {
  // 1. Verify extension sender context
  if (sender.id !== chrome.runtime.id) {
    logger.warn('Untrusted message sender ID dropped', 'SENDER_ID_INVALID');
    return { success: false, error: 'Forbidden sender', code: 'SENDER_REJECTED' };
  }

  // 2. Validate sender origin against PLATFORM_REGISTRY or extension internal pages
  const senderUrl = sender.url || '';
  const isExtensionPage = senderUrl.startsWith(chrome.runtime.getURL(''));
  const isRegisteredPlatform = Boolean(identifyPlatform(senderUrl));

  if (!isExtensionPage && !isRegisteredPlatform) {
    logger.warn('Message from unregistered origin dropped', 'ORIGIN_REJECTED');
    return { success: false, error: 'Unregistered origin rejected', code: 'UNREGISTERED_ORIGIN' };
  }

  // 3. Schema validation (discriminated union)
  let message: ExtensionMessage;
  try {
    message = validateMessage(rawMessage);
  } catch (err) {
    logger.warn('Malformed message dropped', 'SCHEMA_INVALID');
    return { success: false, error: (err as Error).message, code: 'INVALID_SCHEMA' };
  }

  // 4. Dispatch validated message types
  switch (message.type) {
    case 'AIG_LOG_DECISION': {
      validateOutboundPayload({ dataClass: 'CLASS_B_DECISION', payload: message.payload });
      const dedupeKey = `decision:${message.payload.eventId}`;
      await stateStore.enqueueEvent({
        id: message.payload.eventId,
        type: 'DECISION',
        payload: message.payload,
        createdAt: new Date().toISOString(),
        retryCount: 0
      }, dedupeKey);
      return { success: true };
    }

    case 'AIG_LOG_DIAGNOSTIC': {
      validateOutboundPayload({ dataClass: 'CLASS_C_DIAGNOSTIC', payload: message.payload });
      await stateStore.enqueueEvent({
        id: crypto.randomUUID(),
        type: 'DIAGNOSTIC',
        payload: message.payload,
        createdAt: new Date().toISOString(),
        retryCount: 0
      });
      return { success: true };
    }

    case 'AIG_GET_PROTECTION_STATUS': {
      const identity = identityMgr.getRecord();
      return {
        success: true,
        data: {
          status: identity ? 'ACTIVE' : 'INITIALIZING',
          version: '1.0.0',
          egressDisabledInIncrement1: true
        }
      };
    }

    case 'AIG_GET_DEVICE_INFO': {
      const identity = identityMgr.getRecord();
      return {
        success: true,
        data: identity ? {
          installId: identity.installId,
          keyThumbprint: identity.keyThumbprint,
          publicKeySpkiBase64: identity.publicKeySpkiBase64,
          state: identity.state
        } : null
      };
    }

    case 'AIG_TAMPER_ALERT': {
      logger.warn(`Tamper alert on platform ${message.payload.platformId}: ${message.payload.tamperReason}`, 'TAMPER_ALERT');
      return { success: true };
    }
  }
}

/**
 * Periodic alarm handler: processes local outbox and updates diagnostics.
 * In Increment 1, real network transmission is suspended. Outbox events remain
 * buffered locally or are processed against a local mock transport in test mode.
 */
async function onPeriodicAlarm(): Promise<void> {
  const pending = await stateStore.getPendingEvents(20);
  if (pending.length > 0) {
    logger.info(`Outbox has ${pending.length} buffered events. Increment 1 local retention active.`);
  }
}
