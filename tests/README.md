# tests/

Vitest test suite (run with `npm test`, or `npx vitest run` for one pass).

| File | Area |
| --- | --- |
| `solvers.test.ts` | SHM, circuit, optics, titration solvers vs analytic values |
| `measurement.test.ts` | Quantisation, resolution, seeded noise, uncertainty budget, catalogue |
| `orchestrator.test.ts` | Fixed-step clock, frame-rate independence, events, snapshots, reset |
| `stats.test.ts` | Statistics, OLS fit, propagation, equivalence estimate |
| `interaction.test.ts` | Interaction state machine, locomotion, grasp constraint, null tracking |
| `storage.test.ts` | Workspace store (memory backend), run id stamping, exports, report HTML, graph SVG |
| `indexeddb.test.ts` | IndexedDB backend via `fake-indexeddb`: store creation, persistence across connections, uninstall, v1→v2 migration |
| `experiments.test.ts` | Package validation, round trip, analyses |
| `markdown.test.ts` | Markdown rendering and escaping |
| `olpkg.test.ts` | ZIP container, CRC32/SHA-256, `.olpkg` manifest and integrity checks, version ranges, package bodies and uninstall |
| `gamepad.test.ts` | Standard gamepad mapping, dead zone, button edges, navigator polling |
| `validation.test.ts` | Scientific reference cases (14) for the four experiments |

Results and gaps: [docs/testing/test-report.md](../docs/testing/test-report.md),
[docs/scientific-validation/validation-status.md](../docs/scientific-validation/validation-status.md).

## Browser tests (`tests/browser/`)

Playwright tests run with `npm run test:e2e` (config: `playwright.config.ts`).
They build the production bundle, serve `dist/` with `vite preview` on port
5173 and run the tests in three browser engines, one after another at
1440×900:

| Project | Browser mode | WebGL2 in use |
| --- | --- | --- |
| `chromium` | headless | SwiftShader (software) |
| `firefox` | headed (needs a display) | Mesa llvmpipe (software) |
| `webkit` | headless (WPE MiniBrowser) | software EGL |

Install the browsers once with `npx playwright install chromium firefox webkit`
(CI uses `npx playwright install --with-deps chromium firefox webkit`).
Headless Firefox on Linux renders no WebGL, so its project runs headed; on a
Linux machine without a display run the suite under a virtual display:
`xvfb-run -a npm run test:e2e` (CI does this).

| File | Tests | Flow |
| --- | --- | --- |
| `settings.spec.ts` | 2 | Text size, high contrast, reduced motion; stored settings; persistence after reload |
| `packages.spec.ts` | 3 | `.olpkg` export, tampered package rejected, valid package installs / runs / survives reload / removal keeps the saved run |
| `gamepad.spec.ts` | 3 | Synthetic standard gamepad: status, stick moves the view, enable toggle, discrete buttons raise no errors |
| `selection.spec.ts` | 1 | Real mouse click on the SHM mass selects it (ray picking); `G` grabs and releases; clicking empty bench space deselects |
| `reporting.spec.ts` | 1 | PDF report, PNG graph and measurements CSV import from the Data and Report tabs |
| `viewport.spec.ts` | 1 | Every tab and Start/Pause at 1024×768 and 1920×1080, with no horizontal overflow |
| `keyboard.spec.ts` | 1 | Keyboard only, no mouse: Tab reaches every control, Enter starts and pauses, arrows step a slider, every tab opens, focus ring is visible |
| `touch.spec.ts` | 1 | Touch context: a tap selects the mass, a tap on empty space deselects it |
| `upgrade.spec.ts` | 1 | A version-1 IndexedDB database written in the browser, then opened by the app: version becomes 2, records survive, new saves work |
| `lazy-failure.spec.ts` | 1 | The 3D chunk request is blocked: the app reports it, and readings, results and the report still work |
| `helpers.ts` | – | Shared helpers (fake gamepad, error collector, expected console messages, tabs) |

Results and limits: [docs/testing/test-report.md](../docs/testing/test-report.md) §9 and §10.
The browser suite has 15 tests per engine (45 runs) at 1440×900, one of them at
1024×768 and 1920×1080, and uses a synthetic gamepad; the selection, keyboard
and touch tests use real input events. No physical gamepad, physical touch
screen, screen reader, mobile browser or target hardware were tested.

No fixture recordings are stored in the repository; fixtures must come from
consenting team members, stay local, and never be uploaded.
