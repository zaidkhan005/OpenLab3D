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

## Browser tests (`tests/browser/`)

Playwright tests run with `npm run test:e2e` (config: `playwright.config.ts`).
They start the Vite dev server and use headless Chromium with software WebGL2.
Install the browser once with `npx playwright install chromium` (CI uses
`npx playwright install --with-deps chromium`).

| File | Tests | Flow |
| --- | --- | --- |
| `settings.spec.ts` | 2 | Text size, high contrast, reduced motion; stored settings; persistence after reload |
| `packages.spec.ts` | 3 | `.olpkg` export, tampered package rejected, valid package installs / runs / survives reload / removal keeps the saved run |
| `gamepad.spec.ts` | 3 | Synthetic standard gamepad: status, stick moves the view, enable toggle, discrete buttons raise no errors |
| `helpers.ts` | – | Shared helpers (fake gamepad, error collector, tabs) |

Results and limits: [docs/testing/test-report.md](../docs/testing/test-report.md) §9.
The browser suite is Chromium-only and uses synthetic input; no physical
gamepad and no target hardware were tested.

No fixture recordings are stored in the repository; fixtures must come from
consenting team members, stay local, and never be uploaded.
