import { expect, test } from '@playwright/test';
import { collectErrors, openApp, openTab } from './helpers';

/** Display and input settings (Controls tab): text size, high contrast, reduced motion. */

test('defaults: normal text size, normal contrast, full motion', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);
  await openTab(page, 'Controls');
  await expect(page.locator('#set_text')).toHaveValue('normal');
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'normal');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect(page.getByLabel(/High contrast/)).not.toBeChecked();
  await expect(page.getByLabel(/Reduce motion/)).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('text size, contrast and reduced motion apply and persist after reload', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);
  await openTab(page, 'Controls');

  await page.locator('#set_text').selectOption('xlarge');
  await expect(page.locator('html')).toHaveCSS('--ui-scale', '1.3');
  await expect
    .poll(async () => page.evaluate(() => getComputedStyle(document.querySelector('.app')!).zoom))
    .toBe('1.3');

  await page.getByLabel(/High contrast/).check();
  await page.getByLabel(/Reduce motion/).check();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  // High contrast changes real colours: the page background becomes black.
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  // Stored for the next visit.
  const stored = await page.evaluate(() => localStorage.getItem('openlab3d.settings'));
  expect(stored).toBe(JSON.stringify({ textSize: 'xlarge', highContrast: true, reducedMotion: true, gamepad: true }));

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('header select')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.locator('html')).toHaveCSS('--ui-scale', '1.3');
  await openTab(page, 'Controls');
  await expect(page.locator('#set_text')).toHaveValue('xlarge');
  await expect(page.getByLabel(/High contrast/)).toBeChecked();
  await expect(page.getByLabel(/Reduce motion/)).toBeChecked();

  // Switch back: settings apply again without a reload.
  await page.locator('#set_text').selectOption('normal');
  await page.getByLabel(/High contrast/).uncheck();
  await page.getByLabel(/Reduce motion/).uncheck();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'normal');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect.poll(async () => page.evaluate(() => getComputedStyle(document.querySelector('.app')!).zoom)).toBe('1');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 20, 28)');
  expect(errors).toEqual([]);
});
