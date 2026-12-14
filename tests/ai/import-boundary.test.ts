import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';

describe('SI-3B-2: AI SDK Import Boundary & Client Isolation Ratchet', () => {
  const rootDir = process.cwd();

  const ALLOWED_IMPORTERS = new Set([
    // The single designated provider transport seam:
    path.normalize('server/services/ai/providers/gemini/GeminiTransport.ts'),

    // Legacy allowlist (shrinking ratchet only, cannot grow):
    path.normalize('server/geminiAiChatRoutes.ts'),
    path.normalize('server/policyGenerationRoutes.ts'),
    path.normalize('server/services/PolicyDocxGenerator.ts'),
    path.normalize('server/complianceNewsTickerRoutes.ts'),
    path.normalize('server/meetingAiScopeRoutes.ts'),
  ]);

  function scanDirectory(dir: string, matches: string[]): void {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.git') {
          scanDirectory(fullPath, matches);
        }
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (content.includes('@google/genai')) {
          matches.push(path.relative(rootDir, fullPath));
        }
      }
    }
  }

  it('enforces that no file outside the designated transport seam and legacy allowlist imports @google/genai', () => {
    const importers: string[] = [];
    scanDirectory(path.join(rootDir, 'server'), importers);
    scanDirectory(path.join(rootDir, 'src'), importers);

    const violations: string[] = [];
    for (const file of importers) {
      const normalized = path.normalize(file);
      if (!ALLOWED_IMPORTERS.has(normalized)) {
        violations.push(normalized);
      }
    }

    assert.equal(
      violations.length,
      0,
      `Import boundary violated! Found unauthorized files importing @google/genai:\n${violations.join('\n')}`
    );
  });

  it('guarantees zero client-side files in src/ import @google/genai', () => {
    const clientImporters: string[] = [];
    scanDirectory(path.join(rootDir, 'src'), clientImporters);

    assert.equal(
      clientImporters.length,
      0,
      `Client isolation violated! Client-side files in src/ must never import @google/genai:\n${clientImporters.join('\n')}`
    );
  });

  it('verifies that no production bundle in dist/ embeds plaintext Gemini API keys', () => {
    const distDir = path.join(rootDir, 'dist');
    if (!fs.existsSync(distDir)) return;

    function scanBundle(dir: string, leaks: string[]): void {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanBundle(fullPath, leaks);
        } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.html'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          if (/AIza[0-9A-Za-z-_]{35}/.test(content)) {
            leaks.push(path.relative(rootDir, fullPath));
          }
        }
      }
    }

    const leaks: string[] = [];
    scanBundle(distDir, leaks);

    assert.equal(
      leaks.length,
      0,
      `Secret leak detected in frontend production bundle! The following files contain API keys:\n${leaks.join('\n')}`
    );
  });
});
