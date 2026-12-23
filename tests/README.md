# tests/

Vitest test suite (run with `npm test`, or `npx vitest run` for one pass).

| File | Area |
| --- | --- |
| `solvers.test.ts` | SHM, circuit, optics, titration solvers vs analytic values |
| `measurement.test.ts` | Quantisation, resolution, seeded noise, uncertainty budget, catalogue |
| `orchestrator.test.ts` | Fixed-step clock, frame-rate independence, events, snapshots, reset |
| `stats.test.ts` | Statistics, OLS fit, propagation, equivalence estimate |
| `interaction.test.ts` | Interaction state machine, locomotion, grasp constraint, null tracking |
| `storage.test.ts` | Workspace store, exports, report HTML, graph SVG |
| `experiments.test.ts` | Package validation, round trip, analyses |
| `markdown.test.ts` | Markdown rendering and escaping |
| `olpkg.test.ts` | ZIP container, CRC32/SHA-256, `.olpkg` manifest and integrity checks, version ranges, package bodies and uninstall |
| `gamepad.test.ts` | Standard gamepad mapping, dead zone, button edges, navigator polling |
| `validation.test.ts` | Scientific reference cases (14) for the four experiments |

Results and gaps: [docs/testing/test-report.md](../docs/testing/test-report.md),
[docs/scientific-validation/validation-status.md](../docs/scientific-validation/validation-status.md).

Not in this folder yet: browser smoke tests (see backlog B-04). No fixture
recordings are stored in the repository; fixtures must come from consenting
team members, stay local, and never be uploaded.
