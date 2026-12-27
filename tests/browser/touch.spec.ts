import { expect, test } from '@playwright/test';
import { collectErrors, openApp } from './helpers';

/**
 * Touch input pass (TD-31). The 3D view uses pointer events, so a tap must
 * select and a tap on empty space must deselect. The context adds touch
 * support; the tap coordinates are the same ones the mouse test uses.
 */

test.use({ hasTouch: true });

test('a tap selects the mass and a tap on empty space deselects it', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);
  const box = (await page.locator('canvas').boundingBox())!;

  await page.touchscreen.tap(box.x + box.width * 0.435, box.y + box.height * 0.566);
  await expect(page.locator('.hud-top')).toContainText('Selected: mass (selected)');

  await page.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await expect(page.locator('.hud-top')).toContainText('Nothing selected. Looking never selects');

  expect(errors).toEqual([]);
});
