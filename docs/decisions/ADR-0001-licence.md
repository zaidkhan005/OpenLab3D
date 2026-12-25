# ADR-0001: Project and Content Licensing

- Status: **Accepted** (code licence was already Confirmed by the existing
  repository; content and asset licences accepted by the owner's grant of full
  decision authority on 2026-12-23)
- Date: 2026-12-23

## Context

The repository already contains `LICENSE` = MPL-2.0 and a single commit. The
project must be free and open source, allow third-party experiments/assets, and
respect third-party licences when bundling tools (some GPL/LGPL).

## Decision (accepted 2026-12-23)

1. Application code stays under **MPL-2.0** (file-level copyleft; compatible with
   GPL/LGPL works as a larger work under §3.3).
2. Official experiment definitions and educational content: **CC BY-SA 4.0**.
3. Official 3D assets: **CC BY 4.0** unless a third-party licence applies;
   provenance and licence are mandatory per asset.
4. Third-party components keep their own licences; GPL/LGPL sidecars follow
   `docs/licensing/licence-policy.md`.

## Consequences

- Users can build on experiments; derived experiments stay open (share-alike).
- Content licences must be shown in the Library UI and manifests.
- OQ-01 is closed. Exported `.olpkg` manifests carry `CC-BY-SA-4.0`, and the
  licence is recorded in installed-package records and shown in the Library.
  Third-party packages keep their own licence field.

## Alternatives

- All MIT: simpler, but weaker protection for open experiments.
- Code GPL-3.0: would prevent bundling with some non-GPL-compatible parts and is
  stronger than needed; would require changing the existing LICENSE.
- No licence for content (all rights reserved): blocks third-party reuse.

## What would change it

Owner chooses a different content licence (for example CC BY 4.0 or CC0 for
assets, or CC BY-NC for non-commercial content).
