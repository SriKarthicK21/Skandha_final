// ============================================================================
// SKANDA ENTERPRISE GRC: FALLBACK & MISSING TRANSLATION MANAGER
// Path: src/i18n/fallbackManager.ts
// ============================================================================

import { SupportedLocale } from '../types/i18n';
import { FALLBACK_LOCALE } from './config';

export interface MissingKeyReport {
  locale: string;
  namespace: string;
  key: string;
  timestamp: string;
  fallbackUsed: string;
}

class FallbackManager {
  private missingKeys: Map<string, MissingKeyReport> = new Map();
  private listeners: Array<(report: MissingKeyReport) => void> = [];

  /**
   * Log and track when a key was not found in the active locale.
   */
  public recordMissingKey(locale: string, namespace: string, key: string, fallbackValue?: string): void {
    const compositeKey = `${locale}:${namespace}:${key}`;
    if (!this.missingKeys.has(compositeKey)) {
      const report: MissingKeyReport = {
        locale,
        namespace,
        key,
        timestamp: new Date().toISOString(),
        fallbackUsed: fallbackValue || key
      };
      this.missingKeys.set(compositeKey, report);
      this.notifyListeners(report);

      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[SKANDA i18n] Missing translation in '${locale}': [${namespace}] ${key}. Using fallback.`);
      }
    }
  }

  /**
   * Get all registered missing keys.
   */
  public getMissingKeys(): MissingKeyReport[] {
    return Array.from(this.missingKeys.values());
  }

  /**
   * Get missing keys count grouped by locale.
   */
  public getMissingKeysCountByLocale(): Record<string, number> {
    const summary: Record<string, number> = {};
    for (const report of this.missingKeys.values()) {
      summary[report.locale] = (summary[report.locale] || 0) + 1;
    }
    return summary;
  }

  /**
   * Clear the missing keys cache.
   */
  public clear(): void {
    this.missingKeys.clear();
  }

  public subscribe(listener: (report: MissingKeyReport) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(report: MissingKeyReport): void {
    for (const listener of this.listeners) {
      try {
        listener(report);
      } catch (err) {
        console.error('[FallbackManager] Listener error:', err);
      }
    }
  }
}

export const fallbackManager = new FallbackManager();
