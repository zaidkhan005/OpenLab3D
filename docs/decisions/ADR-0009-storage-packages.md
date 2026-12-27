# ADR-0009: Local Storage, Workspace, and Package Format

- Status: Proposed
- Date: 2026-12-23

## Context

User work must remain local and must survive package removal (FR-32). Packages
must be versioned, dependency-resolved, integrity-checked, installable offline,
and quick to verify.

## Options

| Option | Assessment |
| --- | --- |
| SQLite for workspace + `.olpkg` ZIP packages + content-addressed store (proposed) | Embedded, public domain, single file, mature; simple offline install |
| DuckDB as primary store | Analytical but not ideal for transactional record keeping |
| Folder-of-JSON files | Simple, weak transactions, hard for queries |
| Proprietary archive format | No benefit |

## Decision (proposed)

- **Workspace:** SQLite (WAL), append-only measurement table, processed results
  referencing raw ids; migrations with backup.
- **Packages:** `.olpkg` ZIP with `manifest.json` (per-file SHA-256), optional
  Ed25519 signature; types experiment/asset/apparatus/instrument/model/solver/
  dataset/theory/assessment/template.
- **Library:** signed `index.json` (static file or mirror); download with resume;
  verify then atomic install into content-addressed store; `installed.json`
  replaced atomically.
- **Removal:** never touches workspace records; missing packages produce a
  read-only record with an install prompt.
- **DuckDB:** optional later for large analytical datasets (NFR-03).

## Consequences

- Need schema migrations and lockfile logic early (M2).
- Signing key management required for official packages.
- Content-addressed store needs garbage collection only for unreferenced files.

## What would change it

Large imported datasets (millions of rows) make SQLite analysis slow -> add
DuckDB for analysis while keeping SQLite for metadata.
