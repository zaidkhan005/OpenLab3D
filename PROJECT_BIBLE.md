# Project Bible

This file is the reference for what OpenLab 3D is, what it must do, and how the
team makes decisions. Detailed requirements are in [REQUIREMENTS.md](REQUIREMENTS.md).
Architecture is in [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Vision

OpenLab 3D is a virtual laboratory that feels like operating a real laboratory.

Users enter a 3D scientific environment in first person. They use their hands
to reach, hold, and operate realistic apparatus and working instruments. They run
guided and independent experiments, observe phenomena, collect measurements with
realistic uncertainty, analyse data, and write reports. The platform serves high
school, undergraduate, postgraduate, educator, and independent learners, with
support for research-oriented extension.

## 2. Central principle

**Scientific functionality comes before visual spectacle.**

- A simulation with wrong science is a failure, however good it looks.
- A simple-looking simulation with correct science is more valuable.
- The long-term goal is both: correct science and high-quality visuals.

## 3. Product structure

| Component | Role | State in this phase |
| --- | --- | --- |
| **OpenLab Core** | Desktop application: UI, 3D rendering, first-person navigation, head/hand/body interaction, simulation orchestration, solver integration, virtual instruments, experiment execution, measurement, analysis, graphs, reports, projects, settings, accessibility, content management | Specified only |
| **OpenLab Library** | Optional online repository of experiments, assets, apparatus, instruments, models, solvers/modules, datasets, theory, assessment, templates. Selective download, versioning, dependency resolution, integrity checks, compatibility, install/remove/update, pause/resume, offline install | Specified only |
| **OpenLab Workspace** | Local project environment: projects, experiments, observations, measurements, results, graphs, reports, imported data, user content, settings. Local by default | Specified only |

## 4. Platforms and distribution

- Initial platforms: **Windows 10/11**, **macOS Apple Silicon**; **macOS Intel**
  if technically practical (CON-02).
- Not initially targeted: Linux, Android, iOS, tablets, ChromeOS. The design must
  not prevent future expansion.
- Requirements: free, open source, offline-first, locally executable, no mandatory
  account, no paid API, no mandatory cloud service.
- The internet is optional and used only to fetch optional content, updates, and
  libraries. Installed experiments keep working offline.
- Reference machine: **MacBook Air M2, 8 GB RAM**. This is a hard performance
  constraint, not a reason to cut required scientific capability.

## 5. Scientific scope

Initial disciplines (must be architecturally supported):

Chemistry, physics, biology, biotechnology, mathematics, materials science,
environmental science, mechanical, electrical, civil, aerospace, robotics,
biomedical, and computer science.

Future disciplines that need a clear extension path: astronomy, geology,
geophysics, oceanography, neuroscience, microbiology, medicine, pharmacology,
nanotechnology, food science, energy science, computational science.

Academic levels: high school, undergraduate, postgraduate, advanced/research.

Curriculum mapping must be configurable per education system or institution. No
single curriculum is "the universal curriculum". Experiments are labelled:
prescribed, common, recommended, advanced, or research.

## 6. Three fidelity categories

Every object, instrument, and experiment must declare which fidelity categories
apply and how each is verified.

| Category | Meaning | Example test |
| --- | --- | --- |
| **F1 Visual fidelity** | Shape, proportions, dimensions, materials, graduations are realistic enough for the task | Burette outer diameter, length, bore, and graduation spacing match the declared specification |
| **F2 Physical fidelity** | Object behaves correctly under interaction and the general physics layer | Gears mesh without slip; a hinge rotates on its axis; a spring obeys its stiffness law; objects do not pass through each other |
| **F3 Scientific fidelity** | Values produced by instruments and the model match the relevant scientific theory within a declared tolerance | Titration curve matches an independent equilibrium calculation; measured period matches the analytical model within stated uncertainty |

High polygon count is not a fidelity guarantee. For each object and experiment the
fidelity declaration is part of the asset manifest or experiment package. A
decorative object may claim F1 only. No object may claim F3 without a validation
record.

## 7. Asset creation strategy

Official assets are **centrally generated and scientifically verified**.

1. The team creates or obtains assets.
2. Models are built with suitable tools (parametric/scripted CAD, molecular toolkits).
3. Geometry and dimensions are validated against declared specifications.
4. Scientific function is validated.
5. Provenance and licence are recorded.
6. Approved assets are published through OpenLab Library.

Build-time tools (for example OpenSCAD, SolveSpace, Gmsh, Blender, RDKit) are not
runtime dependencies of OpenLab Core. AI may assist internal development, but
AI-generated geometry never qualifies automatically as an official asset: every
official asset needs review and validation. User-generated assets are a possible
future feature, not part of the first release.

## 8. Interaction principles

1. **First-person, ordinary webcam.** No VR headset or special sensor is required.
2. **Modular tracking.** Head, hand, and locomotion are independent controllers
   behind one interaction architecture.
3. **Looking is not selecting.** Inspect an object without activating it. Look,
   select, grab, manipulate, and release are separate states.
4. **Natural hands.** Grasp is a stable constraint built from noisy landmarks, not
   a rigid glue between object and raw tracking coordinates.
5. **Finger-trigger locomotion.** Continuous index-finger flexion acts as an
   analogue speed trigger (release = stop, full flexion = maximum configured
   speed). Hand selection is configurable.
6. **Standing and seated profiles are both first-class.** Neither is an
   "accessibility mode". Both can reach every experiment, instrument, operation,
   and analysis function. Seated users do not lean, walk, or turn their body to
   steer.
7. **Separation of movement and view.** Locomotion direction and head view
   direction are independent, so looking around never changes travel direction.
8. **Always-available alternatives.** Keyboard and mouse controls cover all
   functions when tracking is off or unsuitable. Gamepad support is a proposed
   addition.
9. **Local tracking only.** Webcam processing is local. No footage is stored by
   default or transmitted. Tracking status is visible and the camera can be
   disabled.

## 9. Evidence and honesty rules (summary)

- Never fabricate research, citations, benchmarks, validation, or compatibility.
- Label Verified, Research finding, Assumption, Pending validation.
- Targets are never presented as measured results.
- A tool enters the Integration Registry as `Discovered` or `Evaluating`; it becomes
  `Accepted` only after evidence, and `Integrated` only after working integration.
- A webcam gives head orientation and landmark-based approximations. It does not
  give true, accurate 6-DoF room tracking. The project does not claim it does.

Full engineering rules: [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md).

## 10. What this foundation phase decided and did not decide

**Proposed for review (not final):** Tauri 2 desktop shell, React/TypeScript
frontend, Babylon.js rendering with WebGL2 baseline, modular coordinated webcam
tracking with MediaPipe Tasks Vision as the leading candidate, tiered solver
architecture with an optional local Python sidecar, structured experiment
packages, SQLite local storage, and a build-time asset pipeline. See
[DECISIONS.md](DECISIONS.md).

**Not decided:** the final tracking stack (requires benchmark evidence), final
locomotion mapping details (requires prototypes), the physics engine for
interaction (Havok vs Rapier prototype), which domain solvers ship in which tier,
content licensing, and the first-release experiment set (recommendation only).

**Deliberately not done:** no application code, no solver integration, no
application prototypes, no benchmark measurements, no scientific validation.
