import { defineConfig } from '@playwright/test';
import process from 'node:process';

/**
 * Browser smoke tests (backlog B-04). They build the app (`vite build`), serve
 * the production files with `vite preview`, and drive the app in three
 * browser engines: Chromium, Firefox and WebKit. They check what actually
 * ships and cover more than one engine.
 *
 * Rendering notes (Linux CI runners have no GPU):
 * - Chromium runs headless with SwiftShader (software WebGL2).
 * - Firefox has no WebGL in headless mode on Linux, and the 3D view needs it.
 *   Its project therefore runs headed with software WebGL2 (Mesa llvmpipe).
 *   A display is needed: on a machine without one, run the suite under
 *   `xvfb-run -a` (the CI workflow does this).
 * - WebKit runs headless (WPE MiniBrowser) with software EGL/WebGL2.
 *
 * The tests use synthetic input for settings and for the gamepad (a standard
 * Gamepad-shaped object installed before the app scripts run). They do not
 * prove behaviour on target hardware or with a physical controller.
 */
// Port 5173 by default. Set OPENLAB_E2E_PORT to run the suite next to a dev
// server that already uses 5173.
const PORT = Number(process.env.OPENLAB_E2E_PORT) || 5173;
const isCI = !!process.env.CI;

// The browser process gets only the environment given here, so keep the current
// environment and add the software-rendering variables for Firefox.
const firefoxEnv: Record<string, string> = {
  LIBGL_ALWAYS_SOFTWARE: '1',
  GALLIUM_DRIVER: 'llvmpipe',
  GDK_BACKEND: 'x11',
  MOZ_ENABLE_WAYLAND: '0',
};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) firefoxEnv[key] = value;
}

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
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        // Force software WebGL2 on machines without a usable GPU.
        launchOptions: {
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        },
      },
    },
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        // Headless Firefox on Linux renders no WebGL, so run headed (under
        // xvfb-run on CI) and allow software WebGL2.
        headless: false,
        launchOptions: {
          env: firefoxEnv,
          firefoxUserPrefs: {
            'webgl.force-enabled': true,
            'webgl.disabled': false,
            'webgl.enable-webgl2': true,
            'webgl.forbid-software': false,
          },
        },
      },
    },
    {
      name: 'webkit',
      use: { browserName: 'webkit' },
    },
  ],
  webServer: {
    // Test the bundle that ships: build the production files, then serve dist/ with vite preview.
    // A server that is already running is never reused, so a dev server cannot hide a build problem.
    // --bypass-lock: a preview process left as an unreaped zombie by an earlier run must not block the next run.
    // --strictPort still makes a real port conflict fail, so a stale server is never reused silently.
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
