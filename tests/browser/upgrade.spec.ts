import { expect, test } from '@playwright/test';
import { collectErrors, openTab } from './helpers';

/**
 * Workspace schema upgrade in a real browser (TD-13). The Node test
 * (tests/indexeddb.test.ts) runs the migration against `fake-indexeddb`; this
 * test writes a version-1 database in Chromium, Firefox or WebKit, then lets
 * the app open it, and checks that the records survive and new writes work.
 */

const ENTRY_SCRIPT = '**/assets/index-*.js';
const DB_NAME = 'openlab3d';
const SHM_ID = 'org.openlab3d.experiments.physics.simple-harmonic-motion';

const V1_RUN = {
  id: 'run-v1',
  projectId: 'project-v1',
  experimentId: SHM_ID,
  experimentVersion: '1.0.0',
  createdAt: '2026-12-23T10:00:00.000Z',
  label: 'Legacy v1 run',
  seed: 11,
  dt: 1 / 120,
  snapshot: {
    schemaVersion: 1,
    experimentId: SHM_ID,
    solverId: 'org.openlab3d.solvers.shm',
    solverVersion: '1.0.0',
    seed: 11,
    dt: 1 / 120,
    stepCount: 0,
    accumulator: 0,
    status: 'paused',
    params: {},
    inputs: {},
    solverState: {},
    rngState: 1,
    readingCounter: 0,
    measurements: [],
    events: [],
  },
  measurements: [],
  results: [],
  notes: '',
};

test('a version-1 workspace database upgrades to version 2 and keeps its records', async ({ page }) => {
  const errors = collectErrors(page);

  // First load: the app script is blocked, so only this test opens the
  // database. That makes the version-1 state real, not simulated.
  await page.route(ENTRY_SCRIPT, (route) => route.abort());
  await page.goto('/');
  await page.evaluate(
    async ([dbName, run]) => {
      await new Promise<void>((resolve, reject) => {
        const del = indexedDB.deleteDatabase(dbName);
        del.onsuccess = () => resolve();
        del.onerror = () => reject(del.error ?? new Error('delete failed'));
      });
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open(dbName, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          db.createObjectStore('projects', { keyPath: 'id' });
          db.createObjectStore('runs', { keyPath: 'id' });
          db.createObjectStore('packages', { keyPath: 'id' });
        };
        req.onerror = () => reject(req.error ?? new Error('open v1 failed'));
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['projects', 'runs'], 'readwrite');
          tx.objectStore('projects').put({
            id: 'project-v1',
            name: 'Workspace from version 1',
            createdAt: '2026-12-23T10:00:00.000Z',
            updatedAt: '2026-12-23T10:00:00.000Z',
          });
          tx.objectStore('runs').put(run);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error ?? new Error('seed failed'));
        };
      });
    },
    [DB_NAME, V1_RUN] as const,
  );

  // Second load: the app opens the version-1 database and runs migration 2.
  await page.unroute(ENTRY_SCRIPT);
  await page.goto('/');
  await expect(page.locator('header select')).toBeVisible();

  const info = await page.evaluate(async (dbName: string) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('open failed'));
    });
    const result = {
      version: db.version,
      stores: Array.from(db.objectStoreNames).sort(),
      runIds: await new Promise<string[]>((resolve, reject) => {
        const req = db.transaction('runs', 'readonly').objectStore('runs').getAllKeys();
        req.onsuccess = () => resolve(req.result.map(String));
        req.onerror = () => reject(req.error ?? new Error('read failed'));
      }),
    };
    db.close();
    return result;
  }, DB_NAME);

  expect(info.version).toBe(2);
  expect(info.stores).toEqual(['packageBodies', 'packages', 'projects', 'runs']);
  expect(info.runIds).toContain('run-v1');

  // The old run is listed in the app (its id is shown), which means the app
  // read it back from the upgraded database.
  await openTab(page, 'Data');
  await expect(page.getByText('run-v1').first()).toBeVisible();
  await expect(page.getByText('0 readings').first()).toBeVisible();

  // The upgraded database takes new writes: a save from the interface appears.
  await page.getByRole('button', { name: 'Save run', exact: true }).last().click();
  await expect(page.getByText(/Saved runs on this device \(2\)/)).toBeVisible();

  const unexpected = errors.filter((e) => !e.includes('net::ERR_FAILED') && !e.includes('Failed to load resource'));
  expect(unexpected).toEqual([]);
});
