import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Separate config for tests: the dev config enables mkcert/HTTPS and a proxy,
// none of which is needed (or available) in a test run.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  test: {
    // Engine logic is plain TS, so `node` is the default (fast).
    // React tests opt into the DOM with `// @vitest-environment jsdom`.
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: [
        'src/engine/**',
        'src/stores/**',
        'src/utils/**',
        'src/hooks/**',
        'src/api/**',
      ],
      reporter: ['text', 'html'],
    },
  },
});
