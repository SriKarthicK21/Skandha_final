// ============================================================================
// SKANDA ENTERPRISE GRC: INTL REGIONAL FORMATTERS
// Path: src/i18n/formatters.ts
// ============================================================================

import { SupportedLocale, SupportedCurrencyCode } from '../types/i18n';
import { getLocaleMetadata } from './localeRegistry';
import { DEFAULT_LOCALE } from './config';

/**
 * Format currency using native Intl.NumberFormat.
 * CRITICAL FINANCIAL INTEGRITY: Formats display only; NEVER mutates the underlying numeric value.
 */
export function formatCurrency(
  amount: number,
  currencyCode?: SupportedCurrencyCode,
  locale?: SupportedLocale,
  options?: Intl.NumberFormatOptions
): string {
  const targetLocale = locale || DEFAULT_LOCALE;
  const meta = getLocaleMetadata(targetLocale);
  const targetCurrency = currencyCode || meta.defaultCurrency;

  if (typeof amount !== 'number' || isNaN(amount)) {
    return `${targetCurrency} 0.00`;
  }

  try {
    return new Intl.NumberFormat(targetLocale, {
      style: 'currency',
      currency: targetCurrency,
      currencyDisplay: 'symbol',
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
      ...options
    }).format(amount);
  } catch (err) {
    // Fallback formatting if Intl engine throws on non-standard configuration
    return `${targetCurrency} ${amount.toFixed(2)}`;
  }
}

/**
 * Format date using native Intl.DateTimeFormat with timezone awareness.
 */
export function formatDate(
  dateInput: Date | string | number,
  locale?: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
  timezone?: string
): string {
  if (!dateInput) return '—';
  const targetLocale = locale || DEFAULT_LOCALE;
  const meta = getLocaleMetadata(targetLocale);
  const targetTimezone = timezone || meta.defaultTimezone;

  const dateObj = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(dateObj.getTime())) return '—';

  try {
    return new Intl.DateTimeFormat(targetLocale, {
      timeZone: targetTimezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString();
  }
}

/**
 * Format timestamp into date + time with timezone indicator.
 */
export function formatDateTime(
  dateInput: Date | string | number,
  locale?: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
  timezone?: string
): string {
  if (!dateInput) return '—';
  const targetLocale = locale || DEFAULT_LOCALE;
  const meta = getLocaleMetadata(targetLocale);
  const targetTimezone = timezone || meta.defaultTimezone;

  const dateObj = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(dateObj.getTime())) return '—';

  try {
    return new Intl.DateTimeFormat(targetLocale, {
      timeZone: targetTimezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: targetLocale !== 'zh-SG',
      ...options
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleString();
  }
}

/**
 * Format number with localized digit grouping (e.g. Indian numbering lakhs/crores vs International thousands).
 */
export function formatNumber(
  value: number,
  locale?: SupportedLocale,
  options?: Intl.NumberFormatOptions
): string {
  const targetLocale = locale || DEFAULT_LOCALE;
  if (typeof value !== 'number' || isNaN(value)) return '0';

  try {
    return new Intl.NumberFormat(targetLocale, options).format(value);
  } catch {
    return value.toString();
  }
}

/**
 * Format percentage (e.g., 0.85 -> 85% or 85.0%).
 */
export function formatPercent(
  value: number,
  locale?: SupportedLocale,
  decimals: number = 0
): string {
  const targetLocale = locale || DEFAULT_LOCALE;
  if (typeof value !== 'number' || isNaN(value)) return '0%';

  // If value is between 0 and 1, multiply by 100 or use style: 'percent'
  const isRatio = value <= 1 && value >= -1;
  const normalizedValue = isRatio ? value : value / 100;

  try {
    return new Intl.NumberFormat(targetLocale, {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(normalizedValue);
  } catch {
    return `${(normalizedValue * 100).toFixed(decimals)}%`;
  }
}

/**
 * Format relative time (e.g. "3 hours ago", "in 2 days").
 */
export function formatRelativeTime(
  dateInput: Date | string | number,
  locale?: SupportedLocale
): string {
  if (!dateInput) return '—';
  const targetLocale = locale || DEFAULT_LOCALE;

  const dateObj = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(dateObj.getTime())) return '—';

  const elapsedSeconds = Math.round((dateObj.getTime() - Date.now()) / 1000);

  // Fallback to simple formatting if RelativeTimeFormat is unavailable
  if (typeof Intl.RelativeTimeFormat === 'undefined') {
    const mins = Math.abs(Math.round(elapsedSeconds / 60));
    return elapsedSeconds < 0 ? `${mins}m ago` : `in ${mins}m`;
  }

  const rtf = new Intl.RelativeTimeFormat(targetLocale, { numeric: 'auto' });

  const units: Array<{ limit: number; divisor: number; unit: Intl.RelativeTimeFormatUnit }> = [
    { limit: 60, divisor: 1, unit: 'second' },
    { limit: 3600, divisor: 60, unit: 'minute' },
    { limit: 86400, divisor: 3600, unit: 'hour' },
    { limit: 2592000, divisor: 86400, unit: 'day' },
    { limit: 31536000, divisor: 2592000, unit: 'month' },
    { limit: Infinity, divisor: 31536000, unit: 'year' }
  ];

  const absSeconds = Math.abs(elapsedSeconds);
  for (const { limit, divisor, unit } of units) {
    if (absSeconds < limit) {
      const amount = Math.round(elapsedSeconds / divisor);
      try {
        return rtf.format(amount, unit);
      } catch {
        return `${amount} ${unit}`;
      }
    }
  }

  return 'just now';
}
