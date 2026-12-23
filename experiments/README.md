# experiments/

The four built-in experiment packages are implemented as typed TypeScript
packages in `src/experiments/` (`shm.ts`, `ohmsLaw.ts`, `titration.ts`,
`optics.ts`, registered in `index.ts`) and are validated and selectable in the
application.

- Package format: [docs/specifications/experiment-package.md](../docs/specifications/experiment-package.md)
  (implemented subset: JSON import/export via the Library tab; `.olpkg` ZIP not yet implemented)
- Validation policy: [docs/scientific-validation/validation-policy.md](../docs/scientific-validation/validation-policy.md)
- Current validation status: [docs/scientific-validation/validation-status.md](../docs/scientific-validation/validation-status.md)
  — all four experiments are `experimental`.
- Recommended release set: [docs/scientific-validation/initial-experiments.md](../docs/scientific-validation/initial-experiments.md)

When standalone package files (`.olpkg` or JSON) are distributed, they belong
in this folder with their validation records; a package must not be added
without a validation record.
