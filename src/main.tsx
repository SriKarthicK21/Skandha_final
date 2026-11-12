// Must stay the first import: defines missing Node globals (e.g. `process`)
// before any module in the application graph reads them. See the module for
// why some server modules are reachable from the browser bundle.
import './lib/nodeStubs/browserEnv';

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './i18n';
import App from './App.tsx';
import './index.css';

/**
 * Attach the server-issued session token to every API request.
 *
 * The platform has 150+ independent `fetch()` call sites and no shared API
 * client, so instead of editing each one the token is injected centrally here.
 * The token itself is persisted by GRCContext when a real login succeeds
 * (`POST /api/v1/auth/login` → sessionContext.sessionToken).
 *
 * Requests without a token are left untouched: in development the API auth
 * gate may be off, and a malformed header would be worse than an absent one.
 */
const SESSION_TOKEN_KEY = 'grc_portal_state_v1_session_token';

if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
  try {
    const nativeFetch = window.fetch.bind(window);

    const interceptedFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      let nextInit = init;

      try {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : (input as Request).url;

        const isApiCall = typeof url === 'string' && (url.startsWith('/api/') || url.startsWith('/scim/') || url.includes('/api/'));

        if (isApiCall) {
          const token = localStorage.getItem(SESSION_TOKEN_KEY);
          if (token) {
            const headers = new Headers(
              init?.headers || (input instanceof Request ? input.headers : undefined)
            );
            if (!headers.has('Authorization')) {
              headers.set('Authorization', `Bearer ${token}`);
              nextInit = {...(init || {}), headers};
            }
          }
        }
      } catch {
        // Never let header injection break a request; fall through untouched.
      }

      return nativeFetch(input, nextInit);
    };

    try {
      Object.defineProperty(window, 'fetch', {
        value: interceptedFetch,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } catch {
      try {
        (window as any).fetch = interceptedFetch;
      } catch (e) {
        console.warn('[main] Could not patch window.fetch:', e);
      }
    }
  } catch (err) {
    console.warn('[main] Fetch interceptor initialization skipped:', err);
  }
}

// Global unhandled error & promise rejection listener for startup diagnostics
if (typeof window !== 'undefined') {
  const showDiagnosticOverlay = (msg: string, stack?: string) => {
    try {
      const root = document.getElementById('root');
      if (root && root.children.length === 0) {
        root.innerHTML = `
          <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0f172a; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; padding: 24px;">
            <div style="max-width: 640px; width: 100%; background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 32px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
              <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
                <div style="width: 40px; height: 40px; border-radius: 8px; background: rgba(239, 68, 68, 0.2); color: #ef4444; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold;">!</div>
                <div>
                  <h1 style="font-size: 18px; font-weight: 700; margin: 0; color: #f1f5f9;">SKANDA Application Startup Diagnostic</h1>
                  <p style="font-size: 12px; color: #94a3b8; margin: 2px 0 0 0;">An initialization error occurred.</p>
                </div>
              </div>
              <div style="background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 12px; margin-bottom: 20px; font-family: monospace; font-size: 12px; color: #f87171; overflow-x: auto; white-space: pre-wrap;">${msg}${stack ? '\n\n' + stack : ''}</div>
              <div style="display: flex; gap: 12px;">
                <button onclick="window.location.reload()" style="padding: 8px 16px; background: #2563eb; color: white; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">Reload Application</button>
                <button onclick="localStorage.clear(); sessionStorage.clear(); window.location.reload();" style="padding: 8px 16px; background: #334155; color: #e2e8f0; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">Clear Cache & Reload</button>
              </div>
            </div>
          </div>
        `;
      }
    } catch {}
  };

  window.addEventListener('error', (event) => {
    console.error('[SKANDA Diagnostic] Uncaught error:', event.error || event.message);
    showDiagnosticOverlay(event.message || String(event.error), event.error?.stack);
  });

  window.addEventListener('unhandledrejection', (event) => {
    console.error('[SKANDA Diagnostic] Unhandled rejection:', event.reason);
    showDiagnosticOverlay(String(event.reason?.message || event.reason), event.reason?.stack);
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
} else {
  console.error('[SKANDA] Fatal: #root DOM element not found');
}
