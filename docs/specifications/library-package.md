# Specification: Library Package and Index (v0.1 draft)

Status: draft; offline subset implemented (ADR-0017). Parent: [storage-and-library.md](../architecture/storage-and-library.md).
Requirements: FR-29..FR-33, OFF-03..OFF-05, NFR-04.

**Implementation status (2026-12-23):** `src/library/olpkg.ts` implements the
`.olpkg` archive for `experiment` packages with stored ZIP entries (reader
accepts stored and DEFLATE), manifest fields of §1.1 (no `signature`),
per-file SHA-256 and size checks, the no-missing/no-extra rule, and the
version range check (`>=`, `>`, `<=`, `<`, `=`, `*`). Local install from file
and removal per §4 (records kept) are implemented with IndexedDB storage.
Not implemented: §1 `signature`, §2 library index, §3 `refreshIndex`,
`planInstall`, downloads, pause/resume, `update`, `verifyInstalled`, and
package types other than `experiment`.

## 1. Package file (`.olpkg`)

A ZIP archive with deterministic ordering:

```
manifest.json
content/...          type-specific content files
validation/...       optional validation records
```

### 1.1 `manifest.json`

| Field | Required | Notes |
| --- | --- | --- |
| `schemaVersion` | yes | `"0.1"` |
| `id` | yes | reverse-DNS |
| `type` | yes | `experiment`, `asset`, `apparatus`, `instrument`, `model`, `solver`, `dataset`, `theory`, `assessment`, `template` |
| `version` | yes | SemVer |
| `name` | yes | localised object |
| `description` | no | localised |
| `licence` | yes | SPDX or LicenseRef |
| `compatibility` | yes | `{ appVersionRange, platforms }` |
| `dependencies` | no | `[{ id, versionRange, optional }]` |
| `solverRuntime` | no | for `solver` type: `{ tier: "sidecar", platforms: ["windows-x64","macos-arm64"], protocolVersion }` |
| `files` | yes | `[{ path, sha256, bytes }]` |
| `signature` | no | detached Ed25519 signature over canonical manifest hash (official packages) |

### 1.2 Verification rules

1. Every file present and hash matches; no extra files.
2. `manifest.json` hash matches the value in the index and signature.
3. Compatibility range includes the app version; otherwise user must confirm.
4. Dependencies resolve; all required ones installed or scheduled.

## 2. Library index (`index.json`)

Signed JSON:

```json
{
  "schemaVersion": "0.1",
  "generatedAt": "ISO-8601",
  "keyId": "openlab3d-2026",
  "packages": [
    {
      "id": "org.openlab3d.experiments.chemistry.acid-base-titration",
      "type": "experiment",
      "versions": [
        {
          "version": "1.0.0",
          "manifestSha256": "...",
          "signature": "base64...",
          "sizeBytes": 123456,
          "downloadUrl": "https://.../acid-base-titration-1.0.0.olpkg",
          "licence": "CC-BY-SA-4.0",
          "compatibility": { "appVersionRange": ">=0.1.0 <0.3.0" },
          "dependencies": [ ... ],
          "discipline": ["chemistry"],
          "category": "common",
          "academicLevels": ["high-school", "undergraduate"],
          "validationStatus": "validated"
        }
      ]
    }
  ]
}
```

- The index itself can also be delivered as a static file or a mirror directory for
  offline installation.
- Public keys are bundled in the app; key rotation metadata is part of the index.

## 3. Client operations

| Operation | Behaviour |
| --- | --- |
| `refreshIndex` | User-initiated; fetch and verify signature; cache with timestamp |
| `planInstall(ids)` | Resolve dependencies, check compatibility, compute download size |
| `install(ids)` | Download to `tmp/` (resumable), verify, install atomically, update `installed.json` |
| `pause/resume` | HTTP range resume; verify final hash |
| `installFromFile(path)` | Offline install from `.olpkg` or mirror directory; same verification |
| `update(id, version)` | Install beside the old version; switch after verification |
| `remove(id, cascade)` | Remove files; keep records; refuse if dependents exist unless cascade |
| `verifyInstalled()` | Recompute hashes; report corruption |

## 4. Removal semantics (FR-32)

- `installed.json` entries are removed; package files are unlinked from the
  content-addressed store when no other installed package references them.
- Workspace database is never modified by `remove`.
- Opening a run whose experiment package is missing shows the record read-only and
  offers to install the recorded version from the Library (or a file).

## 5. Concurrency and crash safety

- Installs write to `tmp/`, then rename into the store.
- `installed.json` is replaced atomically (write temp + rename).
- A crash leaves either the old or the new installed state; temporary files are
  cleaned at next start.
