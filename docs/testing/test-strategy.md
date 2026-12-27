# Test Strategy

Status: proposed. Requirements: SR-06, PERF-01..PERF-08, FR-43, ACC-01..ACC-07.

## 1. Four testing categories (never merged)

| # | Category | Question | Evidence |
| --- | --- | --- | --- |
| 1 | **Software correctness** | Does the code do what is specified? | Unit/integration tests, deterministic run tests, package round-trip tests |
| 2 | **Performance** | How fast and how heavy is it, on which machine? | Measured benchmark reports with method and date |
| 3 | **Scientific validation** | Does the science match independent references? | Validation records (docs/scientific-validation/) |
| 4 | **Usability** | Can real people (standing and seated) do the tasks? | Usability test reports with tasks, participants, failures |

A passing test in one category says nothing about the others.

## 2. Category 1 – Software correctness

- **Unit tests:** Tier 0 models (pure functions), instrument models (quantisation,
  noise with seed), unit conversion, schema validation, dependency resolver.
- **Determinism tests:** run the same experiment record at simulated render rates
  30 / 60 / 144 fps and accelerated; results identical within declared tolerance.
- **Orchestrator tests:** start/pause/resume/reset, step(n), cancellation, timeout
  handling, snapshot/restore. Fake solver sidecars simulate crash, hang, and error.
- **Package tests:** sign/verify, hash mismatch rejection, pause/resume download,
  offline install from file, removal keeps records, missing package open read-only.
- **Network policy test (CI):** run face, hand, and pose tracking for ≥ 90 s plus
  close; assert zero external requests (PRIV-04, R-05).
- **Schema tests:** every official package validates against its schema.

## 3. Category 2 – Performance

Follow the benchmark plan:
[research/benchmark-methodology/tracking-benchmark-plan.md](../../research/benchmark-methodology/tracking-benchmark-plan.md).

Test machines:

| Machine | Role |
| --- | --- |
| MacBook Air M2, 8 GB RAM | Reference (CON-01) |
| Representative Windows 10/11 machine | Required by the brief; exact spec to be chosen before M1-01 |
| Lower-end supported machine | e.g., older Intel Mac or low-power Windows laptop; to be chosen before M1-01 |

Rules:

- Record machine, OS version, app version, build profile, power setting, and date.
- Measure: frame rate, end-to-end latency, memory (peak), CPU, GPU, dropped frames,
  thermal behaviour over a fixed duration, tracking accuracy and stability.
- Targets from REQUIREMENTS.md §3 are compared with measured results in reports;
  targets are never written as results.
- Regression tracking: keep the raw result files; compare after changes.

## 4. Category 3 – Scientific validation

See [validation-policy.md](../scientific-validation/validation-policy.md). Each
validated experiment has a validation record with cases, references, tolerances,
and results.

## 5. Category 4 – Usability

- Tasks per experiment (select, grab, release, operate, read, record, analyse).
- Participants: at least one seated and one standing user per test round; wider
  range when possible.
- Sessions run twice: tracking enabled, and alternative controls only.
- Metrics: task success, time on task, errors, discomfort, fatigue, confidence in
  tracking.
- Difficult situations to cover: holding a beaker, hands crossing, looking down at
  apparatus, partial occlusion, different lighting, seated/standing, different
  camera positions, one hand holding an object while the other controls movement.

## 6. CI gates (proposed)

| Gate | When |
| --- | --- |
| Typecheck + unit tests | Every change |
| Schema validation of packages | Every change touching packages |
| Network-capture privacy test | Every change touching tracking dependencies |
| Licence notice check | Every change adding a dependency or asset |
| Determinism tests | Every change touching orchestrator/physics/models |
| Benchmark suite | Before milestone completion and release candidates |
| Validation records | Before releasing an experiment |

## 7. Current status (2026-12-25, after round 6)

- Category 1: 148 Vitest tests in 13 files pass (`npx vitest run`, 2026-12-27); typecheck
  and production build pass; `npm run check:dist` checks bundle-size budgets
  and third-party licence notices. 9 Playwright browser tests in
  `tests/browser/` run in three engines against the production build
  (`npm run test:e2e` builds and serves `dist/` with `vite preview`): Chromium
  headless (software SwiftShader), Firefox headed under Xvfb (software Mesa
  llvmpipe) and WebKit headless (software EGL). A CI workflow
  (`.github/workflows/ci.yml`) runs typecheck, unit tests, build, the
  bundle/licence check and the browser tests on push and pull request; the
  browser step runs under `xvfb-run -a`.
- Category 2: no target-hardware performance measurement yet.
- Category 3: 14 numerical reference cases pass for the four Tier 0 solvers;
  all experiments stay `experimental` (ADR-0016).
- Category 4: not performed.
- CI gates in §6 exist as a workflow file and include the browser tests and
  the licence notice / bundle-size check. Browser coverage is three desktop
  engines at 1440×900; gamepad input is synthetic, while selection/grab uses
  real mouse and keyboard events. No mobile engine, no physical controller, no
  window-resize pass.

Details and limitations: [test-report.md](test-report.md).
