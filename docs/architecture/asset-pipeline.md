# Asset Pipeline

Status: proposed (ADR-0010). Requirements: FR-05, SR-05, OFF-02. Research:
[asset-tools.md](../../research/technology-comparisons/asset-tools.md).

## 1. Principles

- Official assets are centrally generated, dimensionally and scientifically
  validated, and published through OpenLab Library.
- Authoring tools run only on build machines. The application ships finished
  runtime assets only (GLB + manifest + thumbnails/previews).
- Scientific meaning lives in the manifest and experiment package, not in the mesh.
- AI-generated geometry never becomes official without human review, dimension
  checks, and scientific validation.
- Every asset records provenance, licence, source script/version, and validation
  status.

## 2. Pipeline stages

```
1. Specification     asset spec: dimensions, tolerances, graduations, material, controls, fidelity classes,
                     physical properties (mass, IOR, stiffness, capacity), validation requirements
2. Generation        scripted parametric models (source-controlled) -> mesh
                     - dimensioned apparatus: Replicad (OCCT) or JSCAD/Manifold candidates
                     - molecules: RDKit (SMILES/SDF) -> 3D conformer -> mesh
                     - refinement (optional): Blender headless for UV/materials
3. Export            GLB (glTF 2.0, metres, +Y up), optional STEP source, preview PNG
4. Geometry checks   bounding dimensions vs spec, watertightness, triangle budget, scale/units check,
                     collision proxy shapes
5. Manifest          asset.json: fields in docs/specifications/asset-manifest.md, SHA-256 of files
6. Scientific check  F2/F3 behaviour tests where declared (see §4)
7. Review            human reviewer approval; licence and provenance verified
8. Publish           asset package to Library; validation record attached
```

## 3. Asset classes

| Class | Examples | Typical content |
| --- | --- | --- |
| Apparatus | beaker, burette, pipette, flask, lens, mirror, spring, masses, circuit components | geometry + graduations + physical properties + control parts |
| Instrument | microscope, multimeter, stopwatch, photogate, thermometer | apparatus + instrument definition (measurement model) |
| Environment | bench, fume cupboard, shelving, room shell, lights | visual/environment, collision |
| Molecule | water, organic structures, biomolecules | geometry (ball-and-stick/space-filling variants), chemistry metadata |
| Sample/material | soil, reagent bottle labels, specimens | visual + declared properties |

## 4. Fidelity validation

- **F1 Visual:** automated check that measured dimensions in the exported mesh
  equal the spec within tolerance (for example burette length 800 mm ± 1 mm,
  graduations at declared spacing and numbered correctly). Visual review.
- **F2 Physical:** collision shapes approximate the real object; joints and control
  parts have correct axes and limits (stopcock rotation range, hinge axis); mass
  properties from material/capacity. Behaviour tests in the physics sandbox (gears
  mesh, hinge rotates, spring stiffness).
- **F3 Scientific:** required only where the asset is part of a measured process
  (for example burette graduation accuracy, lens focal length, optical transmission
  of a filter). Validated through the experiment's validation plan.

No asset declares F3 without a validation record.

## 5. Graduated glassware rules

Graduations are not decoration. For graduated glassware the spec includes:
capacity, scale range, graduation increment, numbering direction, meniscus
reference (bottom of meniscus), tolerance class, and bore diameter. The graduation
geometry/texture is generated from those values. The instrument model uses the same
values for reading resolution and uncertainty.

## 6. Parameters and control parts

Assets declare named parts that the interaction system can operate:

```
parts: {
  "stopcock": { type: "revolute", axis: [0,0,1], minDeg: 0, maxDeg: 90, output: "flowOpening" },
  "focusWheel": { type: "revolute", axis: [1,0,0], minDeg: -720, maxDeg: 720, output: "focus" }
}
```

These names are the contract with the experiment model (stopcock angle ->
`flowOpening` -> flow model).

## 7. Storage and naming

- Content-addressed files: `sha256/<first2>/<hash>.glb` in the asset cache.
- Asset id: reverse-DNS style, for example `org.openlab3d.assets.burette-50ml-classA`.
- Version: semantic versioning. Breaking geometry/part-name changes bump major.
- LODs and collision proxies are optional files listed in the manifest.

## 8. Out of scope for the first release

- User-generated assets (FR-47).
- Automatic AI asset generation.
- Real-time CAD editing in the application.

## 9. Open items

- M1-06 spike chooses the primary scripted CAD tool among Replicad, JSCAD, Manifold
  for the reference asset (graduated burette with stopcock).
- Triangle budgets per asset class are not fixed; decide after the M1-01 graphics
  probe with a reference scene.
