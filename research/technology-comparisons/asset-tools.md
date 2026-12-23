# Technology Comparison: Asset Tools, Formats, and Data Sources

Research date: 2026-12-23. Desk research only. No tool was installed or tested.

## 1. Asset strategy

Official assets are centrally generated and scientifically verified (PROJECT_BIBLE
§7). Authoring tools run at **build time only** (Node CLI or desktop tools on a
build machine); OpenLab Core ships no CAD tool. GPL tools used at build time as
separate processes do not become runtime dependencies.

## 2. Authoring and geometry tools

| Tool | Licence (verified) | Headless / CLI | Platform | JS/WASM | Fit for OpenLab | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **Replicad** | MIT | Node CLI: STL, STEP, JSON, SVG | Node on build machine; underlying OCCT WASM | Yes (OCCT WASM) | CAD-like scripted parts (burette body, holders, lenses) with real dimensions and STEP export | Evaluating (candidate) |
| **JSCAD** | MIT | Node CLI, server-side computation | Node | Yes | Simple parametric solids and assemblies; primitives, booleans | Evaluating (candidate) |
| **Manifold** | Apache-2.0 | ManifoldCAD Node CLI -> GLB/3MF | Node | Yes (WASM) | Robust mesh booleans; good for generating finished meshes | Evaluating (candidate) |
| OpenSCAD | GPL-2.0 | Command-line export | Windows, macOS (Apple Silicon stable availability not verified) | No | Mature script CAD; GPL build tool | Build-time optional (Discovered) |
| SolveSpace | GPL-3.0 | CLI-only build possible (ENABLE_GUI=OFF) | Win/Linux/Mac; arm64 not verified | No | Parametric CAD with constraints | Build-time optional (Discovered) |
| Open CASCADE (OCCT) | LGPL-2.1 with exception | Library; needs own program | Windows x64, macOS x64/arm64 | via Replicad | Exact B-rep kernel; STEP | Dependency of candidate, not direct tool |
| Gmsh | GPL-2.0-or-later with linking exception | CLI, scripting | Windows, macOS Intel/ARM | No | Meshing (FEM), also geometry | Build-time / Tier 2 sidecar (Evaluating) |
| RDKit | BSD-3-Clause | Python/C++/JS | Wheels via conda; artifacts to verify | Partly | 3D conformers, structures from SMILES; not a general mesh exporter | Evaluating (candidate) |
| Blender | GPL-3.0-or-later | Headless `--background` scripting | Win/macOS | No | Visual refinement, UV, materials, GLB export; **output is not automatically GPL** (Blender FAQ) | Optional authoring tool (Discovered) |

**Proposed pipeline (ADR-0010, to be proven in M1-06):** scripted CAD in Node
(Replicad for dimensioned parts, or JSCAD/Manifold) -> mesh -> GLB, with RDKit for
molecules -> GLB. Blender only when hand refinement is needed. Every asset gets an
`asset.json` manifest and a validation record.

## 3. Formats

| Format | Role | Notes (verified) |
| --- | --- | --- |
| **glTF 2.0 / GLB** | Runtime finished asset | ISO/IEC 12113:2022; right-handed, +Y up, units metres, radians; extensions: KHR_draco_mesh_compression, KHR_mesh_quantization, KHR_lights_punctual, material extensions. Babylon.js and Three.js load these (Draco needs decoder setup) |
| **STEP** | Source/CAD exchange | ISO 10303-21 clear-text encoding; kept with provenance for dimension checks |
| **OBJ / STL** | Interchange only | Geometry only; not for scientific metadata |
| **PDB** | Legacy macromolecular | Prefer PDBx/mmCIF for archive work (wwPDB); PDB still useful for small inputs |
| **mmCIF** | Macromolecular archive format | wwPDB standard |
| **SDF/MOL, MOL2** | Small-molecule connection tables | Chemistry input/output with RDKit |

**Rule:** scientific meaning is never forced into the mesh format. GLB carries
geometry and appearance; dimensions, units, materials, provenance, licence,
validation status, compatibility, and version live in the asset manifest.

## 4. Manifest fields (proposed)

See docs/specifications/asset-manifest.md. Required: id, version, name, category,
dimensions with units, geometry summary (triangles, bounds, collision shapes),
materials, fidelity declarations (F1/F2/F3) and their evidence, source tools and
scripts, provenance, licence, validation status, compatibility (engine/app
version), SHA-256 of files.

## 5. Data sources and licences

| Source | Licence / terms | Can OpenLab redistribute derived data? |
| --- | --- | --- |
| RCSB PDB | CC0 1.0 for archive and API data; attribution encouraged | Yes (CC0) |
| PubChem | Free to use but licensing varies by contributing source; bulk download terms to review | Check per dataset; do not assume public domain |
| ChEMBL | CC BY-SA 3.0; some calculated properties have extra cautions | Yes with attribution and share-alike of adaptations |
| Cambridge Structural Database | Licensed access; redistribution of CIFs not permitted | **No** – do not bundle |
| Crystallography Open Database | Public domain (per COD) | Yes |

## 6. What would change the recommendation

- M1-06 spike shows Replicad/OCCT WASM cannot produce clean, watertight GLB for
  the reference apparatus (for example a graduated burette with a stopcock) with
  acceptable effort -> switch to OpenSCAD or SolveSpace at build time.
- Need for high-quality UV/materials beyond procedural output -> add an optional
  Blender step (still build time).

## Sources

- JSCAD: https://github.com/jscad/OpenJSCAD.org ; CLI: https://github.com/jscad/OpenJSCAD.org/blob/master/packages/cli/README.md
- Manifold: https://github.com/elalish/manifold ; ManifoldCAD CLI: https://github.com/elalish/manifold/blob/master/bindings/wasm/manifold-cad/README.md
- Replicad: https://github.com/sgenoud/replicad ; CLI: https://github.com/sgenoud/replicad/blob/main/packages/replicad-cli/README.md
- OpenSCAD: https://openscad.org/about.html , https://openscad.org/downloads.html
- SolveSpace: https://github.com/solvespace/solvespace , https://solvespace.com/download.pl
- OCCT licence: https://www.occt3d.com/dev/doc/overview/html/occt_public_license.html
- Gmsh: https://www.gmsh.info/ , https://gmsh.info/LICENSE.txt
- RDKit: https://github.com/rdkit/rdkit/blob/master/license.txt , https://www.rdkit.org/docs/GettingStartedInPython.html
- Blender licence/FAQ: https://www.blender.org/support/faq , https://docs.blender.org/manual/en/latest/getting_started/about/license.html
- glTF ISO: https://www.iso.org/standard/83990.html ; spec: https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html ; extensions: https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md
- Babylon glTF: https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF ; Three loader: https://threejs.org/docs/pages/GLTFLoader
- wwPDB formats: https://www.wwpdb.org/documentation/file-formats-and-the-pdb ; mmCIF FAQ: https://mmcif.wwpdb.org/docs/faqs/pdbx-mmcif-faq-general.html
- RCSB usage: https://www.rcsb.org/pages/usage-policy ; PubChem downloads: https://pubchem.ncbi.nlm.nih.gov/docs/downloads
- ChEMBL FAQ: https://chembl.gitbook.io/chembl-interface-documentation/frequently-asked-questions/general-questions
- CCDC redistribution: https://support.ccdc.cam.ac.uk/support/solutions/articles/103000339607-can-i-redistribute-data-from-the-csd- ; COD: https://www.crystallography.net/cod/index.php
