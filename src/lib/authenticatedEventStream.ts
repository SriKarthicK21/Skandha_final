// ============================================================================
// Gate 3b-3 (platform F-11, closes O-18) — authenticated server-sent events
// ----------------------------------------------------------------------------
// The browser `EventSource` API cannot set an Authorization header, which is why
// the telemetry and compliance-news streams were unauthenticated. This helper
// streams the same `text/event-stream` protocol over `fetch`, so the bearer token
// travels in the header exactly like every other API call — never in the URL.
//
// Usage:
//   const close = subscribeAuthenticatedEventStream('/api/telemetry/stream', {
//     onOpen: () => setConnected(true),
//     onEvent: (event, data) => { ... },
//     onDenied: () => setConnected(false),
//   });
//   return close;
// ============================================================================

const SESSION_TOKEN_KEY = 'grc_portal_state_v1_session_token';

export interface AuthenticatedStreamHandlers {
  onOpen?: () => void;
  /** Called for every frame; `data` is the parsed JSON when possible, else the raw string. */
  onEvent?: (event: string, data: any) => void;
  /** Called when the server refuses the connection (401/403). No retry is attempted. */
  onDenied?: (status: number) => void;
  /** Called on transport errors and before a scheduled reconnect. */
  onError?: (reason: string) => void;
}

export interface AuthenticatedStreamOptions extends AuthenticatedStreamHandlers {
  /** Reconnect on a clean or failed close. Default true. */
  reconnect?: boolean;
  /** Base backoff in ms; doubles up to maxBackoffMs. Default 1000. */
  baseBackoffMs?: number;
  maxBackoffMs?: number;
}

export interface AuthenticatedStreamHandle {
  close: () => void;
  readonly closed: boolean;
}

function readToken(): string | null {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Opens an authenticated event stream and returns a handle that aborts it.
 * Safe to call during React effect setup; the returned `close` is idempotent.
 */
export function subscribeAuthenticatedEventStream(
  url: string,
  options: AuthenticatedStreamOptions = {}
): AuthenticatedStreamHandle {
  const {
    onOpen,
    onEvent,
    onDenied,
    onError,
    reconnect = true,
    baseBackoffMs = 1000,
    maxBackoffMs = 15000,
  } = options;

  let closed = false;
  let controller: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;

  const stop = () => {
    closed = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    try {
      controller?.abort();
    } catch {
      /* already aborted */
    }
    controller = null;
  };

  const scheduleReconnect = () => {
    if (closed || !reconnect) return;
    const delay = Math.min(maxBackoffMs, baseBackoffMs * Math.pow(2, attempt++));
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void connect();
    }, delay);
  };

  const connect = async (): Promise<void> => {
    if (closed) return;

    const headers: Record<string, string> = { Accept: 'text/event-stream' };
    const token = readToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    controller = new AbortController();

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal,
        cache: 'no-store',
        credentials: 'same-origin',
      });
    } catch (err: any) {
      if (closed) return;
      onError?.(err?.name === 'AbortError' ? 'aborted' : 'network');
      scheduleReconnect();
      return;
    }

    if (response.status === 401 || response.status === 403) {
      // Refused, not transient: retrying would loop on a 401 forever.
      onDenied?.(response.status);
      stop();
      return;
    }

    if (!response.ok || !response.body) {
      onError?.(`http_${response.status}`);
      scheduleReconnect();
      return;
    }

    attempt = 0;
    onOpen?.();

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Frames are separated by a blank line (SSE spec).
        let sep: number;
        while ((sep = buffer.indexOf('\n\n')) !== -1) {
          const rawFrame = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);

          let eventName = 'message';
          const dataLines: string[] = [];
          for (const line of rawFrame.split(/\r?\n/)) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (!dataLines.length) continue;

          const raw = dataLines.join('\n');
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            /* keep the raw string */
          }
          onEvent?.(eventName, parsed);
        }
      }
    } catch (err: any) {
      if (!closed && err?.name !== 'AbortError') onError?.('stream_interrupted');
    } finally {
      try {
        reader.releaseLock();
      } catch {
        /* already released */
      }
    }

    if (!closed) {
      onError?.('stream_ended');
      scheduleReconnect();
    }
  };

  void connect();

  return {
    close: stop,
    get closed() {
      return closed;
    },
  };
}
