import fs from 'fs';

// Patch Windows Node.js realpathSync.native EPERM bug
try {
  if (fs.realpathSync && (fs.realpathSync as any).native) {
    (fs.realpathSync as any).native = fs.realpathSync;
  }
  if (fs.realpath && (fs.realpath as any).native) {
    (fs.realpath as any).native = fs.realpath;
  }
} catch {
  // ignore
}

import { defineConfig } from 'vite';
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    preserveSymlinks: true,
    alias: {
      'pg': path.resolve(__dirname, 'src/lib/nodeStubs/pg.ts'),
      'node:sqlite': path.resolve(__dirname, 'src/lib/nodeStubs/sqlite.ts'),
      'crypto': path.resolve(__dirname, 'src/lib/nodeStubs/crypto.ts'),
      'node:crypto': path.resolve(__dirname, 'src/lib/nodeStubs/crypto.ts'),
    },
  },
  optimizeDeps: {
    entries: ['index.html'],
    include: [
      'react',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-dom',
      'react-dom/client',
      'motion/react',
      'lucide-react',
      'recharts',
      'd3',
      'canvas-confetti'
    ],
    exclude: ['pg', 'mysql2', 'node:sqlite']
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // Only icons are grouped by hand. Document exporters (jsPDF, docx, pptx,
        // html2canvas, jszip) and charts (recharts, d3) are left to automatic
        // splitting so they load with the screens that use them instead of on
        // the first page (design audit D-31).
        manualChunks: {
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
