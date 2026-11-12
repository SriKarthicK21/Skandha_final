#!/usr/bin/env node
/**
 * SKANDA — Electron main/preload compiler
 * Compiles electron/main.ts and electron/preload.ts → dist/electron/
 * Uses the esbuild binary already in node_modules/.bin
 *
 * Run: node electron/build-electron.mjs
 */
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const OUT       = path.join(ROOT, 'dist', 'electron');

fs.mkdirSync(OUT, { recursive: true });

// Load esbuild via require() so we don't need a top-level import
const require = createRequire(import.meta.url);
const esbuild = require(path.join(ROOT, 'node_modules', 'esbuild'));

const shared = {
  bundle:    true,
  platform:  'node',
  target:    'node20',
  format:    'cjs',
  sourcemap: true,
  external: ['electron'],
  // Keep native addons external so electron-builder handles them
  plugins: [{
    name: 'native-modules',
    setup(build) {
      build.onResolve({ filter: /\.node$/ }, args => ({
        path:      args.path,
        external:  true,
      }));
    },
  }],
};

async function run() {
  console.log('Building Electron main process…');
  await esbuild.build({
    ...shared,
    entryPoints: [path.join(__dirname, 'main.ts')],
    outfile:     path.join(OUT, 'main.cjs'),
  });
  console.log('  ✓  dist/electron/main.cjs');

  console.log('Building Electron preload…');
  await esbuild.build({
    ...shared,
    entryPoints: [path.join(__dirname, 'preload.ts')],
    outfile:     path.join(OUT, 'preload.cjs'),
    external:    ['electron'],
  });
  console.log('  ✓  dist/electron/preload.cjs');

  console.log('\n✅ Electron bundle complete → dist/electron/');
}

run().catch(err => { console.error(err); process.exit(1); });
