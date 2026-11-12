#!/usr/bin/env node
/**
 * SKANDA Icon Generator (CommonJS, relative paths)
 * Generates icon.ico / tray.ico from the SVG using @resvg/resvg-js.
 * Run from the repo root:  node electron/make-icons.cjs
 */
'use strict';

const fs   = require('fs');
const path = require('path');

// Resolve relative to this file so CJS realpath stays local
const BUILD_DIR = path.join(__dirname, 'build');
const SVG_PATH  = path.join(BUILD_DIR, 'icon.svg');

if (!fs.existsSync(BUILD_DIR)) fs.mkdirSync(BUILD_DIR, { recursive: true });

const SVG = fs.readFileSync(SVG_PATH, 'utf8');

// ------------------------------------------------------------------
// Minimal ICO writer (PNG-in-ICO, works with Windows / electron)
// ------------------------------------------------------------------
function pngToIco(pngBuf, displaySize) {
  // ICONDIR (6 bytes)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);   // reserved
  header.writeUInt16LE(1, 2);   // type: 1 = ICO
  header.writeUInt16LE(1, 4);   // image count

  // ICONDIRENTRY (16 bytes)
  const entry = Buffer.alloc(16);
  // width / height: 0 means 256
  entry.writeUInt8(displaySize === 256 ? 0 : displaySize, 0);
  entry.writeUInt8(displaySize === 256 ? 0 : displaySize, 1);
  entry.writeUInt8(0,  2);  // color count
  entry.writeUInt8(0,  3);  // reserved
  entry.writeUInt16LE(1,  4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length,  8); // image data size
  entry.writeUInt32LE(6 + 16,        12); // offset from file start

  return Buffer.concat([header, entry, pngBuf]);
}

// ------------------------------------------------------------------
// Render SVG → PNG at several sizes using @resvg/resvg-js
// ------------------------------------------------------------------
let Resvg;
try {
  ({ Resvg } = require('@resvg/resvg-js'));
} catch {
  console.warn('[icons] @resvg/resvg-js not available – skipping PNG render.');
  console.warn('        Install it with:  npm install @resvg/resvg-js');
  console.warn('        electron-builder will proceed with the SVG source only.');
  process.exit(0);
}

function render(size) {
  return new Resvg(SVG, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

try {
  const png512 = render(512);
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), png512);
  console.log('✓ icon.png  (512×512)');

  const png256 = render(256);
  fs.writeFileSync(path.join(BUILD_DIR, 'icon256.png'), png256);
  console.log('✓ icon256.png (256×256)');

  const ico256 = pngToIco(png256, 256);
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), ico256);
  console.log('✓ icon.ico  (256×256)');

  const png16 = render(16);
  const ico16 = pngToIco(png16, 16);
  fs.writeFileSync(path.join(BUILD_DIR, 'tray.ico'), ico16);
  console.log('✓ tray.ico  (16×16)');

  // Also write a 256×256 icns-like PNG for macOS electron-builder
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.icns.png'), png256);
  console.log('✓ icon.icns.png (macOS placeholder)');

  console.log('\n✓ All icons written to electron/build/');
} catch (err) {
  console.error('Icon generation failed:', err.message);
  process.exit(1);
}
