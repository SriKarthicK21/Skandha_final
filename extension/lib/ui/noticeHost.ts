// ============================================================================
// SKANDA AI GUARDIAN — ISOLATED CLOSED SHADOW DOM NOTIFICATION HOST
// Path: extension/lib/ui/noticeHost.ts
//
// In accordance with WS-3:
// Eliminates insecure direct page-DOM injection. Renders UI dialogs inside a
// closed Shadow DOM (#shadow-root (closed)).
//
// Strict Rules:
// 1. ZERO innerHTML, outerHTML, insertAdjacentHTML, document.write.
// 2. All nodes created via document.createElement and populated via textContent.
// 3. Encapsulated constructable styling immune to host page CSS bleeding.
// 4. Closed shadow DOM limits documented: informational only, not a hard
//    security boundary against hostile pre-installed page scripts.
// ============================================================================

export type NotificationState =
  | 'INFO'
  | 'WARN'
  | 'RESTRICTED'
  | 'BLOCKED'
  | 'POLICY_UNAVAILABLE'
  | 'DEGRADED';

export interface NotificationAction {
  readonly label: string;
  readonly isPrimary?: boolean;
  readonly isDanger?: boolean;
  readonly run: () => void;
}

export interface NotificationOptions {
  readonly state: NotificationState;
  readonly title: string;
  readonly message: string;
  readonly platformDisplayName: string;
  readonly ruleCategory?: string;
  readonly actions?: readonly NotificationAction[];
  readonly autoDismissMs?: number;
  readonly onDismiss?: () => void;
}

const NOTIFICATION_CSS = `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
.aig-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(3, 7, 18, 0.72);
  backdrop-filter: blur(4px);
  animation: aig-fade 150ms ease-out;
}
.aig-card {
  position: relative;
  width: min(480px, calc(100vw - 32px));
  background: #0f172a;
  color: #f8fafc;
  border: 1px solid #334155;
  border-radius: 14px;
  padding: 22px 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
  box-sizing: border-box;
  animation: aig-slide 200ms cubic-bezier(0.16, 1, 0.3, 1);
}
.aig-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.aig-badge {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 6px;
}
.aig-badge-blocked { background: #7f1d1d; color: #fecaca; border: 1px solid #991b1b; }
.aig-badge-warn { background: #78350f; color: #fde68a; border: 1px solid #92400e; }
.aig-badge-restricted { background: #1e3a8a; color: #bfdbfe; border: 1px solid #1d4ed8; }
.aig-badge-info { background: #14532d; color: #bbf7d0; border: 1px solid #166534; }
.aig-badge-unavailable { background: #374151; color: #e5e7eb; border: 1px solid #4b5563; }
.aig-badge-degraded { background: #831843; color: #fbcfe8; border: 1px solid #9d174d; }

.aig-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #f8fafc;
  line-height: 1.3;
}
.aig-platform {
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 12px;
}
.aig-message {
  font-size: 13.5px;
  line-height: 1.55;
  color: #cbd5e1;
  margin: 0 0 20px 0;
  word-break: break-word;
}
.aig-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.aig-button {
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 14px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 120ms ease;
}
.aig-button:focus-visible {
  outline: 2px solid #38bdf8;
  outline-offset: 2px;
}
.aig-btn-primary { background: #0284c7; color: #ffffff; border-color: #0369a1; }
.aig-btn-primary:hover { background: #0369a1; }
.aig-btn-danger { background: #dc2626; color: #ffffff; border-color: #b91c1c; }
.aig-btn-danger:hover { background: #b91c1c; }
.aig-btn-secondary { background: #1e293b; color: #e2e8f0; border-color: #475569; }
.aig-btn-secondary:hover { background: #334155; }

@keyframes aig-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes aig-slide {
  from { opacity: 0; transform: scale(0.96) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
`;

export class NoticeHost {
  private static instance: NoticeHost | null = null;
  private hostElement: HTMLElement | null = null;
  private closedShadow: ShadowRoot | null = null;
  private tamperObserver: MutationObserver | null = null;
  private tamperAttempts = 0;
  private activeDismissTimer: ReturnType<typeof setTimeout> | null = null;

  static getInstance(): NoticeHost {
    if (!NoticeHost.instance) {
      NoticeHost.instance = new NoticeHost();
    }
    return NoticeHost.instance;
  }

  /**
   * Initializes host element in top document with closed shadow DOM.
   */
  private ensureHost(): { host: HTMLElement; shadow: ShadowRoot } {
    if (this.hostElement && this.closedShadow && document.contains(this.hostElement)) {
      return { host: this.hostElement, shadow: this.closedShadow };
    }

    // Clean up any stale host
    this.hostElement?.remove();

    const host = document.createElement('div');
    host.setAttribute('data-skanda-guardian-host', 'true');
    host.setAttribute('aria-live', 'assertive');
    host.setAttribute('role', 'alert');

    // Closed shadow DOM encapsulation
    const shadow = host.attachShadow({ mode: 'closed' });

    // Inject encapsulated styles
    const styleEl = document.createElement('style');
    styleEl.textContent = NOTIFICATION_CSS;
    shadow.appendChild(styleEl);

    document.documentElement.appendChild(host);
    this.hostElement = host;
    this.closedShadow = shadow;

    // Attach anti-tamper observer
    this.initTamperObserver();

    return { host, shadow };
  }

  /**
   * Anti-tamper monitoring: verifies host element presence in page DOM.
   */
  private initTamperObserver(): void {
    this.tamperObserver?.disconnect();
    this.tamperObserver = new MutationObserver(() => {
      if (this.hostElement && !document.contains(this.hostElement)) {
        this.tamperAttempts++;
        if (this.tamperAttempts <= 3) {
          // Re-attach up to 3 times
          document.documentElement.appendChild(this.hostElement);
        }
      }
    });

    this.tamperObserver.observe(document.documentElement, {
      childList: true,
      subtree: false
    });
  }

  /**
   * Displays an isolated notification dialog.
   */
  show(opts: NotificationOptions): void {
    if (this.activeDismissTimer) {
      clearTimeout(this.activeDismissTimer);
      this.activeDismissTimer = null;
    }

    const { shadow } = this.ensureHost();

    // Clear previous card, keep style element
    const existingCard = shadow.querySelector('.aig-backdrop');
    existingCard?.remove();

    // Construct DOM elements using strict createElement / textContent
    const backdrop = document.createElement('div');
    backdrop.className = 'aig-backdrop';

    const card = document.createElement('div');
    card.className = 'aig-card';

    // Header with Badge & Title
    const header = document.createElement('div');
    header.className = 'aig-header';

    const badge = document.createElement('span');
    badge.className = `aig-badge aig-badge-${opts.state.toLowerCase()}`;
    badge.textContent = opts.state.replace('_', ' ');

    const title = document.createElement('h2');
    title.className = 'aig-title';
    title.textContent = opts.title;

    header.appendChild(badge);
    header.appendChild(title);

    // Platform Context Subtitle
    const platform = document.createElement('div');
    platform.className = 'aig-platform';
    platform.textContent = `Monitored Surface: ${opts.platformDisplayName}`;

    // Body Message
    const message = document.createElement('p');
    message.className = 'aig-message';
    message.textContent = opts.message;

    // Actions Row
    const actionsRow = document.createElement('div');
    actionsRow.className = 'aig-actions';

    const dismiss = () => {
      backdrop.remove();
      opts.onDismiss?.();
    };

    if (opts.actions && opts.actions.length > 0) {
      for (const act of opts.actions) {
        const btn = document.createElement('button');
        btn.className = `aig-button ${
          act.isDanger ? 'aig-btn-danger' : act.isPrimary ? 'aig-btn-primary' : 'aig-btn-secondary'
        }`;
        btn.textContent = act.label;
        btn.onclick = () => {
          dismiss();
          act.run();
        };
        actionsRow.appendChild(btn);
      }
    } else {
      // Default acknowledge button
      const closeBtn = document.createElement('button');
      closeBtn.className = 'aig-button aig-btn-secondary';
      closeBtn.textContent = 'Acknowledge';
      closeBtn.onclick = dismiss;
      actionsRow.appendChild(closeBtn);
    }

    card.appendChild(header);
    card.appendChild(platform);
    card.appendChild(message);
    card.appendChild(actionsRow);
    backdrop.appendChild(card);
    shadow.appendChild(backdrop);

    // Auto-dismiss for transient non-blocking states
    if (opts.autoDismissMs && opts.autoDismissMs > 0 && opts.state !== 'BLOCKED' && opts.state !== 'DEGRADED') {
      this.activeDismissTimer = setTimeout(() => {
        dismiss();
      }, opts.autoDismissMs);
    }
  }

  /**
   * Dismisses any active notification.
   */
  dismiss(): void {
    if (this.closedShadow) {
      const backdrop = this.closedShadow.querySelector('.aig-backdrop');
      backdrop?.remove();
    }
  }
}
