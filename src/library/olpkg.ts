/**
 * .olpkg package format (v0.1 subset), see docs/specifications/library-package.md.
 *
 * A ZIP archive with a fixed layout:
 *   manifest.json             package manifest (not listed in its own `files`)
 *   content/experiment.json   the ExperimentPackage document
 *
 * Implemented here: store-method ZIP writer (deterministic bytes), ZIP reader
 * for stored and DEFLATE entries, SHA-256 integrity check of every listed
 * file, "no missing and no extra file" check, manifest field validation and a
 * simple SemVer range check for compatibility.
 *
 * Not implemented: Ed25519 signatures, library index, downloads, asset or
 * solver package types. A package that fails integrity is rejected; the caller
 * must not install it.
 */
import type { ExperimentPackage } from '../experiments/types';

export const OLPKG_SCHEMA_VERSION = '0.1';
export const DEFAULT_CONTENT_LICENCE = 'CC-BY-SA-4.0';
export const DEFAULT_APP_VERSION_RANGE = '>=0.1.0 <0.3.0';
export const EXPERIMENT_CONTENT_PATH = 'content/experiment.json';
export const MANIFEST_PATH = 'manifest.json';

export type OlpkgType =
  | 'experiment'
  | 'asset'
  | 'apparatus'
  | 'instrument'
  | 'model'
  | 'solver'
  | 'dataset'
  | 'theory'
  | 'assessment'
  | 'template';

const OLPKG_TYPES: readonly OlpkgType[] = [
  'experiment',
  'asset',
  'apparatus',
  'instrument',
  'model',
  'solver',
  'dataset',
  'theory',
  'assessment',
  'template',
];

export interface OlpkgFileEntry {
  path: string;
  sha256: string;
  bytes: number;
}

export interface OlpkgDependency {
  id: string;
  versionRange: string;
  optional?: boolean;
}

export interface OlpkgManifest {
  schemaVersion: '0.1';
  id: string;
  type: OlpkgType;
  version: string;
  name: Record<string, string>;
  description?: Record<string, string>;
  licence: string;
  compatibility: { appVersionRange: string; platforms: string[] };
  dependencies?: OlpkgDependency[];
  files: OlpkgFileEntry[];
}

export interface OlpkgContents {
  manifest: OlpkgManifest;
  /** Content files, keyed by path. Does not include manifest.json. */
  files: Map<string, Uint8Array>;
}

// ------------------------------------------------------------------ checksum

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('SHA-256 is not available in this environment, so package integrity cannot be checked.');
  const digest = await subtle.digest('SHA-256', data as unknown as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- ZIP writer

export interface ZipInput {
  path: string;
  data: Uint8Array;
}

const UTF8_FLAG = 0x0800;
const DOS_TIME = 0; // 00:00:00
const DOS_DATE = 0x0021; // 1980-01-01, fixed for deterministic archives

/** Writes a ZIP archive with stored (uncompressed) entries in the given order. */
export function createZip(files: readonly ZipInput[]): Uint8Array {
  const enc = new TextEncoder();
  const seen = new Set<string>();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    if (seen.has(f.path)) throw new Error(`Duplicate file path in package: ${f.path}`);
    seen.add(f.path);
    const name = enc.encode(f.path);
    const crc = crc32(f.data);
    const size = f.data.length;

    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, UTF8_FLAG, true);
    lv.setUint16(8, 0, true); // stored
    lv.setUint16(10, DOS_TIME, true);
    lv.setUint16(12, DOS_DATE, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);

    const cd = new Uint8Array(46 + name.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, UTF8_FLAG, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, DOS_TIME, true);
    cv.setUint16(14, DOS_DATE, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cd.set(name, 46);

    parts.push(local, f.data);
    central.push(cd);
    offset += local.length + size;
    if (offset > 0xfffffff0) throw new Error('Package is too large for the implemented ZIP writer (4 GB limit).');
    if (files.length > 0xfffe) throw new Error('Package has too many files.');
  }

  const cdSize = central.reduce((n, c) => n + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  for (const c of central) {
    out.set(c, p);
    p += c.length;
  }
  out.set(eocd, p);
  return out;
}

// ---------------------------------------------------------------- ZIP reader

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const DS = (globalThis as { DecompressionStream?: typeof DecompressionStream }).DecompressionStream;
  if (!DS) throw new Error('This environment cannot decompress DEFLATE entries. Use an uncompressed (stored) .olpkg file.');
  try {
    const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new DS('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new Error('The package is damaged: a compressed entry could not be decompressed.');
  }
}

/** Reads a ZIP archive (stored or DEFLATE entries, no encryption, no ZIP64). */
export async function readZip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  if (bytes.length < 22) throw new Error('The package is damaged: file is too short to be a ZIP archive.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  const minPos = Math.max(0, bytes.length - 22 - 0xffff);
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      const commentLen = view.getUint16(i + 20, true);
      if (i + 22 + commentLen === bytes.length) {
        eocd = i;
        break;
      }
    }
  }
  if (eocd < 0) throw new Error('The package is damaged: ZIP end record not found.');

  const entries = view.getUint16(eocd + 10, true);
  const cdSize = view.getUint32(eocd + 12, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (entries === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
    throw new Error('ZIP64 packages are not supported by this build.');
  }
  if (cdOffset + cdSize > eocd) throw new Error('The package is damaged: ZIP directory is out of range.');

  const dec = new TextDecoder('utf-8', { fatal: true });
  const out = new Map<string, Uint8Array>();
  let p = cdOffset;
  for (let n = 0; n < entries; n++) {
    if (p + 46 > eocd || view.getUint32(p, true) !== 0x02014b50) throw new Error('The package is damaged: ZIP directory entry is invalid.');
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const crc = view.getUint32(p + 16, true);
    const compSize = view.getUint32(p + 20, true);
    const uncompSize = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    if (flags & 0x0001) throw new Error('Encrypted ZIP entries are not supported.');
    if (p + 46 + nameLen + extraLen + commentLen > eocd) throw new Error('The package is damaged: ZIP directory entry is truncated.');
    let name: string;
    try {
      name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    } catch {
      throw new Error('The package is damaged: a file name is not valid UTF-8.');
    }
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue; // directory entry

    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new Error(`The package is damaged: local header for ${name} is invalid.`);
    }
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > bytes.length) throw new Error(`The package is damaged: data for ${name} is truncated.`);
    const comp = bytes.subarray(dataStart, dataStart + compSize);

    let data: Uint8Array;
    if (method === 0) {
      data = comp.slice();
    } else if (method === 8) {
      data = await inflateRaw(comp);
    } else {
      throw new Error(`The package uses an unsupported ZIP compression method (${method}) for ${name}.`);
    }
    if (data.length !== uncompSize) throw new Error(`The package is damaged: size mismatch for ${name}.`);
    if (crc32(data) !== crc) throw new Error(`The package is damaged: checksum mismatch for ${name}.`);
    if (out.has(name)) throw new Error(`The package is damaged: duplicate entry ${name}.`);
    out.set(name, data);
  }
  return out;
}

// ------------------------------------------------------------- manifest rules

export function validateOlpkgManifest(value: unknown): string[] {
  const errors: string[] = [];
  if (!value || typeof value !== 'object') return ['manifest must be an object'];
  const m = value as Record<string, unknown>;
  if (m.schemaVersion !== OLPKG_SCHEMA_VERSION) errors.push(`schemaVersion must be "${OLPKG_SCHEMA_VERSION}"`);
  if (typeof m.id !== 'string' || !/^[a-z0-9]+(\.[a-z0-9-]+)+$/.test(m.id)) errors.push('id must be a lowercase reverse-DNS identifier');
  if (typeof m.type !== 'string' || !OLPKG_TYPES.includes(m.type as OlpkgType)) errors.push(`type must be one of: ${OLPKG_TYPES.join(', ')}`);
  if (typeof m.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(m.version)) errors.push('version must be SemVer (major.minor.patch)');
  if (!m.name || typeof m.name !== 'object' || Array.isArray(m.name) || Object.keys(m.name as object).length === 0) {
    errors.push('name must be a non-empty localised object');
  } else {
    for (const [k, v] of Object.entries(m.name as Record<string, unknown>)) {
      if (typeof v !== 'string' || v.trim() === '') errors.push(`name.${k} must be a non-empty string`);
    }
  }
  if (typeof m.licence !== 'string' || m.licence.trim() === '') errors.push('licence must be an SPDX identifier or LicenseRef');
  const compat = m.compatibility as Record<string, unknown> | undefined;
  if (!compat || typeof compat !== 'object') {
    errors.push('compatibility must be an object');
  } else {
    if (typeof compat.appVersionRange !== 'string' || compat.appVersionRange.trim() === '') errors.push('compatibility.appVersionRange must be a string');
    if (!Array.isArray(compat.platforms) || compat.platforms.some((p) => typeof p !== 'string')) errors.push('compatibility.platforms must be an array of strings');
  }
  if (!Array.isArray(m.files) || m.files.length === 0) {
    errors.push('files must be a non-empty array');
  } else {
    const seen = new Set<string>();
    for (const f of m.files as Array<Record<string, unknown>>) {
      if (!f || typeof f.path !== 'string' || f.path.trim() === '') {
        errors.push('files entries need a path');
        continue;
      }
      if (f.path === MANIFEST_PATH) errors.push('manifest.json must not be listed in files');
      if (f.path.startsWith('/') || f.path.includes('..') || f.path.includes('\\')) errors.push(`files path is not safe: ${f.path}`);
      if (seen.has(f.path)) errors.push(`duplicate files path: ${f.path}`);
      seen.add(f.path);
      if (typeof f.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(f.sha256)) errors.push(`files entry ${f.path} needs a lowercase hex SHA-256`);
      if (typeof f.bytes !== 'number' || !Number.isInteger(f.bytes) || f.bytes < 0) errors.push(`files entry ${f.path} needs an integer byte count`);
    }
  }
  if (m.dependencies !== undefined) {
    if (!Array.isArray(m.dependencies)) {
      errors.push('dependencies must be an array');
    } else {
      for (const d of m.dependencies as Array<Record<string, unknown>>) {
        if (!d || typeof d.id !== 'string' || typeof d.versionRange !== 'string') errors.push('dependencies entries need id and versionRange');
      }
    }
  }
  return errors;
}

// -------------------------------------------------------------- version range

function parseSemver(v: string): [number, number, number] {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v.trim());
  if (!m) throw new Error(`Invalid version: ${v}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

/**
 * Checks a version against an AND-list of comparators, for example
 * ">=0.1.0 <0.3.0". Supported operators: >=, >, <=, <, =, or no operator (equal).
 * The token "*" matches any version.
 */
export function satisfiesVersionRange(version: string, range: string): boolean {
  const v = parseSemver(version);
  const tokens = range.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  for (const token of tokens) {
    if (token === '*') continue;
    const m = /^(>=|<=|>|<|=)?(\d+\.\d+\.\d+)$/.exec(token);
    if (!m) throw new Error(`Unsupported version range "${range}". Use comparators like >=0.1.0 <0.3.0.`);
    const cmp = compareSemver(v, parseSemver(m[2]));
    const op = m[1] ?? '=';
    const ok = op === '>=' ? cmp >= 0 : op === '>' ? cmp > 0 : op === '<=' ? cmp <= 0 : op === '<' ? cmp < 0 : cmp === 0;
    if (!ok) return false;
  }
  return true;
}

// ---------------------------------------------------------------- .olpkg API

/** Builds an .olpkg archive for an experiment package. Output bytes are deterministic. */
export async function createOlpkg(
  pkg: ExperimentPackage,
  options: { licence?: string; appVersionRange?: string; platforms?: string[] } = {},
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const content = enc.encode(JSON.stringify(pkg, null, 2));
  const manifest: OlpkgManifest = {
    schemaVersion: OLPKG_SCHEMA_VERSION,
    id: pkg.manifest.id,
    type: 'experiment',
    version: pkg.manifest.version,
    name: { ...pkg.definition.name },
    licence: options.licence ?? DEFAULT_CONTENT_LICENCE,
    compatibility: {
      appVersionRange: options.appVersionRange ?? DEFAULT_APP_VERSION_RANGE,
      platforms: options.platforms ?? ['web', 'windows-x64', 'macos-arm64', 'macos-x64'],
    },
    // Experiment dependencies are instrument ids carried by the app; '*' = any version of the instrument model.
    dependencies: pkg.manifest.dependencies.map((id) => ({ id, versionRange: '*' })),
    files: [{ path: EXPERIMENT_CONTENT_PATH, sha256: await sha256Hex(content), bytes: content.length }],
  };
  const manifestBytes = enc.encode(JSON.stringify(manifest, null, 2));
  return createZip([
    { path: MANIFEST_PATH, data: manifestBytes },
    { path: EXPERIMENT_CONTENT_PATH, data: content },
  ]);
}

/**
 * Reads and verifies an .olpkg archive. Throws with a plain message when the
 * archive is damaged, a hash does not match, a file is missing or an extra
 * file is present.
 */
export async function readOlpkg(bytes: Uint8Array): Promise<OlpkgContents> {
  const entries = await readZip(bytes);
  const manifestBytes = entries.get(MANIFEST_PATH);
  if (!manifestBytes) throw new Error('The package has no manifest.json.');
  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(new TextDecoder().decode(manifestBytes));
  } catch {
    throw new Error('The package manifest.json is not valid JSON.');
  }
  const errors = validateOlpkgManifest(rawManifest);
  if (errors.length > 0) throw new Error(`Invalid package manifest: ${errors.join('; ')}`);
  const manifest = rawManifest as OlpkgManifest;

  const files = new Map<string, Uint8Array>();
  for (const [path, data] of entries) {
    if (path !== MANIFEST_PATH) files.set(path, data);
  }
  const listed = new Map(manifest.files.map((f) => [f.path, f]));
  for (const path of files.keys()) {
    if (!listed.has(path)) throw new Error(`The package contains an extra file that is not in the manifest: ${path}`);
  }
  for (const entry of manifest.files) {
    const data = files.get(entry.path);
    if (!data) throw new Error(`The package is incomplete: missing file ${entry.path}`);
    if (data.length !== entry.bytes) throw new Error(`Integrity check failed for ${entry.path}: size does not match the manifest.`);
    const hash = await sha256Hex(data);
    if (hash !== entry.sha256) throw new Error(`Integrity check failed for ${entry.path}: SHA-256 does not match the manifest.`);
  }
  return { manifest, files };
}

/** Returns the experiment document text from verified package contents. */
export function experimentJsonFromOlpkg(contents: OlpkgContents): string {
  const data = contents.files.get(EXPERIMENT_CONTENT_PATH);
  if (!data) throw new Error(`The package has no ${EXPERIMENT_CONTENT_PATH} file. It may not be an experiment package.`);
  return new TextDecoder().decode(data);
}
