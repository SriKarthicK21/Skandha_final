import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Frontend unit/component tests (design audit D-35). Server suites keep using tsx.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/ui/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.ts'],
    environment: 'jsdom',
    globals: false,
  },
});
