# Specification: Experiment Package Format (v0.1 draft)

Status: draft. Expected to change until the M1-08 round-trip test. Parent:
[storage-and-library.md](../architecture/storage-and-library.md). Requirements:
FR-34, FR-35, FR-36, SR-01..SR-06.

An experiment package (type `experiment`) describes one experiment completely. It
must not depend on undocumented application state.

## 1. Directory layout inside `.olpkg`

```
manifest.json            package manifest (id, version, type, licence, dependencies, integrity)
experiment.json          experiment definition (this spec)
theory.md                theory and learning material
procedure.md             step-by-step procedure (also structured steps in experiment.json)
assessment.json          questions, rubric, viva prompts (optional file)
validation/
  validation-record.json validation cases, results, tolerances, limitations
  references.md          sources
assets/                  package-local small assets (large assets are asset packages)
analysis/                analysis definitions (optional)
i18n/                    translations (optional)
```

Large 3D assets and instruments are normally separate packages referenced in
dependencies, not embedded.

## 2. `experiment.json` fields

### 2.1 Identity and classification

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `schemaVersion` | string | yes | `"0.1"` |
| `id` | string | yes | e.g. `org.openlab3d.experiments.chemistry.acid-base-titration` |
| `name` | object | yes | localised titles: `{ "en": "..." }` |
| `version` | semver | yes | content version |
| `discipline` | string[] | yes | e.g. `["chemistry"]` |
| `category` | enum | yes | `prescribed`, `common`, `recommended`, `advanced`, `research` |
| `academicLevels` | string[] | yes | `high-school`, `undergraduate`, `postgraduate`, `research` |
| `curriculumMappings` | array | no | `{ system, institution, course, code, note }` – never assume one curriculum |
| `estimatedDurationMinutes` | number | no | approximate |
| `licence` | string | yes | SPDX id or `LicenseRef-...` for content |
| `authors` | string[] | yes | |
| `language` | string[] | yes | available languages |

### 2.2 Learning design

| Field | Notes |
| --- | --- |
| `learningObjectives` | list of measurable objectives |
| `prerequisites` | concepts, skills, and other experiment ids |
| `theory` | `theory.md` path + key equations list with symbols and units |
| `procedure` | ordered structured steps: `{ id, title, text, requiredActions, expectedObservations }` |
| `assessment` | reference to assessment file; question types: conceptual, calculation, viva, practical |

### 2.3 Apparatus, instruments, assets, solvers

| Field | Notes |
| --- | --- |
| `apparatus` | list of `{ instanceId, assetRef, placement, initialParameters, parts }` |
| `instruments` | list of `{ instanceId, instrumentRef (package id+version), measurementModelRef, schedule }` |
| `assets` | required asset package ids (also listed in dependencies) |
| `solverDependencies` | `{ id, versionRange, tier: "core"|"python"|"sidecar", required }` |
| `models` | model references: Tier 0 module ids or sidecar solver names used by this experiment |

### 2.4 Scientific definition

| Field | Notes |
| --- | --- |
| `governingEquations` | list: `{ id, name, expression (plain text/LaTeX), variables, assumptions }` |
| `assumptions` | explicit model simplifications |
| `units` | quantity -> unit declaration; internal SI |
| `initialConditions` | parameter names and values with units |
| `boundaryConditions` | as applicable |
| `parameters` | user-changeable parameters, ranges, defaults, units |
| `measurementModel` | how instrument readings are produced: response/calibration/noise references, uncertainty budget |
| `stateModel` | what the orchestrator stores as scientific state |
| `events` | scheduled/conditional events for the run |
| `analysis` | analysis steps: `{ id, type: "fit"|"regression"|"statistics"|"propagation"|"unit", model, inputs, outputs }` |
| `datasets` | references to dataset packages (ids + versions) |
| `simulation` | `{ dtDefault, maxSimSeconds, accelerable, seedPolicy }` |

### 2.5 Validation, compatibility, references

| Field | Notes |
| --- | --- |
| `compatibility` | `{ appVersionRange, platforms: ["windows-x64","macos-arm64","macos-x64?"], packagesCompatible }` |
| `validationRef` | path to `validation/validation-record.json` (required for release; optional during development with status `experimental`) |
| `validationStatus` | `experimental` | `validated` | `deprecated` |
| `licence` | required |
| `references` | list of sources (title, authors, year, identifier/URL) |
| `changelog` | per-version summary of scientific or content changes |

## 3. Scientific status rules

- An experiment without a validation record cannot have `validationStatus: validated`.
- The validation record must state the software/solver versions it was validated
  against; when those versions change beyond the declared tolerance, status returns
  to `experimental` until re-validated.
- `assumptions` and `limitations` are shown in the experiment UI and report.

## 4. Example (excerpt)

```json
{
  "schemaVersion": "0.1",
  "id": "org.openlab3d.experiments.physics.simple-harmonic-motion",
  "name": { "en": "Simple Harmonic Motion: Mass on a Spring" },
  "version": "0.1.0",
  "discipline": ["physics"],
  "category": "common",
  "academicLevels": ["high-school", "undergraduate"],
  "licence": "CC-BY-SA-4.0",
  "governingEquations": [
    { "id": "shm1", "name": "Equation of motion",
      "expression": "m * x'' + c * x' + k * x = 0",
      "variables": { "m": "mass [kg]", "c": "damping [N s/m]", "k": "stiffness [N/m]", "x": "displacement [m]" },
      "assumptions": ["Hookean spring", "viscous damping proportional to velocity"] },
    { "id": "shm2", "name": "Undamped angular frequency",
      "expression": "omega0 = sqrt(k / m)", "assumptions": ["c = 0"] }
  ],
  "solverDependencies": [
    { "id": "core.ode.rk4", "versionRange": ">=1.0.0 <2.0.0", "tier": "core" }
  ],
  "measurementModel": { "instruments": ["org.openlab3d.instruments.stopwatch", "org.openlab3d.instruments.ruler"] },
  "simulation": { "dtDefault": 0.001, "maxSimSeconds": 120, "seedPolicy": "recorded" },
  "validationStatus": "experimental"
}
```

## 5. Extension policy

- Unknown fields are preserved and ignored (forward compatible reading) but
  schema validation reports them.
- Breaking changes to the schema bump `schemaVersion` (minor for additive, major
  for breaking).
- Model and solver identifiers are stable; versions ranges follow SemVer ranges.
