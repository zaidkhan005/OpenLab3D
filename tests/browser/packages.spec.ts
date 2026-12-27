import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import {
  DEFAULT_CONTENT_LICENCE,
  EXPERIMENT_CONTENT_PATH,
  createOlpkg,
  createZip,
  readOlpkg,
  readZip,
} from '../../src/library/olpkg';
import packageShm from '../../src/experiments/shm';
import type { ExperimentPackage } from '../../src/experiments/types';
import { collectErrors, experimentOptions, firstCallout, openApp, openTab } from './helpers';

/** Library packages: .olpkg export, integrity-checked import, persistent install, removal. */

const COPY_ID = 'org.openlab3d.experiments.physics.shm-browser-copy';
const COPY_NAME = 'Simple Harmonic Motion (browser copy)';

function makeCopy(): ExperimentPackage {
  const copy: ExperimentPackage = JSON.parse(JSON.stringify(packageShm));
  copy.manifest.id = COPY_ID;
  copy.definition.id = COPY_ID;
  copy.manifest.version = '1.1.0';
  copy.definition.version = '1.1.0';
  copy.definition.name.en = COPY_NAME;
  return copy;
}

async function uploadPackage(page: Page, filePath: string): Promise<void> {
  await openTab(page, 'Library');
  await page.locator('input[type=file]').setInputFiles(filePath);
}

test('export downloads a valid, unsigned .olpkg archive', async ({ page }) => {
  const errors = collectErrors(page);
  await openApp(page);
  await openTab(page, 'Library');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.list-row', { hasText: 'Simple Harmonic Motion' }).getByRole('button', { name: 'Export .olpkg' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('simple-harmonic-motion-0.1.0.olpkg');
  const path = await download.path();
  const bytes = new Uint8Array(fs.readFileSync(path));
  expect(bytes.length).toBeGreaterThan(1000);
  expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');

  // The downloaded archive passes our own reader: manifest, SHA-256 and content.
  const contents = await readOlpkg(bytes);
  expect(contents.manifest.id).toBe(packageShm.manifest.id);
  expect(contents.manifest.type).toBe('experiment');
  expect(contents.manifest.licence).toBe(DEFAULT_CONTENT_LICENCE);
  expect(contents.manifest.compatibility.appVersionRange).toBe('>=0.1.0 <0.3.0');
  expect(contents.files.has(EXPERIMENT_CONTENT_PATH)).toBe(true);

  await expect(firstCallout(page)).toContainText('SHA-256 file records inside, unsigned');
  expect(errors).toEqual([]);
});

test('a tampered package is rejected and not installed', async ({ page }, testInfo) => {
  const errors = collectErrors(page);

  // Build a valid copy, then change the content text without changing its length.
  // The manifest itself stays intact, so only the SHA-256 check can catch it.
  const good = await createOlpkg(makeCopy());
  const entries = await readZip(good);
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  const original = dec.decode(entries.get(EXPERIMENT_CONTENT_PATH)!);
  const changed = original.replace('Simple Harmonic Motion', 'Sample Harmonic Motion');
  expect(changed).not.toBe(original);
  expect(changed.length).toBe(original.length);
  const tampered: Array<{ path: string; data: Uint8Array }> = [];
  for (const [path, data] of entries) {
    tampered.push({ path, data: path === EXPERIMENT_CONTENT_PATH ? enc.encode(changed) : data });
  }
  const badPath = testInfo.outputPath('tampered.olpkg');
  fs.writeFileSync(badPath, createZip(tampered));

  await openApp(page);
  await uploadPackage(page, badPath);

  await expect(firstCallout(page)).toContainText(
    'Import failed: Integrity check failed for content/experiment.json: SHA-256 does not match the manifest.',
  );
  // Nothing was installed or selected.
  const options = await experimentOptions(page);
  expect(options.join('|')).not.toContain('browser copy');
  expect(await page.locator('header select').inputValue()).toBe(packageShm.manifest.id);
  expect(errors).toEqual([]);
});

test('a valid package installs, runs, survives a reload, and removal keeps the saved run', async ({ page }, testInfo) => {
  const errors = collectErrors(page);
  const pkgPath = testInfo.outputPath('shm-browser-copy.olpkg');
  fs.writeFileSync(pkgPath, await createOlpkg(makeCopy()));

  await openApp(page);
  await uploadPackage(page, pkgPath);

  await expect(firstCallout(page)).toContainText(
    `Installed ${COPY_NAME} 1.1.0 (licence ${DEFAULT_CONTENT_LICENCE}). Integrity verified.`,
  );
  await expect(page.locator('header select')).toHaveValue(COPY_ID);
  // "Imported packages" list and "Installed package records" list both show the copy.
  await expect(page.locator('.tab-body .list-row', { hasText: 'browser copy' })).toHaveCount(2);
  await expect(page.locator('.tab-body')).toContainText('licence CC-BY-SA-4.0');

  // The imported package runs and a run can be saved.
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('header .chip').first()).toHaveText('running');
  await page.getByRole('button', { name: 'Save run' }).click();
  await expect(page.locator('.toast')).toContainText('Run saved');

  // After a reload the package is still installed and the saved run is listed.
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('header select')).toBeVisible();
  const options = await experimentOptions(page);
  expect(options).toContain(`${COPY_NAME} (imported)`);
  await page.locator('header select').selectOption(COPY_ID);
  await expect(page.locator('.hud-box', { hasText: COPY_NAME })).toBeVisible();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('header .chip').first()).toHaveText('running');
  await openTab(page, 'Data');
  await expect(page.locator('.tab-body')).toContainText(/Saved runs on this device \(1\)/i);
  await expect(page.locator('.tab-body .list-row', { hasText: 'browser copy' })).toHaveCount(1);

  // Removing the package deletes it from the selector but keeps the saved run.
  await openTab(page, 'Library');
  await page.locator('.tab-body .list-row', { hasText: 'browser copy' }).getByRole('button', { name: 'Remove' }).first().click();
  await expect(firstCallout(page)).toContainText('Package removed. Saved runs that used it were kept');
  expect((await experimentOptions(page)).join('|')).not.toContain('browser copy');

  await openTab(page, 'Data');
  await expect(page.locator('.tab-body')).toContainText(/Saved runs on this device \(1\)/i);
  await expect(page.locator('.tab-body')).toContainText('package missing (records kept)');
  expect(errors).toEqual([]);
});
