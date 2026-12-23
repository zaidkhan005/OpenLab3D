# Technical Debt and Known Gaps

This file records gaps and shortcuts that are known and accepted for now. During
the foundation phase, most entries are "not yet known", not shortcuts.

| ID | Item | Type | Impact | Plan |
| --- | --- | --- | --- | --- |
| TD-01 | No benchmark measurements exist yet (tracking, rendering, sidecar). | Gap | Architecture decisions rely on published sources and judgement | M1 probes; benchmark plan in research/benchmark-methodology/ |
| TD-02 | No prototypes exist (interaction, physics, asset pipeline, package format). | Gap | Interfaces and formats are drafts | M1 spikes |
| TD-03 | Tracking performance on 8 GB M2 is unmeasured. Published MediaPipe figures are for mobile devices only. | Gap | Risk R-02 | M1-02 |
| TD-04 | WebGPU availability in WKWebView on supported macOS versions is unverified. | Gap | Must use WebGL2 baseline | M1-01 |
| TD-05 | Some licences not independently verified: NEURON (PyPI label unclear), COBRApy (dual licence text not verified), napari (licence file not fetched), Elmer release status. | Gap | Cannot accept these in registry yet | Verify before status change |
| TD-06 | Model bundle byte sizes are from a third-party measurement, not official pages. | Gap | Installer size estimate uncertain | Measure pinned artifacts in M1 |
| TD-07 | Content and asset licensing is proposed, not decided. | Open decision | Library content licence notice cannot be finalised | OQ-01 |
| TD-08 | Exact macOS minimum version not fixed. | Gap | Compatibility range unknown | M1-01 |
| TD-09 | Measurement/uncertainty model has no worked validation examples yet. | Gap | Scientific fidelity of instruments unproven | M2 + M4 |
| TD-10 | Library hosting for the first release is undecided. | Open decision | Distribution design incomplete | M2 |
| TD-11 | Experiment package and asset manifest specifications are v0.1 drafts. | Draft | Breaking changes expected until M2 round-trip test | M1-08, M2 |
