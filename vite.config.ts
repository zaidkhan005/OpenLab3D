import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173, host: '0.0.0.0' },
  build: {
    target: 'es2022',
    // The largest chunk is the lazy Babylon.js scene (~1.2 MB minified). The
    // bundle budgets in scripts/check-dist.mjs are the actual CI gate (B-18, B-20).
    chunkSizeWarningLimit: 1500,
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
