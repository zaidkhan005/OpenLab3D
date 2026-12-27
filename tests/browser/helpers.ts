import { expect, type Page } from '@playwright/test';

/** Shape of the synthetic standard gamepad used by the browser tests. */
export interface FakePadState {
  axes: number[];
  buttons: Array<{ pressed: boolean; touched: boolean; value: number }>;
}

/**
 * Installs a synthetic gamepad that has the fields of a W3C standard Gamepad
 * object. It must run before the app scripts (page.addInitScript). The extra
 * fields (timestamp, touched, vibrationActuator, hapticActuators) are needed
 * by Babylon.js's own gamepad manager; the app mapping reads only axes and
 * buttons[].value / buttons[].pressed.
 */
export async function installFakeGamepad(page: Page, id = 'OpenLab test pad'): Promise<void> {
  await page.addInitScript((padId: string) => {
    const pad = {
      id: padId,
      index: 0,
      connected: true,
      timestamp: 0,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, touched: false, value: 0 })),
      vibrationActuator: null,
      hapticActuators: [],
    };
    (window as unknown as { __pad: typeof pad }).__pad = pad;
    navigator.getGamepads = () => [pad as unknown as Gamepad];
  }, id);
}

/** Sets one stick axis of the synthetic gamepad (index 0..3). */
export async function setAxis(page: Page, index: number, value: number): Promise<void> {
  await page.evaluate(
    ([i, v]) => {
      (window as unknown as { __pad: FakePadState }).__pad.axes[i] = v;
    },
    [index, value] as const,
  );
}

/** Presses or releases one button of the synthetic gamepad. */
export async function setButton(page: Page, index: number, pressed: boolean): Promise<void> {
  await page.evaluate(
    ([i, on]) => {
      (window as unknown as { __pad: FakePadState }).__pad.buttons[i] = { pressed: on, touched: on, value: on ? 1 : 0 };
    },
    [index, pressed] as const,
  );
}

/** Collects console errors and uncaught page errors. Assert it is empty at the end of a test. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

/**
 * Removes console messages that the app causes on purpose: the report preview
 * is a sandboxed iframe (no scripts), so the browser logs the blocked script
 * execution of its inline script. Pass extra substrings to ignore for a test.
 */
export function unexpectedErrors(errors: string[], extraIgnored: string[] = []): string[] {
  const ignored = ["Blocked script execution in 'about:srcdoc'", ...extraIgnored];
  return errors.filter((e) => !ignored.some((text) => e.includes(text)));
}

/** Opens the app and waits until the header, the 3D canvas and the first scene are ready. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'load' });
  await expect(page.locator('header select')).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  // Software WebGL2 needs a moment for the first frames of the 3D scene.
  await page.waitForTimeout(2200);
}

export async function openTab(page: Page, name: 'Apparatus' | 'Data' | 'Procedure' | 'Theory' | 'Report' | 'Library' | 'Controls'): Promise<void> {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute('aria-selected', 'true');
}

/** The first callout in the side panel (Library messages, solver note, ...). */
export function firstCallout(page: Page) {
  return page.locator('.tab-body .callout').first();
}

/** Options of the experiment selector in the header, as visible text. */
export async function experimentOptions(page: Page): Promise<string[]> {
  return page.locator('header select option').allInnerTexts();
}
