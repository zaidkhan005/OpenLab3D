import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  IndexedDbBackend,
  STORE_NAMES,
  WORKSPACE_DB_NAME,
  WORKSPACE_DB_VERSION,
  WorkspaceStore,
  type RunRecord,
} from '../src/storage/store';
import packageShm from '../src/experiments/shm';

/**
 * IndexedDB workspace backend tests (backlog B-19, TD-13).
 * `fake-indexeddb` is an in-memory implementation of the IndexedDB API for
 * Node: these tests exercise the real IndexedDbBackend, its store creation and
 * the schema migration path, without a browser. Browser persistence itself is
 * covered by tests/browser/packages.spec.ts.
 */

const openBackends: IndexedDbBackend[] = [];

function newBackend(): IndexedDbBackend {
  const backend = new IndexedDbBackend();
  openBackends.push(backend);
  return backend;
}

function deleteDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(WORKSPACE_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('deleteDatabase failed'));
    req.onblocked = () => reject(new Error('deleteDatabase blocked by an open connection'));
  });
}

function inspectDatabase(): Promise<{ version: number; stores: string[] }> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(WORKSPACE_DB_NAME);
    req.onsuccess = () => {
      const db = req.result;
      const stores = Array.from(db.objectStoreNames).sort();
      const version = db.version;
      db.close();
      resolve({ version, stores });
    };
    req.onerror = () => reject(req.error ?? new Error('inspect failed'));
  });
}

async function createVersion1Database(project: { id: string; name: string }, run: RunRecord): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(WORKSPACE_DB_NAME, 1);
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
      tx.objectStore('projects').put({ ...project, createdAt: '2026-12-23T10:00:00.000Z', updatedAt: '2026-12-23T10:00:00.000Z' });
      tx.objectStore('runs').put(run);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error ?? new Error('seed transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('seed transaction aborted'));
    };
  });
}

function sampleRun(id: string): RunRecord {
  return {
    id,
    projectId: 'p-1',
    experimentId: packageShm.manifest.id,
    experimentVersion: packageShm.manifest.version,
    createdAt: '2026-12-23T10:00:00.000Z',
    label: 'test run',
    seed: 7,
    dt: 1 / 120,
    snapshot: {
      schemaVersion: 1,
      experimentId: packageShm.manifest.id,
      solverId: 'shm',
      solverVersion: '1.0.0',
      seed: 7,
      dt: 1 / 120,
      stepCount: 120,
      accumulator: 0,
      status: 'running',
      params: { mass: 0.5 },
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
}

afterEach(async () => {
  for (const b of openBackends.splice(0)) b.close();
  await deleteDatabase();
});

describe('IndexedDB workspace backend', () => {
  it('creates the database at the current version with all four stores', async () => {
    const backend = newBackend();
    await backend.getAll('packageBodies');
    const info = await inspectDatabase();
    expect(info.version).toBe(WORKSPACE_DB_VERSION);
    expect(info.stores).toEqual([...STORE_NAMES].sort());
  });

  it('saves projects, runs, packages and package bodies; a new connection reads them again', async () => {
    const backend = newBackend();
    const store = new WorkspaceStore(backend);
    const project = await store.ensureDefaultProject();
    await store.saveRun({ ...sampleRun('r-1'), projectId: project.id });
    await store.installPackage({
      id: 'exp.copy',
      version: '1.0.0',
      type: 'experiment',
      name: 'Copy',
      installedAt: '2026-12-23T10:00:00.000Z',
      source: 'imported',
      licence: 'CC-BY-SA-4.0',
    });
    const body = JSON.parse(JSON.stringify(packageShm));
    body.manifest.id = 'exp.copy';
    await store.savePackageBody(body);

    // New backend instance = new IndexedDB connection: data comes from the database.
    const reopened = new WorkspaceStore(newBackend());
    expect((await reopened.listProjects()).map((p) => p.id)).toEqual([project.id]);
    const runs = await reopened.listRuns();
    expect(runs.map((r) => r.id)).toEqual(['r-1']);
    expect(runs[0].seed).toBe(7);
    const installed = await reopened.listInstalled();
    expect(installed).toHaveLength(1);
    expect(installed[0].licence).toBe('CC-BY-SA-4.0');
    const bodies = await reopened.listPackageBodies();
    expect(bodies.map((p) => p.manifest.id)).toEqual(['exp.copy']);
  });

  it('uninstall removes the package record and stored body but keeps run records', async () => {
    const store = new WorkspaceStore(newBackend());
    await store.installPackage({
      id: 'exp.copy',
      version: '1.0.0',
      type: 'experiment',
      name: 'Copy',
      installedAt: '2026-12-23T10:00:00.000Z',
      source: 'imported',
    });
    const body = JSON.parse(JSON.stringify(packageShm));
    body.manifest.id = 'exp.copy';
    await store.savePackageBody(body);
    await store.saveRun(sampleRun('r-keep'));

    await store.uninstallPackage('exp.copy');

    const reopened = new WorkspaceStore(newBackend());
    expect(await reopened.listInstalled()).toEqual([]);
    expect(await reopened.listPackageBodies()).toEqual([]);
    expect((await reopened.listRuns()).map((r) => r.id)).toEqual(['r-keep']);
  });

  it('upgrades a version-1 database to the current version and keeps its records', async () => {
    await createVersion1Database({ id: 'p-old', name: 'Old workspace' }, sampleRun('r-old'));
    expect((await inspectDatabase()).version).toBe(1);

    // Opening through the backend runs migration step 2 (adds packageBodies).
    const store = new WorkspaceStore(newBackend());
    expect((await store.listProjects()).map((p) => p.id)).toEqual(['p-old']);
    expect((await store.listRuns()).map((r) => r.id)).toEqual(['r-old']);
    expect(await store.listPackageBodies()).toEqual([]);

    const info = await inspectDatabase();
    expect(info.version).toBe(WORKSPACE_DB_VERSION);
    expect(info.stores).toEqual([...STORE_NAMES].sort());

    // The upgraded database accepts new records in the new store.
    const body = JSON.parse(JSON.stringify(packageShm));
    body.manifest.id = 'exp.new';
    await store.savePackageBody(body);
    expect((await new WorkspaceStore(newBackend()).listPackageBodies()).map((p) => p.manifest.id)).toEqual(['exp.new']);
  });
});
