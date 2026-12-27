import { expect, test } from '@playwright/test';
import { collectErrors, openApp, openTab, unexpectedErrors } from './helpers';

/**
 * Lazy 3D chunk failure path (TD-35). The 3D scene loads as a separate
 * JavaScript file after the interface appears. This test blocks that file and
 * checks the promised fallback: a clear message, and the 2D tools (parameters,
 * readings, results) still work without the 3D view.
 */

test('when the 3D chunk cannot load, the interface reports it and the 2D tools still work', async ({ page }) => {
  const errors = collectErrors(page);
  await page.route('**/assets/LabScene-*.js', (route) => route.abort());
  await openApp(page);

  // The promise of the fallback: one clear, non-fatal message.
  await expect(page.locator('.toast')).toContainText('3D view failed to load', { timeout: 20_000 });
  await expect(page.locator('.toast')).toHaveClass(/err/);

  // The 2D tools are unaffected: switch to Ohm's law and record a reading.
  await page.locator('header select').selectOption('org.openlab3d.experiments.physics.ohms-law');
  await expect(page.locator('.hud-bottom .time')).toContainText('t =');
  await page.getByRole('button', { name: 'Take V, I reading', exact: true }).click();
  await expect(page.locator('.toast').last()).toContainText('Recorded V =');

  // The results are calculated and shown in the Data tab.
  await openTab(page, 'Data');
  const results = page.locator('.tab-body table.data').first();
  await expect(results).toBeVisible();
  const rows = await results.locator('tbody tr').count();
  expect(rows).toBeGreaterThan(0);
  await expect(results).toContainText('ohm');
  await expect(page.locator('.tab-body')).toContainText('Raw measurements (2)');

  // The report is built from the same data, so it still opens.
  await openTab(page, 'Report');
  await expect(page.locator('.tab-body iframe')).toBeVisible();

  // Only the blocked network request may fail; the page itself must not fault.
  expect(unexpectedErrors(errors, ['net::ERR_FAILED', 'Failed to load resource'])).toEqual([]);
});
