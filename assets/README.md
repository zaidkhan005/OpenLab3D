# assets/

No official binary assets exist yet. In v0.1.0 the apparatus meshes are
procedural Babylon.js primitives generated in `src/scene/LabScene.ts` (ADR-0012)
and are declared visual-only. The ray diagram texture used in the optics scene
is drawn in code.

- Pipeline (planned): [docs/architecture/asset-pipeline.md](../docs/architecture/asset-pipeline.md)
- Manifest format: [docs/specifications/asset-manifest.md](../docs/specifications/asset-manifest.md)
- Fidelity categories: [PROJECT_BIBLE.md](../PROJECT_BIBLE.md)

Finished GLB files and their manifests will be stored in this folder or in an
asset package when the build-time pipeline exists (backlog B-07). Do not add
unvalidated or unlicensed assets here.
