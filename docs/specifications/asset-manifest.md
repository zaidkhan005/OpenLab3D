# Specification: Asset Manifest (v0.1 draft)

Status: draft. Parent: [asset-pipeline.md](../architecture/asset-pipeline.md).

Every official asset package contains `asset.json` plus the files it lists.

## 1. Fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `schemaVersion` | string | yes | `"0.1"` |
| `id` | string | yes | `org.openlab3d.assets.<name>` |
| `version` | semver | yes | |
| `name` | object | yes | localised |
| `category` | enum | yes | `apparatus`, `instrument`, `environment`, `molecule`, `sample`, `component` |
| `licence` | string | yes | SPDX or LicenseRef |
| `provenance` | object | yes | `{ createdBy, tool, toolVersion, sourceScript, sourceRepoCommit, sourceData? }` |
| `dimensions` | object | yes | `{ boundingBox: {x,y,z}, units: "m", nominal: { ...declared dimensions... }, tolerance: {...} }` |
| `units` | string | yes | `"m"` (runtime GLB in metres) |
| `materials` | array | yes | `{ name, type: "pbr", baseColor, metallic, roughness, transmission?, ior?, opacity? }` |
| `geometry` | object | yes | `{ files: [{ path, sha256, bytes, format: "glb" }], triangles, vertices, lods?, collisionProxies: [{ path, type: "convex"|"box"|"trimesh" }] }` |
| `graduations` | object | no | `{ capacity, unit, increment, range: [min,max], numbered, meniscusReference, toleranceClass }` |
| `parts` | object | no | operable parts: `{ name: { type: "revolute"|"prismatic"|"button", axis, min, max, unit, outputParameter } }` |
| `physical` | object | no | `{ massKg, centerOfMass?, inertia?, graspable: { minAperture, maxAperture, region }, stiffness?, optical?: { focalLength?, ior?, aperture? }, electrical?: {...} }` |
| `fidelity` | object | yes | `{ visual: { required, evidence }, physical: { required, evidence }, scientific: { required, evidence } }` |
| `validation` | object | conditional | `{ status: "draft"|"validated"|"rejected", recordPath, validatedAgainst }` |
| `compatibility` | object | yes | `{ appVersionRange, platforms, engineVersion? }` |
| `thumbnail` | string | no | preview PNG path |
| `tags` | string[] | no | |

## 2. Fidelity declarations

Example:

```json
"fidelity": {
  "visual": { "required": true, "evidence": "dimension check record: length 0.800 m +/- 0.001 m; 50 graduations at 0.001 m spacing" },
  "physical": { "required": true, "evidence": "collision proxy + stopcock joint axis/limits tested in physics sandbox run #12" },
  "scientific": { "required": true, "evidence": "validation/graduation-accuracy.md: reading error within Class A tolerance (see experiment validation record)" }
}
```

Rules:

- `scientific.required` true needs `validation.status: validated` before release.
- Evidence strings reference validation records; they are not free-form claims.

## 3. Units and coordinates

- GLB: glTF 2.0 conventions, metres, +Y up, right-handed.
- Origin and forward axis convention per category documented in the asset README.
- Nominal dimensions are the physical object's real dimensions, not the render size.

## 4. Versioning

- Major: geometry changes that alter dimensions, part names, or physics.
- Minor: added parts, LODs, materials.
- Patch: mesh/UV/material corrections without dimensional change; validation
  evidence must remain valid or be re-run.
