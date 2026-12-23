import { defineConfig } from '@playwright/test';
import process from 'node:process';

/**
 * Browser smoke tests (backlog B-04). They start the Vite dev server and drive
 * the app in headless Chromium with software WebGL2 (SwiftShader), so they run
 * on a normal CI runner without a GPU.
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
    // --bypass-lock: a developer may already run another dev server for this project.
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
});
