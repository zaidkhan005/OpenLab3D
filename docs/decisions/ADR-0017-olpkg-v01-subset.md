# ADR-0017: `.olpkg` v0.1 subset — stored ZIP, SHA-256 file records, persistent local import, no signatures

Status: **Accepted (implementation decision, 2026-12-23)**.

## Context

The package specification (`docs/specifications/library-package.md`) describes a
ZIP `.olpkg` with `manifest.json`, content files, SHA-256 per file, optional
Ed25519 signature, compatibility range, a signed library index and download
flow. Only the offline part can be built and verified now: there is no signing
key, no hosting decision (OQ-10) and no server.

Importing a package used to last for one session only (TD-27). That breaks
FR-32: a saved run whose package was imported could not be reopened after a
reload.

## Decision

Implement the offline subset of the package format and install flow:

1. `src/library/olpkg.ts` writes a deterministic ZIP (stored entries, fixed
   timestamps, manifest first) with `manifest.json` and
   `content/experiment.json`. It reads stored and DEFLATE entries, rejects
   encrypted or ZIP64 archives, checks CRC32 per entry, and checks every
   manifest file for byte size and SHA-256. Missing files, extra files and
   hash mismatches reject the package with a plain message.
2. `manifest.json` follows the v0.1 schema: `schemaVersion`, `id`, `type`,
   `version`, `name`, `licence`, `compatibility.appVersionRange`,
   `compatibility.platforms`, `dependencies`, `files`. Export uses licence
   **CC-BY-SA-4.0** and range **>=0.1.0 <0.3.0**.
3. Import checks: manifest fields, integrity, app version range (simple
   comparator list, `*` allowed), package validation, experiment id/version
   match with the manifest, and solver availability. Only `experiment`
   packages are installed; other types are rejected with a clear message.
4. Imported packages are stored on the device: a `packageBodies` object store
   (IndexedDB version 2) holds the package document, and the installed record
   records source, version and licence. Imported packages survive a reload and
   appear in the experiment selector as "(imported)".
5. Remove deletes the installed record and the stored body only. Saved runs
   stay and show "package missing (records kept)" until the package is
   installed again.
6. Plain JSON package files are still accepted for compatibility, with a
   warning that they carry no manifest or integrity record.

Not implemented, listed in `TECHNICAL_DEBT.md`: Ed25519 signatures, library
index and downloads, update/version resolution, `verifyInstalled`, asset or
solver package types, and signature checks of any kind. Integrity is checked;
the publisher is not authenticated. The UI says so.

## Consequences

- Users can export an experiment package and install it on another device
  offline; tampering is detected.
- Imported packages persist, so records can be reopened (FR-32 stronger).
- A hostile package could still carry a valid manifest with its own hashes;
  users must trust the source until signing exists.
