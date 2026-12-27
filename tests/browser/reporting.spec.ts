import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { collectErrors, openApp, openTab } from './helpers';

/**
 * Reporting exports (backlog B-10): import a measurements CSV, then download
 * the PDF report and the PNG graph. The PDF and PNG are made in the browser,
 * so the download event and the file header are the observable evidence.
 */

const MEASUREMENTS_CSV = [
  'id,simTime_s,instrument,quantity,tag,rawValue,unit,resolution,standardUncertainty,method,notes',
  'm-1,1.2,org.openlab3d.instruments.photogate,time,period,0.993,s,0.001,0.0004,auto,imported period 1',
  'm-2,2.4,org.openlab3d.instruments.photogate,time,period,0.994,s,0.001,0.0004,auto,imported period 2',
  'm-3,3.6,org.openlab3d.instruments.photogate,time,period,0.992,s,0.001,0.0004,auto,imported period 3',
].join('\n');

test('imports readings from a CSV, then downloads a PDF report and a PNG graph', async ({ page }, testInfo) => {
  const errors = collectErrors(page);
  const csvPath = testInfo.outputPath('readings.csv');
  fs.writeFileSync(csvPath, `${MEASUREMENTS_CSV}\n`);

  await openApp(page);
  await openTab(page, 'Data');
  await page.locator('#dataset_csv').setInputFiles(csvPath);

  await expect(page.locator('.toast')).toContainText('Imported 3 readings');
  await expect(page.locator('.tab-body')).toContainText('Raw measurements (3)');
  await expect(page.locator('.tab-body')).toContainText('imported period 3');
  // The calculated results are recomputed from the imported readings.
  await expect(page.locator('.tab-body')).toContainText('Calculated results');
  await expect(page.locator('.tab-body')).toContainText('Spring constant');

  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Report PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toBe('openlab-report.pdf');
  const pdfPath = await pdf.path();
  const pdfBytes = fs.readFileSync(pdfPath);
  expect(pdfBytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(pdfBytes.subarray(-6).toString('latin1').trim()).toBe('%%EOF');
  expect(pdfBytes.length).toBeGreaterThan(1500);

  const [png] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.tab-body').getByRole('button', { name: 'Graph PNG' }).click(),
  ]);
  expect(png.suggestedFilename()).toBe('openlab-graph.png');
  const pngPath = await png.path();
  const pngBytes = fs.readFileSync(pngPath);
  expect([...pngBytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  expect(pngBytes.length).toBeGreaterThan(2000);

  expect(errors).toEqual([]);
});
