import { expect, test } from '@playwright/test';
import { collectErrors, openApp } from './helpers';

/**
 * Selection and grab with the real mouse and keyboard: ray picking in the 3D
 * view, the interaction state machine in the HUD, and deselect on empty space.
 * The click point is a fraction of the canvas box, where the suspended mass is
 * drawn for the default SHM parameters and camera (software WebGL2, 1440×900).
 */

test('clicking the mass selects it; G grabs and releases it; empty space deselects', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);
  const box = (await page.locator('canvas').boundingBox())!;

  // Click the centre of the mass hanger in the SHM scene.
  await page.mouse.click(box.x + box.width * 0.435, box.y + box.height * 0.566);
  await expect(page.locator('.hud-top')).toContainText('Selected: mass (selected)');

  // G grabs the selected mass (the run pauses) and G again releases it.
  await page.keyboard.press('g');
  await expect(page.locator('.hud-top')).toContainText('Selected: mass (grabbed)');
  await page.keyboard.press('g');
  await expect(page.locator('.hud-top')).toContainText('Selected: mass (selected)');

  // A click on empty bench space deselects; looking alone never selects.
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await expect(page.locator('.hud-top')).toContainText('Nothing selected. Looking never selects');
  expect(errors).toEqual([]);
});
