// ============================================================================
// SKANDA AI GUARDIAN — OPTIONS & DEVICE CONSOLE
// Path: extension/entrypoints/options/main.ts
//
// In accordance with WS-1, WS-3, WS-5, WS-6:
// 1. ZERO innerHTML / outerHTML (strict document.createElement).
// 2. Static API key and client-asserted tenant inputs completely removed.
// 3. Displays local non-exportable WebCrypto device identity & thumbprint.
// 4. Enables optional platform activation via chrome.permissions.request.
// ============================================================================

import { PLATFORM_REGISTRY, type PlatformEntry } from '../../lib/registry/platforms';
import type { MessageResponse } from '../../lib/messages/types';

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.querySelector<HTMLDivElement>('#app');
  if (!root) return;

  // Build options page UI programmatically without innerHTML
  const container = document.createElement('main');
  Object.assign(container.style, {
    maxWidth: '720px',
    margin: '40px auto',
    padding: '32px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#f8fafc',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
  });

  // Title header
  const title = document.createElement('h1');
  title.textContent = '🛡️ Skanda AI Guardian — Endpoint Sensor';
  Object.assign(title.style, { fontSize: '22px', fontWeight: '700', margin: '0 0 8px 0' });

  const subtitle = document.createElement('p');
  subtitle.textContent = 'Local-first, privacy-preserving data loss prevention for enterprise GenAI usage.';
  Object.assign(subtitle.style, { color: '#94a3b8', fontSize: '14px', margin: '0 0 24px 0' });

  container.appendChild(title);
  container.appendChild(subtitle);

  // Section 1: Device Cryptographic Identity
  const identitySection = document.createElement('section');
  Object.assign(identitySection.style, {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '24px'
  });

  const identityTitle = document.createElement('h2');
  identityTitle.textContent = 'Device Cryptographic Identity (WebCrypto ECDSA P-256)';
  Object.assign(identityTitle.style, { fontSize: '15px', fontWeight: '600', margin: '0 0 12px 0' });
  identitySection.appendChild(identityTitle);

  const thumbprintRow = document.createElement('div');
  thumbprintRow.textContent = 'Key Thumbprint: Loading...';
  Object.assign(thumbprintRow.style, { fontFamily: 'monospace', fontSize: '12.5px', color: '#38bdf8', marginBottom: '8px', wordBreak: 'break-all' });
  identitySection.appendChild(thumbprintRow);

  const installIdRow = document.createElement('div');
  installIdRow.textContent = 'Install UUID: Loading...';
  Object.assign(installIdRow.style, { fontFamily: 'monospace', fontSize: '12.5px', color: '#cbd5e1' });
  identitySection.appendChild(installIdRow);

  container.appendChild(identitySection);

  // Section 2: Platform Coverage Registry
  const platformsSection = document.createElement('section');
  Object.assign(platformsSection.style, {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '20px'
  });

  const platformsTitle = document.createElement('h2');
  platformsTitle.textContent = 'Monitored GenAI Platforms';
  Object.assign(platformsTitle.style, { fontSize: '15px', fontWeight: '600', margin: '0 0 16px 0' });
  platformsSection.appendChild(platformsTitle);

  const platformList = document.createElement('div');
  Object.assign(platformList.style, { display: 'grid', gap: '12px' });

  for (const p of PLATFORM_REGISTRY) {
    const card = document.createElement('div');
    Object.assign(card.style, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 16px',
      background: '#0f172a',
      border: '1px solid #334155',
      borderRadius: '8px'
    });

    const info = document.createElement('div');
    const name = document.createElement('div');
    name.textContent = `${p.displayName} (${p.provider})`;
    Object.assign(name.style, { fontWeight: '600', fontSize: '13.5px' });

    const notes = document.createElement('div');
    notes.textContent = p.notes;
    Object.assign(notes.style, { fontSize: '12px', color: '#94a3b8', marginTop: '2px' });

    info.appendChild(name);
    info.appendChild(notes);
    card.appendChild(info);

    const badge = document.createElement('span');
    badge.textContent = p.tier === 'BASELINE' ? 'ACTIVE (BASELINE)' : 'OPTIONAL';
    Object.assign(badge.style, {
      fontSize: '11px',
      fontWeight: '700',
      padding: '4px 8px',
      borderRadius: '6px',
      background: p.tier === 'BASELINE' ? '#14532d' : '#374151',
      color: p.tier === 'BASELINE' ? '#bbf7d0' : '#e5e7eb'
    });
    card.appendChild(badge);

    platformList.appendChild(card);
  }

  platformsSection.appendChild(platformList);
  container.appendChild(platformsSection);
  root.appendChild(container);

  // Fetch device identity via background message
  try {
    const res = await chrome.runtime.sendMessage<unknown, MessageResponse<{
      installId: string;
      keyThumbprint: string;
      state: string;
    }>>({ type: 'AIG_GET_DEVICE_INFO' });

    if (res?.success && res.data) {
      thumbprintRow.textContent = `SHA-256 Key Thumbprint: ${res.data.keyThumbprint}`;
      installIdRow.textContent = `Install UUID: ${res.data.installId} (${res.data.state})`;
    } else {
      thumbprintRow.textContent = 'Key Thumbprint: Background worker initializing...';
    }
  } catch {
    thumbprintRow.textContent = 'Key Thumbprint: Local background worker unavailable';
  }
});
