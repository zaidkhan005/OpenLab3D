# OpenLab 3D

OpenLab 3D is a free, open-source, offline-first virtual laboratory: a first-person
3D application for learning and doing science through apparatus, working
instruments, real measurements, and domain-specific scientific solvers.

**Project state (2026-12-25):** working web application, v0.1.0. The 3D scene loads as a separate chunk; the interface first downloads 108 KB of JavaScript (gzip). Four experiments
run end-to-end with Tier 0 scientific solvers, instrument models, data analysis,
graphs, saved runs and HTML reports. Experiment packages can be exported and
imported as `.olpkg` files with integrity checks (ADR-0017). Gamepad input and
display settings (text size, high contrast, reduced motion) are available. The
Tauri desktop shell, camera tracking provider and rigid-body physics are
**not** included yet (ADR-0011, ADR-0014, ADR-0015). All experiments are
**experimental**: numerical reference cases pass, full validation is open
(`docs/scientific-validation/validation-status.md`).

![Simple Harmonic Motion experiment running in OpenLab 3D](docs/screenshots/app-shm-data.png)

## Run the application

Requirements: Node.js 20+ (tested with 24) and npm. First install downloads
dependencies from npm; after that the app runs locally with no network access.

```bash
npm install        # first time only
npm run dev        # http://localhost:5173
npm test           # 141 unit and validation tests (Vitest)
npm run typecheck  # tsc --noEmit
npm run build      # production build in dist/ plus third-party licence notices
npm run check:dist # bundle-size budgets and licence-notice check (CI gate)
npm run preview    # serve the built dist/
npm run test:e2e   # 11 browser tests in Chromium, Firefox and WebKit (Playwright; first time: npx playwright install chromium firefox webkit)
```

Firefox runs headed in the browser tests because headless Firefox on Linux has
no WebGL. On a Linux machine without a display, run `xvfb-run -a npm run test:e2e`
(as CI does).

The web build is the current target (ADR-0011). It runs in a browser; a packaged
desktop application does not exist yet.

## What works in v0.1.0

| Area | State | Evidence |
| --- | --- | --- |
| 3D laboratory room, first-person camera, four apparatus scenes (Babylon.js, WebGL2) | Implemented; rendered in Chromium, Firefox and WebKit with software WebGL2 (Playwright browser tests) | `docs/testing/test-report.md` §3, §9 |
| Keyboard and mouse controls for every function (move, look, select, grab/release, operate, walk) | Implemented and checked by scripted browser runs | same |
| Gamepad input (standard mapping: sticks, RT trigger, A/B, LB/RB) | Mapping and edge logic unit-tested; browser run with a synthetic gamepad works; **not tested on a physical gamepad** | `tests/gamepad.test.ts`, `docs/testing/test-report.md` §8 |
| Display settings: text size (100/115/130 %), high contrast, reduced motion; saved per browser | Implemented and checked in a browser run, including persistence after reload | same |
| Interaction state machine (look → select → grab → manipulate → release), seated and standing locomotion, spring-damper grasp constraint | Implemented, unit-tested with synthetic input | `tests/interaction.test.ts` |
| Fixed-step simulation orchestrator, independent of frame rate | Implemented and tested (30 vs 144 fps gives identical state) | `tests/orchestrator.test.ts` |
| Scientific solvers: mass-spring SHM, DC circuits, acid–base titration, thin lens + Snell | Implemented; 14 reference cases pass | `tests/validation.test.ts` |
| Instrument models (photogate, metre ruler, voltmeter, ammeter, pH meter, burette) with resolution, calibration, seeded noise, quantisation, uncertainty budget | Implemented; parameters are declared simulation assumptions | `src/instruments/catalog.ts`, `tests/measurement.test.ts` |
| Analysis: mean/standard error, least-squares fit, uncertainty propagation, steepest-point titration estimate | Implemented and tested | `tests/stats.test.ts`, `tests/experiments.test.ts` |
| Data table, graphs, CSV/JSON/SVG/PNG/PDF export, measurements CSV import, self-contained HTML report | Implemented and browser-checked (PDF, PNG and CSV import in Chromium, Firefox and WebKit) | `tests/reporting.test.ts`, `tests/browser/reporting.spec.ts` |
| Experiments: Simple Harmonic Motion, Ohm's Law and Series/Parallel Circuits, Acid–Base Titration, Refraction and Thin Lenses — theory, procedure, assessment with answers, validation record | Implemented; all `experimental` | `src/experiments/`, `docs/scientific-validation/validation-status.md` |
| Local workspace: projects, saved runs (IndexedDB), installed-package records; removing a package keeps run records | Implemented; store logic tested with memory and IndexedDB backends (Node `fake-indexeddb` and browser reload runs) | `tests/storage.test.ts`, `tests/indexeddb.test.ts` |
| Library: built-in packages; `.olpkg` export/import with manifest, SHA-256 file checks and app-version range; imported packages install on the device and survive a reload; remove keeps saved runs | Implemented and checked (browser export/import, tamper rejection, reload, remove); **not signed**; no library index or downloads | `docs/decisions/ADR-0017-olpkg-v01-subset.md` |
| Camera tracking (head, hands, body) | **Not implemented.** Interface and controllers exist; `NullTrackingRuntime` reports unavailable and no camera is opened | ADR-0014 |
| Physics interaction (Havok/Rapier), carrying and pouring | **Not implemented.** Apparatus motion is visual; manipulation sets solver parameters | ADR-0015 |
| Tauri desktop shell, SQLite store, installers, signing | **Not implemented.** Backlog B-01/B-05 | ADR-0011 |

### Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move / strafe (hold `Shift` for faster direct movement) |
| Arrow keys or drag mouse | Look around. Looking never selects |
| Left click | Select apparatus (click empty space to deselect) |
| `G` | Grab or release the selected object (SHM mass, optics lens) |
| Mouse wheel | Operate the selected knob or stopcock |
| Space (hold) | Analogue locomotion trigger at full value (seated: direction latched at press; standing: follows heading) |
| `Esc` | Release grab and deselect |

Gamepad (standard mapping, on by default in Controls): left stick moves, right stick looks, RT is the analogue walk trigger, A selects at the crosshair and grabs or releases, B releases and deselects, LB/RB operate the selected knob or stopcock.

![Ohm's law experiment with fit](docs/screenshots/app-circuit.png)

## Scientific honesty

- Numerical reference cases pass for all four solvers (`docs/scientific-validation/validation-status.md`). **No experiment is validated**: no target-hardware, usability or independent-review evidence exists yet (ADR-0016).
- Instrument parameters are declared simulation assumptions, not manufacturer data.
- No benchmark numbers were measured on a MacBook Air M2, Windows machine, WKWebView or WebView2.
- The tracking and physics layers are not implemented; nothing in the UI claims they are.

## Repository map

| Path | Purpose |
| --- | --- |
| [src/](src/) | Application source (React UI, Babylon.js scene, solvers, instruments, storage) |
| [tests/](tests/) | Vitest unit and scientific validation tests; `tests/browser/` holds the Playwright browser tests |
| [docs/development-plan.md](docs/development-plan.md) | Master plan, audit, prioritised backlog, blocked items |
| [docs/help-needed.md](docs/help-needed.md) | What the owner must supply or decide, with step-by-step instructions |
| [docs/testing/test-report.md](docs/testing/test-report.md) | What was run on 2026-12-23 and what it does not show |
| [docs/scientific-validation/validation-status.md](docs/scientific-validation/validation-status.md) | Validation results and criteria for "validated" |
| [docs/architecture/](docs/architecture/) | Detailed architecture designs |
| [docs/specifications/](docs/specifications/) | Format and protocol specifications (v0.1 drafts) |
| [docs/decisions/](docs/decisions/) | Architecture Decision Records (ADR-0001..ADR-0016) |
| [docs/screenshots/](docs/screenshots/) | Screenshots from headless browser runs (software WebGL2) |
| [PROJECT_BIBLE.md](PROJECT_BIBLE.md) | Vision, principles, scope boundaries |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Structured requirements with status labels and implementation status |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Master architecture and implementation status |
| [ROADMAP.md](ROADMAP.md) | Milestones and exit criteria (no dates) |
| [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md) | Engineering and evidence rules |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | Progress log |
| [DECISIONS.md](DECISIONS.md) | Decision log and ADR index |
| [RISK_REGISTER.md](RISK_REGISTER.md) | Risks and mitigations |
| [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) | Known gaps and shortcuts |
| [docs/licensing/](docs/licensing/) | Licence audit and inclusion policy |
| [research/](research/) | Technology comparisons, integration registry, references, benchmark plan |
| [experiments/](experiments/), [assets/](assets/) | Purpose notes; built-in experiment packages live in `src/experiments/`, apparatus meshes are procedural in `src/scene/LabScene.ts` |

## Licence

The repository code is licensed under the Mozilla Public License 2.0 (see
[LICENSE](LICENSE)). Experiment definitions and educational content are
licensed under CC BY-SA 4.0, and official assets under CC BY 4.0
([ADR-0001](docs/decisions/ADR-0001-licence.md)). Third-party packages keep
their own licence, which is recorded in the package manifest.
