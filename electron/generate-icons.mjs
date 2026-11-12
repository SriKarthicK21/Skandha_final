#!/usr/bin/env node
// ============================================================================
// SKANDA ICON GENERATOR
// Path: electron/generate-icons.mjs
//
// Generates app icons from an SVG source using @resvg/resvg-js (already a
// project dependency).  Produces:
//   electron/build/icon.ico   (Windows app icon, 256×256 wrapped)
//   electron/build/icon.png   (512×512 PNG)
//   electron/build/tray.ico   (16×16 tray icon)
//
// Run: node electron/generate-icons.mjs
// ============================================================================

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUILD_DIR = path.join(__dirname, 'build');
fs.mkdirSync(BUILD_DIR, { recursive: true });

// ── SVG source (SKANDA shield logo) ──────────────────────────────────────────
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0B132B"/>
      <stop offset="100%" style="stop-color:#1E293B"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4F7DFF"/>
      <stop offset="100%" style="stop-color:#22D3EE"/>
    </linearGradient>
  </defs>
  <!-- Background circle -->
  <circle cx="256" cy="256" r="250" fill="url(#bg)" stroke="url(#accent)" stroke-width="6"/>
  <!-- Shield outline -->
  <path d="M256 80 L380 130 L380 270 Q380 360 256 430 Q132 360 132 270 L132 130 Z"
        fill="none" stroke="url(#accent)" stroke-width="12" stroke-linejoin="round"/>
  <!-- Shield fill -->
  <path d="M256 100 L365 145 L365 268 Q365 348 256 412 Q147 348 147 268 L147 145 Z"
        fill="#0B132B" opacity="0.8"/>
  <!-- Letter S -->
  <text x="256" y="318" text-anchor="middle" font-family="'Segoe UI',Arial,sans-serif"
        font-size="200" font-weight="700" fill="url(#accent)">S</text>
</svg>`;

const SVG_PATH = path.join(BUILD_DIR, 'icon.svg');
fs.writeFileSync(SVG_PATH, SVG);
console.log('✓ SVG written:', SVG_PATH);

// Try to use @resvg/resvg-js to render PNG
try {
  const { Resvg } = await import('@resvg/resvg-js');

  // 512×512 main icon PNG
  const resvg512 = new Resvg(SVG, { fitTo: { mode: 'width', value: 512 } });
  const png512 = resvg512.render().asPng();
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), png512);
  console.log('✓ icon.png (512×512) written');

  // 256×256 for ICO wrapping
  const resvg256 = new Resvg(SVG, { fitTo: { mode: 'width', value: 256 } });
  const png256 = resvg256.render().asPng();
  fs.writeFileSync(path.join(BUILD_DIR, 'icon256.png'), png256);
  console.log('✓ icon256.png (256×256) written');

  // 16×16 tray icon PNG
  const resvg16 = new Resvg(SVG, { fitTo: { mode: 'width', value: 16 } });
  const png16 = resvg16.render().asPng();
  fs.writeFileSync(path.join(BUILD_DIR, 'tray16.png'), png16);
  console.log('✓ tray16.png written');

  // Wrap 256×256 PNG into a minimal .ICO file
  // ICO format: ICONDIR + ICONDIRENTRY + PNG data
  function pngToIco(pngBuffer, size) {
    const ICONDIR = Buffer.alloc(6);
    ICONDIR.writeUInt16LE(0, 0);  // reserved
    ICONDIR.writeUInt16LE(1, 2);  // type: ICO
    ICONDIR.writeUInt16LE(1, 4);  // count: 1 image

    const ENTRY = Buffer.alloc(16);
    ENTRY.writeUInt8(size === 256 ? 0 : size, 0);  // width (0 = 256)
    ENTRY.writeUInt8(size === 256 ? 0 : size, 1);  // height (0 = 256)
    ENTRY.writeUInt8(0, 2);   // color count
    ENTRY.writeUInt8(0, 3);   // reserved
    ENTRY.writeUInt16LE(1, 4); // color planes
    ENTRY.writeUInt16LE(32, 6); // bits per pixel
    ENTRY.writeUInt32LE(pngBuffer.length, 8); // size of image data
    ENTRY.writeUInt32LE(6 + 16, 12);          // offset from start of file

    return Buffer.concat([ICONDIR, ENTRY, pngBuffer]);
  }

  const icoData = pngToIco(png256, 256);
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), icoData);
  console.log('✓ icon.ico written');

  const trayIco = pngToIco(png16, 16);
  fs.writeFileSync(path.join(BUILD_DIR, 'tray.ico'), trayIco);
  console.log('✓ tray.ico written');

  console.log('\n✓ All icons generated in electron/build/');
} catch (err) {
  console.warn('⚠ @resvg/resvg-js not available, icons not rendered as PNG/ICO.');
  console.warn('  electron-builder will use a default icon or you can add icon.ico manually.');
  console.warn('  Error:', err.message);
}
