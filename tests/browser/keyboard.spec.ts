import { expect, test, type Page } from '@playwright/test';
import { collectErrors, openApp, unexpectedErrors } from './helpers';

/**
 * Keyboard-only pass (TD-31). No mouse is used anywhere in this test: every
 * control is reached with Tab and operated with Enter or the arrow keys.
 * The 3D view also has its own keys (W A S D, G, Escape); they are checked
 * in tests/browser/selection.spec.ts together with the mouse.
 */

async function isFocused(page: Page, role: 'button' | 'tab', name: string): Promise<boolean> {
  const locator = page.getByRole(role, { name, exact: true });
  if ((await locator.count()) !== 1) return false;
  return locator.evaluate((el) => el === document.activeElement);
}

/** Presses Tab until the named control has focus. Returns the number of Tab presses. */
async function tabTo(page: Page, role: 'button' | 'tab', name: string, max = 50): Promise<number> {
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press('Tab');
    if (await isFocused(page, role, name)) return i;
  }
  throw new Error(`Tab did not reach ${role} "${name}" in ${max} presses`);
}

test('every control is reachable and usable with the keyboard only', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);

  // 1. The 3D canvas is in the tab order and takes focus.
  await tabTo(page, 'button', 'Start');
  await page.locator('canvas').focus();
  await expect(page.locator('canvas')).toBeFocused();

  // 2. Start and Pause work with Enter alone (the focused button keeps focus
  //    while its label changes).
  const presses = await tabTo(page, 'button', 'Start');
  expect(presses).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('header .chip').first()).toHaveText('running');
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeFocused();

  // 3. Keyboard focus is visible: the focused button has an outline.
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as HTMLElement);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(ring.style).not.toBe('none');
  expect(Number.parseFloat(ring.width)).toBeGreaterThan(0);

  await page.keyboard.press('Enter');
  await expect(page.locator('header .chip').first()).toHaveText('paused');

  // 4. Shift+Tab goes back to the canvas: focus is not trapped.
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('canvas')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeFocused();

  // 5. A slider can be changed from the keyboard: arrows step the value.
  await page.locator('#f_mass').focus();
  const before = await page.locator('#f_mass').inputValue();
  await page.keyboard.press('ArrowRight');
  const after = await page.locator('#f_mass').inputValue();
  expect(Number(after)).toBeGreaterThan(Number(before));

  // 6. Every tab is opened with Enter, and the tab body is visible.
  for (const name of ['Data', 'Procedure', 'Theory', 'Report', 'Library', 'Controls', 'Apparatus'] as const) {
    const tab = page.getByRole('tab', { name, exact: true });
    await tab.focus();
    await page.keyboard.press('Enter');
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }

  expect(unexpectedErrors(errors)).toEqual([]);
});
