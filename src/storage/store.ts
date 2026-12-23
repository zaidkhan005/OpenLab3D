import type { MeasurementRecord } from '../core/measurement';
import type { RunSnapshot } from '../core/orchestrator';
import type { ExperimentPackage } from '../experiments/types';

/**
 * Local workspace storage (ADR-0009, ADR-0013).
 * Projects, runs, installed-package records and imported package bodies live
 * only on this device. Removing an installed package deletes the package
 * record and its stored body, and never deletes run records: records keep the
 * experiment id/version and become "missing package" when no matching
 * installed package exists.
 */

export type StoreName = 'projects' | 'runs' | 'packages' | 'packageBodies';

export const STORE_NAMES: readonly StoreName[] = ['projects', 'runs', 'packages', 'packageBodies'];

export interface InstalledPackage {
  id: string;
  version: string;
  type: 'experiment' | 'asset' | 'apparatus' | 'instrument' | 'model' | 'solver' | 'dataset' | 'theory' | 'assessment' | 'template';
  name: string;
  installedAt: string;
  source: 'built-in' | 'imported';
  /** Licence identifier recorded when the package was imported (SPDX). */
  licence?: string;
}

/** Stored body of an imported package, so imported experiments survive a reload. */
export interface StoredPackageBody {
  id: string;
  package: ExperimentPackage;
}

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisResult {
  id: string;
  label: string;
  value: number;
  unit: string;
  standardUncertainty: number | null;
  formula: string;
  method: string;
  inputs: string[];
  notes?: string;
}

export interface RunRecord {
  id: string;
  projectId: string;
  experimentId: string;
  experimentVersion: string;
  createdAt: string;
  label: string;
  seed: number;
  dt: number;
  snapshot: RunSnapshot;
  measurements: MeasurementRecord[];
  results: AnalysisResult[];
  notes: string;
}

export interface WorkspaceBackend {
  getAll<T>(store: StoreName): Promise<T[]>;
  put<T>(store: StoreName, value: T): Promise<void>;
  delete(store: StoreName, id: string): Promise<void>;
}

/** In-memory backend (tests, or when IndexedDB is unavailable). */
export class MemoryBackend implements WorkspaceBackend {
  private stores: Record<StoreName, Map<string, unknown>> = {
    projects: new Map(),
    runs: new Map(),
    packages: new Map(),
    packageBodies: new Map(),
  };

  async getAll<T>(store: StoreName): Promise<T[]> {
    return [...this.stores[store].values()] as T[];
  }

  async put<T>(store: StoreName, value: T): Promise<void> {
    const id = (value as { id?: string }).id;
    if (!id) throw new Error('Record must have an id');
    this.stores[store].set(id, JSON.parse(JSON.stringify(value)));
  }

  async delete(store: StoreName, id: string): Promise<void> {
    this.stores[store].delete(id);
  }
}

/** IndexedDB backend (browser / WebView). Falls back to MemoryBackend if IDB fails. */
export class IndexedDbBackend implements WorkspaceBackend {
  private db: IDBDatabase | null = null;

  private async open(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    this.db = await new Promise<IDBDatabase>((resolve, reject) => {
      // Version 2 adds the packageBodies store; existing stores are kept.
      const req = indexedDB.open('openlab3d', 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORE_NAMES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    });
    return this.db;
  }

  private async request<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
    });
  }

  async getAll<T>(store: StoreName): Promise<T[]> {
    return this.request<T[]>(store, 'readonly', (s) => s.getAll());
  }

  async put<T>(store: StoreName, value: T): Promise<void> {
    await this.request(store, 'readwrite', (s) => s.put(value));
  }

  async delete(store: StoreName, id: string): Promise<void> {
    await this.request(store, 'readwrite', (s) => s.delete(id));
  }
}

export class WorkspaceStore {
  constructor(private backend: WorkspaceBackend) {}

  async listProjects(): Promise<Project[]> {
    const all = await this.backend.getAll<Project>('projects');
    return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async createProject(name: string): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = { id: `p-${Date.now()}-${Math.floor(Math.random() * 1e6)}`, name, createdAt: now, updatedAt: now };
    await this.backend.put('projects', project);
    return project;
  }

  async ensureDefaultProject(): Promise<Project> {
    const projects = await this.listProjects();
    if (projects.length > 0) return projects[0];
    return this.createProject('My workspace');
  }

  async saveRun(run: RunRecord): Promise<void> {
    await this.backend.put('runs', run);
  }

  async listRuns(projectId?: string): Promise<RunRecord[]> {
    const all = await this.backend.getAll<RunRecord>('runs');
    const filtered = projectId ? all.filter((r) => r.projectId === projectId) : all;
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async deleteRun(id: string): Promise<void> {
    await this.backend.delete('runs', id);
  }

  async listInstalled(): Promise<InstalledPackage[]> {
    return this.backend.getAll<InstalledPackage>('packages');
  }

  async installPackage(pkg: InstalledPackage): Promise<void> {
    await this.backend.put('packages', pkg);
  }

  /** Removes the package record and a stored imported body. Run records stay untouched and readable. */
  async uninstallPackage(id: string): Promise<void> {
    await this.backend.delete('packages', id);
    await this.backend.delete('packageBodies', id);
  }

  /** Stores the body of an imported package so it can be loaded after a reload. */
  async savePackageBody(pkg: ExperimentPackage): Promise<void> {
    const id = pkg.manifest.id;
    if (!id) throw new Error('Package must have an id');
    const body: StoredPackageBody = { id, package: pkg };
    await this.backend.put('packageBodies', body);
  }

  async listPackageBodies(): Promise<ExperimentPackage[]> {
    const all = await this.backend.getAll<StoredPackageBody>('packageBodies');
    return all.map((b) => b.package).filter((p) => !!p && !!p.manifest && typeof p.manifest.id === 'string');
  }
}

/** Create the default store: IndexedDB when available, otherwise memory. */
export function createDefaultStore(): WorkspaceStore {
  if (typeof indexedDB !== 'undefined') {
    try {
      return new WorkspaceStore(new IndexedDbBackend());
    } catch {
      return new WorkspaceStore(new MemoryBackend());
    }
  }
  return new WorkspaceStore(new MemoryBackend());
}

export function newRunId(): string {
  return `r-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
