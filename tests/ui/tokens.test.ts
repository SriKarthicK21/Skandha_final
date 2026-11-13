import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DESIGN_TOKENS } from '../../src/styles/designTokens';

const css = fs.readFileSync(path.resolve(__dirname, '../../src/index.css'), 'utf8');

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('one token source', () => {
  it('CSS brand scale matches designTokens.ts', () => {
    for (const [step, hex] of Object.entries(DESIGN_TOKENS.primaryScale)) {
      expect(css).toContain(`--color-primary-${step}: ${hex};`);
    }
  });

  it('CSS type scale matches designTokens.ts and never goes below 12px', () => {
    for (const [name, v] of Object.entries(DESIGN_TOKENS.typeScale)) {
      expect(css).toContain(`--text-${name}: ${v.size};`);
      expect(parseFloat(v.size)).toBeGreaterThanOrEqual(DESIGN_TOKENS.minimumFontSizePx);
    }
  });

  it('no component uses an arbitrary font size below 12px', () => {
    const offenders: string[] = [];
    for (const f of walk(path.resolve(__dirname, '../../src'))) {
      const src = fs.readFileSync(f, 'utf8');
      const m = src.match(/(?<![\w-])text-\[(\d+(?:\.\d+)?)px\]/g) || [];
      for (const cls of m) {
        const px = parseFloat(cls.replace(/[^\d.]/g, ''));
        if (px < 12) offenders.push(`${path.relative(process.cwd(), f)}: ${cls}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
