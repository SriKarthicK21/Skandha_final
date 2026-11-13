// ============================================================================
// SKANDA ZTNA — small input validation helpers (no external dependency)
// Path: server/services/ztna/ZtnaValidation.ts
// ============================================================================
import { ZtnaError } from './ZtnaErrors.js';

export function reqString(body: any, key: string, opts: { min?: number; max?: number } = {}): string {
  const v = body?.[key];
  const min = opts.min ?? 1, max = opts.max ?? 256;
  if (typeof v !== 'string' || v.trim().length < min || v.length > max) {
    throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be a string of ${min}–${max} characters`);
  }
  return v.trim();
}

export function optString(body: any, key: string, max = 256): string | undefined {
  const v = body?.[key];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string' || v.length > max) throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be a string of at most ${max} characters`);
  return v.trim();
}

export function reqBool(body: any, key: string): boolean {
  const v = body?.[key];
  if (typeof v !== 'boolean') throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be a boolean`);
  return v;
}

export function reqInt(body: any, key: string, min: number, max: number): number {
  const v = body?.[key];
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be an integer between ${min} and ${max}`);
  }
  return v;
}

export function reqEnum<T extends string>(body: any, key: string, allowed: readonly T[]): T {
  const v = body?.[key];
  if (!allowed.includes(v)) throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be one of ${allowed.join(', ')}`);
  return v as T;
}

export function optEnum<T extends string>(body: any, key: string, allowed: readonly T[], fallback: T): T {
  const v = body?.[key];
  if (v === undefined || v === null) return fallback;
  if (!allowed.includes(v)) throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be one of ${allowed.join(', ')}`);
  return v as T;
}

export function stringArray(body: any, key: string, maxItems = 200): string[] {
  const v = body?.[key];
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > maxItems || !v.every(x => typeof x === 'string' && x.length > 0 && x.length <= 200)) {
    throw new ZtnaError('VALIDATION_ERROR', `'${key}' must be an array of non-empty strings (max ${maxItems})`);
  }
  return v;
}
