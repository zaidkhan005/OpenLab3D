import { defineConfig } from '@playwright/test';
import process from 'node:process';

/**
 * Browser smoke tests (backlog B-04). They build the app (`vite build`), serve
 * the production files with `vite preview`, and drive the app in headless
 * Chromium with software WebGL2 (SwiftShader), so they run on a normal CI
 * runner without a GPU and check what actually ships.
 *
 * The tests use synthetic input for settings and for the gamepad (a standard
 * Gamepad-shaped object installed before the app scripts run). They do not
 * prove behaviour on target hardware or with a physical controller.
 */
const PORT = 5173;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests/browser',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  forbidOnly: isCI,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    // Test the bundle that ships: build the production files, then serve dist/ with vite preview.
    // A server that is already running is never reused, so a dev server cannot hide a build problem.
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
