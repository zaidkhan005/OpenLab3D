# ADR-0013: Workspace store in the web build uses IndexedDB behind a backend interface

Status: **Accepted (implementation decision, 2026-12-23)**. Reversible; SQLite
stays the target for the desktop shell.

## Context

ADR-0009 proposes SQLite (through the Tauri Rust core) for projects, runs,
measurement records, events and installed-package records. A browser WebView
page has no direct file system access, and the Rust core does not exist yet
(ADR-0011).

The storage semantics that matter now are testable without SQLite: projects,
append-only raw measurements, saved runs, installed-package records, and the
rule that removing a package never deletes run records (FR-32).

## Decision

1. Define an explicit backend interface, `WorkspaceBackend`
   (`getAll`, `put`, `delete` over `projects`, `runs`, `packages`), and a
   `WorkspaceStore` service on top of it (`src/storage/store.ts`).
2. Ship two backends: `IndexedDbBackend` (database `openlab3d`, one object
   store per collection) for the browser/WebView, and `MemoryBackend` for tests
   and as a fallback when IndexedDB is unavailable.
3. Store runs as complete JSON-serialisable records: experiment id/version,
   solver id/version, seed, dt, snapshot (params, inputs, solver state, RNG
   state, events), raw measurements and derived results. Raw measurements are
   never edited; analysis is recomputed from them when a run is loaded.
4. `uninstallPackage` deletes only the package record. Runs keep the
   experiment id and stay readable; the UI marks an experiment as
   "package missing (records kept)" when no matching package is installed.
5. Keep the SQLite schema and migrations on the backlog for the Tauri core.
   When it arrives, it implements the same backend interface above.

## Consequences

- Persistence works offline in the browser and is covered by unit tests with
  the memory backend (deep copies, ordering, package removal keeps runs).
- IndexedDB persistence has no automated test and no migrations yet; browser
  storage can be cleared by the user or evicted by the browser. Users are told
  to export runs/reports for safekeeping. Listed in `TECHNICAL_DEBT.md`.
- `RunRecord.measurements[].runId` is currently stored empty; the run id lives
  on the record. Fix when the SQLite schema is written.
