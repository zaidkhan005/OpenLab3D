import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import packageShm from '../src/experiments/shm';
import { parseExperimentPackage } from '../src/experiments';
import type { ExperimentPackage } from '../src/experiments/types';
import {
  DEFAULT_CONTENT_LICENCE,
  EXPERIMENT_CONTENT_PATH,
  MANIFEST_PATH,
  OLPKG_SCHEMA_VERSION,
  crc32,
  createOlpkg,
  createZip,
  experimentJsonFromOlpkg,
  readOlpkg,
  readZip,
  satisfiesVersionRange,
  sha256Hex,
  validateOlpkgManifest,
} from '../src/library/olpkg';
import { MemoryBackend, WorkspaceStore, newRunId, type RunRecord } from '../src/storage/store';

const enc = new TextEncoder();
const dec = new TextDecoder();

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Builds a ZIP whose entries use DEFLATE (method 8), to exercise the reader. */
function deflatedZip(files: Array<{ path: string; data: Uint8Array }>): Uint8Array {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.path);
    const comp = new Uint8Array(deflateRawSync(f.data));
    const crc = crc32(f.data);
    const lh = new Uint8Array(30 + name.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 8, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, comp.length, true);
    lv.setUint32(22, f.data.length, true);
    lv.setUint16(26, name.length, true);
    lh.set(name, 30);
    const cd = new Uint8Array(46 + name.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, comp.length, true);
    cv.setUint32(24, f.data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    cd.set(name, 46);
    local.push(lh, comp);
    central.push(cd);
    offset += lh.length + comp.length;
  }
  const cdSize = central.reduce((n, c) => n + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const part of [...local, ...central]) {
    out.set(part, p);
    p += part.length;
  }
  out.set(eocd, p);
  return out;
}

async function rezipReplacing(archive: Uint8Array, replacements: Record<string, Uint8Array>, extra: Array<{ path: string; data: Uint8Array }> = [], drop: string[] = []): Promise<Uint8Array> {
  const entries = await readZip(archive);
  const files: Array<{ path: string; data: Uint8Array }> = [];
  for (const [path, data] of entries) {
    if (drop.includes(path)) continue;
    files.push({ path, data: replacements[path] ?? data });
  }
  files.push(...extra);
  return createZip(files);
}

describe('checksums and ZIP container', () => {
  it('crc32 matches the standard check value', () => {
    expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array(0))).toBe(0);
  });

  it('sha256Hex matches the FIPS test vector', async () => {
    expect(await sha256Hex(enc.encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('createZip/readZip round-trips multiple stored files', async () => {
    const zip = createZip([
      { path: 'a.txt', data: enc.encode('alpha') },
      { path: 'dir/b.bin', data: new Uint8Array([0, 1, 2, 255]) },
    ]);
    const out = await readZip(zip);
    expect([...out.keys()]).toEqual(['a.txt', 'dir/b.bin']);
    expect(dec.decode(out.get('a.txt')!)).toBe('alpha');
    expect([...out.get('dir/b.bin')!]).toEqual([0, 1, 2, 255]);
  });

  it('createZip rejects duplicate paths', () => {
    expect(() => createZip([{ path: 'x', data: new Uint8Array(1) }, { path: 'x', data: new Uint8Array(1) }])).toThrow(/Duplicate/);
  });

  it('readZip reads DEFLATE entries', async () => {
    const text = 'deflate me '.repeat(40);
    const zip = deflatedZip([{ path: 'notes.txt', data: enc.encode(text) }]);
    const out = await readZip(zip);
    expect(dec.decode(out.get('notes.txt')!)).toBe(text);
  });

  it('readZip rejects non-ZIP data', async () => {
    await expect(readZip(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).rejects.toThrow(/damaged|ZIP/);
  });
});

describe('.olpkg experiment packages', () => {
  it('creates a deterministic archive with manifest and content', async () => {
    const a = await createOlpkg(packageShm);
    const b = await createOlpkg(packageShm);
    expect(equalBytes(a, b)).toBe(true);
    expect(a[0]).toBe(0x50); // 'P'
    expect(a[1]).toBe(0x4b); // 'K'

    const contents = await readOlpkg(a);
    expect(contents.manifest.schemaVersion).toBe(OLPKG_SCHEMA_VERSION);
    expect(contents.manifest.type).toBe('experiment');
    expect(contents.manifest.id).toBe(packageShm.manifest.id);
    expect(contents.manifest.version).toBe(packageShm.manifest.version);
    expect(contents.manifest.name).toEqual(packageShm.definition.name);
    expect(contents.manifest.licence).toBe(DEFAULT_CONTENT_LICENCE);
    expect(contents.manifest.compatibility.appVersionRange).toBe('>=0.1.0 <0.3.0');
    expect(contents.manifest.files.map((f) => f.path)).toEqual([EXPERIMENT_CONTENT_PATH]);
    expect(contents.manifest.dependencies?.length).toBe(packageShm.manifest.dependencies.length);
    expect(contents.files.has(MANIFEST_PATH)).toBe(false);

    const pkg = parseExperimentPackage(experimentJsonFromOlpkg(contents));
    expect(pkg.manifest.id).toBe(packageShm.manifest.id);
    expect(pkg.definition.name.en).toBe(packageShm.definition.name.en);
    expect(pkg.validation.cases.length).toBe(packageShm.validation.cases.length);
  });

  it('accepts an a4-size content package built from a modified copy', async () => {
    const copy: ExperimentPackage = JSON.parse(JSON.stringify(packageShm));
    copy.manifest.id = 'org.openlab3d.experiments.physics.shm-copy';
    copy.manifest.version = '1.1.0';
    copy.definition.id = 'org.openlab3d.experiments.physics.shm-copy';
    copy.definition.version = '1.1.0';
    copy.definition.name.en = 'Simple Harmonic Motion (copy)';
    const contents = await readOlpkg(await createOlpkg(copy));
    const parsed = parseExperimentPackage(experimentJsonFromOlpkg(contents));
    expect(parsed.manifest.id).toBe('org.openlab3d.experiments.physics.shm-copy');
    expect(parsed.manifest.version).toBe('1.1.0');
  });

  it('rejects a modified content file (hash mismatch)', async () => {
    const archive = await createOlpkg(packageShm);
    const contents = await readOlpkg(archive);
    const original = dec.decode(contents.files.get(EXPERIMENT_CONTENT_PATH)!);
    const changed = original.replace('Simple Harmonic Motion', 'Sample Harmonic Motion');
    expect(changed).not.toBe(original);
    const tampered = await rezipReplacing(archive, { [EXPERIMENT_CONTENT_PATH]: enc.encode(changed) });
    await expect(readOlpkg(tampered)).rejects.toThrow(/Integrity check failed/);
  });

  it('rejects an extra file that the manifest does not list', async () => {
    const archive = await createOlpkg(packageShm);
    const tampered = await rezipReplacing(archive, {}, [{ path: 'content/extra.txt', data: enc.encode('x') }]);
    await expect(readOlpkg(tampered)).rejects.toThrow(/extra file/);
  });

  it('rejects a package with a missing file', async () => {
    const archive = await createOlpkg(packageShm);
    const entries = await readZip(archive);
    const onlyManifest = createZip([{ path: MANIFEST_PATH, data: entries.get(MANIFEST_PATH)! }]);
    await expect(readOlpkg(onlyManifest)).rejects.toThrow(/missing file/);
  });

  it('rejects an archive without manifest.json', async () => {
    const zip = createZip([{ path: EXPERIMENT_CONTENT_PATH, data: enc.encode('{}') }]);
    await expect(readOlpkg(zip)).rejects.toThrow(/no manifest\.json/);
  });

  it('rejects an invalid manifest', async () => {
    const archive = await createOlpkg(packageShm);
    const entries = await readZip(archive);
    const manifest = JSON.parse(dec.decode(entries.get(MANIFEST_PATH)!));
    manifest.id = 'Not Reverse DNS';
    manifest.version = '1.0';
    manifest.licence = '';
    manifest.files = [];
    const bad = createZip([
      { path: MANIFEST_PATH, data: enc.encode(JSON.stringify(manifest)) },
      { path: EXPERIMENT_CONTENT_PATH, data: entries.get(EXPERIMENT_CONTENT_PATH)! },
    ]);
    await expect(readOlpkg(bad)).rejects.toThrow(/Invalid package manifest/);
  });

  it('reports manifest problems in plain words', () => {
    const errors = validateOlpkgManifest({ schemaVersion: '9', id: 'x', type: 'game', version: 'v1', name: {}, licence: '', compatibility: {}, files: [] });
    expect(errors.length).toBeGreaterThanOrEqual(6);
    expect(errors.join(' | ')).toMatch(/schemaVersion/);
    expect(errors.join(' | ')).toMatch(/reverse-DNS/);
    expect(errors.join(' | ')).toMatch(/type must be one of/);
    expect(errors.join(' | ')).toMatch(/version must be SemVer/);
    expect(errors.join(' | ')).toMatch(/licence/);
  });

  it('rejects an .olpkg that has a manifest but no experiment file', async () => {
    const contents = await readOlpkg(await createOlpkg(packageShm));
    expect(() => experimentJsonFromOlpkg({ manifest: contents.manifest, files: new Map() })).toThrow(/no content\/experiment\.json/);
  });
});

describe('version compatibility ranges', () => {
  it('evaluates comparator lists', () => {
    expect(satisfiesVersionRange('0.1.0', '>=0.1.0 <0.3.0')).toBe(true);
    expect(satisfiesVersionRange('0.2.9', '>=0.1.0 <0.3.0')).toBe(true);
    expect(satisfiesVersionRange('0.3.0', '>=0.1.0 <0.3.0')).toBe(false);
    expect(satisfiesVersionRange('0.1.0', '>=0.2.0')).toBe(false);
    expect(satisfiesVersionRange('1.2.3', '=1.2.3')).toBe(true);
    expect(satisfiesVersionRange('1.2.3', '1.2.3')).toBe(true);
    expect(satisfiesVersionRange('1.2.3', '<=1.2.2')).toBe(false);
    expect(satisfiesVersionRange('1.2.3', '>1.2.2')).toBe(true);
    expect(satisfiesVersionRange('1.2.3', '')).toBe(true);
    expect(satisfiesVersionRange('1.2.3', '*')).toBe(true);
  });

  it('rejects an unsupported range with a clear message', () => {
    expect(() => satisfiesVersionRange('0.1.0', '^0.1.0')).toThrow(/Unsupported version range/);
  });
});

describe('installed package bodies and removal', () => {
  it('keeps imported package bodies and keeps runs after uninstall', async () => {
    const store = new WorkspaceStore(new MemoryBackend());
    const proj = await store.ensureDefaultProject();
    const run: RunRecord = {
      id: newRunId(),
      projectId: proj.id,
      experimentId: packageShm.manifest.id,
      experimentVersion: packageShm.manifest.version,
      createdAt: new Date().toISOString(),
      label: 'test',
      seed: 1,
      dt: 1 / 120,
      snapshot: {} as RunRecord['snapshot'],
      measurements: [],
      results: [],
      notes: '',
    };
    await store.saveRun(run);
    await store.savePackageBody(packageShm);
    await store.installPackage({
      id: packageShm.manifest.id,
      version: packageShm.manifest.version,
      type: 'experiment',
      name: packageShm.definition.name.en,
      installedAt: new Date().toISOString(),
      source: 'imported',
      licence: 'CC-BY-SA-4.0',
    });

    const bodies = await store.listPackageBodies();
    expect(bodies.length).toBe(1);
    expect(bodies[0].manifest.id).toBe(packageShm.manifest.id);

    await store.uninstallPackage(packageShm.manifest.id);
    expect(await store.listInstalled()).toEqual([]);
    expect(await store.listPackageBodies()).toEqual([]);
    const runs = await store.listRuns();
    expect(runs.length).toBe(1);
    expect(runs[0].experimentId).toBe(packageShm.manifest.id);
  });
});
