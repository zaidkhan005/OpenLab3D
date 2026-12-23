# Licence and Integration Policy

Status: proposed. Requirements: CON-04, CON-05, NFR-04. Related:
[licence-audit.md](licence-audit.md), Integration Registry
(`research/integration-registry/`), RISK_REGISTER R-10/R-17/R-20.

## 1. Project licence

- Application code: **MPL-2.0** (existing repository licence).
- Official experiment content and learning material: **proposed** CC BY-SA 4.0
  (keeps derived experiments open). Not decided (OQ-01).
- Official 3D assets: **proposed** CC BY 4.0 unless a third-party licence applies.
  Provenance per asset is mandatory.
- Third-party components keep their own licences; no relicensing.

## 2. Inclusion rules by licence class

| Class | Rule for OpenLab Core distribution |
| --- | --- |
| Permissive (MIT, BSD-2/3, Apache-2.0, ISC, zlib, MPL-2.0, PSF, Artistic-2.0) | May be bundled with licence notices and attribution |
| Weak copyleft (LGPL-2.1/3.0, GPL with linking exception, CeCILL-2.1) | Prefer a separate process (sidecar). If bundled as a library, keep dynamic linking, include licence and relink rights, and do not restrict modification |
| Strong copyleft (GPL-2.0, GPL-3.0) | **Not linked into the core.** Allowed only as a separate optional executable installed on demand, distributed unmodified with its licence and a source offer (or source) for the distributed binaries |
| Network copyleft (AGPL-3.0) | Not used in distributed components; avoid (Ultralytics rejected as default) |
| Non-commercial / research-only (OpenPose) | Rejected |
| No clear licence or proprietary label (NEURON as shipped on PyPI) | Do not ship until the exact terms are verified and recorded |
| Public domain (SQLite, COD data, CC0 PDB) | Usable; keep attribution where requested |

Notes:

- Separate-process use of GPL tools is a widely used interpretation (for example
  Open Babel's own FAQ), but it is not a blanket safe harbour. Keep boundaries
  clear: no linking, no shared address space, no in-process loading, minimal and
  documented interfaces. This is an engineering risk assessment, not legal advice
  (R-20, OQ-12).
- GPL build-time tools (OpenSCAD, SolveSpace, Blender) are used only on build
  machines and are not distributed with the app.
- Blender output (meshes, renders) is not automatically GPL-covered.

## 3. Data and model rules

- Licence is recorded per dataset and per model artifact, not per source.
- Share-alike data (ChEMBL CC BY-SA 3.0) must keep attribution and share
  adaptations under the same licence.
- Model files are pinned by SHA-256, with source URL, licence statement, and notice.
- Model weights from a project with an unclear licence are not distributed.

## 4. Integration Registry workflow

Statuses (in order): `Discovered` -> `Evaluating` -> `Accepted` -> `Integrated`
(also `Rejected`, `Retired`).

- `Discovered`: found in research.
- `Evaluating`: licence and platform checked, evidence recorded.
- `Accepted`: fits the architecture, licence cleared, platform and packaging plan
  exists; not yet proven.
- `Integrated`: working integration with tests and notice handling in the repo.
- `Rejected`: recorded with reason; do not revisit without new evidence.
- `Retired`: was accepted/integrated, now replaced or unsupported.

No tool becomes `Accepted` because it looks promising. Every change updates the
registry (`research/integration-registry/registry.yaml`) and the audit table.

## 5. Notices and source offers

- A generated third-party notices file ships with each installer.
- For each distributed copyleft binary: offer source of the exact version; for
  sidecar packages, include the source or a written offer in the package notice.
- Notices cover bundled WASM, Python packages (their own bundled components,
  for example OpenBLAS in NumPy wheels), and bundled models.

## 6. Audit cadence

- Before every release (M6 and later): SBOM + licence check + notice regeneration.
- On adding any dependency or package: registry entry and notice entry in the same
  change (CI check proposed in test-strategy.md).
