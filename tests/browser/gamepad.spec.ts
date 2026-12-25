import { expect, test } from '@playwright/test';
import { collectErrors, installFakeGamepad, openApp, openTab, setAxis, setButton } from './helpers';

/**
 * Gamepad flow with a synthetic standard Gamepad object (not a physical pad).
 * The mapping and edge logic are unit-tested in tests/gamepad.test.ts.
 */

test('connection is shown and the left stick moves the view', async ({ page }) => {
  const errors = collectErrors(page);
  await installFakeGamepad(page, 'OpenLab test pad');
  await openApp(page);

  await openTab(page, 'Controls');
  const field = page.locator('.field', { hasText: 'Gamepad input' });
  await expect(field).toContainText('Connected: OpenLab test pad.', { timeout: 5000 });

  await openTab(page, 'Apparatus');
  // No run is started, so any screenshot difference comes from the camera moving.
  const before = await page.screenshot();
  await setAxis(page, 1, -1); // left stick up = forward
  await page.waitForTimeout(1000);
  await setAxis(page, 1, 0);
  await page.waitForTimeout(300);
  const after = await page.screenshot();
  expect(after.equals(before)).toBe(false);
  expect(errors).toEqual([]);
});

test('disabling gamepad input stops stick movement; enabling restores it', async ({ page }) => {
  const errors = collectErrors(page);
  await installFakeGamepad(page, 'OpenLab test pad');
  await openApp(page);

  await openTab(page, 'Controls');
  await page.getByLabel(/Gamepad input/).uncheck();
  await expect(page.locator('.field', { hasText: 'Gamepad input' })).toContainText('Gamepad input is off.');
  await openTab(page, 'Apparatus');
  // Let transient UI settle before the baseline: the panel scrollbar fades out in
  // Firefox, and that alone changes the screenshot.
  await page.waitForTimeout(1500);

  const before = await page.screenshot();
  await setAxis(page, 1, -1);
  await page.waitForTimeout(900);
  await setAxis(page, 1, 0);
  await page.waitForTimeout(300);
  const whileOff = await page.screenshot();
  expect(whileOff.equals(before)).toBe(true);

  await openTab(page, 'Controls');
  await page.getByLabel(/Gamepad input/).check();
  await openTab(page, 'Apparatus');
  await setAxis(page, 1, -1);
  await page.waitForTimeout(1000);
  await setAxis(page, 1, 0);
  await page.waitForTimeout(300);
  const whileOn = await page.screenshot();
  expect(whileOn.equals(whileOff)).toBe(false);
  expect(errors).toEqual([]);
});

test('A, B, LB and RB presses raise no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await installFakeGamepad(page, 'OpenLab test pad');
  await openApp(page);

  for (const button of [0, 4, 5, 1]) {
    await setButton(page, button, true);
    await page.waitForTimeout(200);
    await setButton(page, button, false);
    await page.waitForTimeout(150);
  }
  // The scene still runs after the presses.
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('header .chip').first()).toHaveText('running');
  expect(errors).toEqual([]);
});
