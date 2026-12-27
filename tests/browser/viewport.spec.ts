import { expect, test } from '@playwright/test';
import { collectErrors, openApp, openTab } from './helpers';

/**
 * Window-size pass (TD-31): the interface must fit and stay usable at a small
 * laptop size and at a full-HD size. The default suite viewport is 1440x900.
 */

const SIZES = [
  { width: 1024, height: 768 },
  { width: 1920, height: 1080 },
];

test('the interface fits and runs at 1024x768 and 1920x1080', async ({ page }) => {
  const errors = collectErrors(page);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await openApp(page);

    // No horizontal page scroll: the layout fits the window.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow at ${size.width}x${size.height}`).toBeLessThanOrEqual(1);

    // The controls stay on screen and the simulation starts and pauses.
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.locator('header .chip').first()).toHaveText('running');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();

    // Every tab can be opened at this size.
    for (const name of ['Apparatus', 'Data', 'Procedure', 'Theory', 'Report', 'Library', 'Controls'] as const) {
      await openTab(page, name);
    }
    await expect(page.locator('.tab-body')).toBeVisible();
  }
  // The report preview is a sandboxed iframe on purpose (no scripts allowed).
  // Chromium logs an informational console error for that sandbox; it is the
  // expected behaviour of the preview, not a page fault.
  const unexpected = errors.filter((e) => !e.includes("Blocked script execution in 'about:srcdoc'"));
  expect(unexpected).toEqual([]);
});
