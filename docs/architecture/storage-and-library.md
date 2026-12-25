# Storage, Workspace, and OpenLab Library

Status: proposed (ADR-0009). Requirements: FR-29..FR-36, FR-39, OFF-03..OFF-05,
NFR-03, NFR-04. Spec: [library-package.md](../specifications/library-package.md).

## 1. Design goals

- User work stays local and survives package removal and updates.
- Packages are versioned, integrity-checked, dependency-resolved, and installable
  offline from a file.
- Download only what is needed. Nothing runs at app start except the core.
- One clear boundary between user data (append-only records) and package data
  (replaceable, content-addressed).

## 2. Local directories (per OS app-data location)

```
<app-data>/
  core/                 app version, settings, logs
  workspace/
    projects.sqlite     projects, experiments, runs, records, measurements, analyses
    exports/            user-requested exports (CSV, JSON, PDF, PNG)
    imports/            user-imported data (hashed copies with original name)
  packages/
    index.json          cached library index (with fetched-at time)
    installed.json      installed packages + versions + hashes + lock
    store/<algo>/<xx>/<hash>...   content-addressed package/asset files
    tmp/                partial downloads (resumable)
  assets/cache/         extracted/linked runtime assets (read-only)
  models/               bundled tracking models and WASM (versioned)
```

SQLite is the primary store. DuckDB is not used initially; it is an optional add-on
for large analytical datasets if M2+ shows a need (NFR-03).

## 3. Workspace data model (SQLite, overview)

| Table | Purpose |
| --- | --- |
| `project` | id, name, created, updated, settings |
| `experiment_run` | id, project_id, experiment_id, experiment_version, package_hash, app_version, solver_versions, seed, status, started, ended |
| `run_event` | run_id, sim_time, type, payload (user actions, parameter changes) |
| `measurement` | id, run_id, sim_time, instrument_id, quantity, unit, raw_value, resolution, uncertainty JSON, method, notes (append-only) |
| `processed_result` | id, run_id, method, inputs (raw measurement ids), value, unit, uncertainty JSON, params |
| `observation` | free-text/structured qualitative observations |
| `dataset_import` | id, original name, hash, format, imported_at |
| `report` | id, run_id, format, path, generated_at |
| `setting` | key, value (app and per-project) |

Rules:

- Measurement rows are append-only; corrections are new rows with a reference to
  the corrected row.
- Processed results never overwrite raw data.
- A run stores package id/version/hash so that missing packages can be detected
  and the run remains readable.
- Migrations are versioned and forward-only; a backup is made before migration.

## 4. Package types

| Type | Contents | Example |
| --- | --- | --- |
| `experiment` | experiment manifest, theory, procedure, models, measurement model, analysis, assessment, references, validation | acid-base titration |
| `asset` | GLB + asset manifest + validation record | burette 50 mL |
| `apparatus` | composite asset + physical properties + control parts | titration stand assembly |
| `instrument` | apparatus + instrument definition (calibration, resolution, uncertainty) | digital stopwatch |
| `model` | scientific model/solver module (Tier 0/1) | equilibrium model |
| `solver` | native sidecar package (Tier 2) with platform binaries | ngspice sidecar |
| `dataset` | data file + licence + description | reference thermochemical data |
| `theory` | learning note/article | uncertainty guide |
| `assessment` | questions, rubric, mapping | viva questions |
| `template` | base for new experiments | blank template |

One package can depend on others of different types.

## 5. Package format

An `.olpkg` file is a ZIP archive (stored, deterministic ordering) containing:

```
manifest.json        id, type, version, name, licence, compatibility, dependencies, integrity, files
<content files>      schemas described per type
validation/          validation record (experiments, instruments, models)
```

- `manifest.json` lists every file with SHA-256 and size.
- Optional detached signature (Ed25519) over the manifest hash, for official
  packages; keys are published in the library index and pinned in the app.
- Exact schema: [docs/specifications/library-package.md](../specifications/library-package.md).

## 6. Library index

The index is a signed JSON document listing packages with versions, hashes,
dependencies, compatibility ranges, sizes, and licence metadata. The client:

1. Fetches the index (user-initiated or opt-in update check).
2. Lets the user browse and select what to install.
3. Resolves dependencies and shows required downloads (size, licence).
4. Downloads with pause/resume into `tmp/`.
5. Verifies size and SHA-256 (and signature where present).
6. Installs atomically into the content-addressed store and updates
   `installed.json`.
7. Extracts/links runtime assets into the read-only asset cache.

Offline install: "Install from file" uses the same verification path on a local
`.olpkg` or a mirror directory.

## 7. Install, update, remove

- **Install:** refuse if hashes mismatch, signature invalid, or compatibility range
  excludes the app version (user can override only for unsigned third-party
  packages with a clear warning; still checked for hashes).
- **Update:** install new version beside old; update references only after the new
  version passes validation; keep old version until the user removes it or the
  update completes. Never delete user records.
- **Remove:** remove package files and store references; keep records. Runs using
  it open read-only with the status "package not installed"; the UI offers to
  reinstall that exact version.
- **Dependency removal:** blocked while another installed package depends on it,
  unless the user explicitly removes the dependents too.

## 8. Privacy and network policy

- No library access happens at start-up without an enabled update check.
- No telemetry. Network access is limited to index fetch and package downloads
  from configured sources.
- All network requests are visible in the Library UI and logs.

## 9. Open decisions

- OQ-10: hosting model for the first release (static index file on a web host vs
  dynamic server). A static signed index is sufficient for the first release and
  keeps the server side minimal.
- Signing key management process for official packages.
