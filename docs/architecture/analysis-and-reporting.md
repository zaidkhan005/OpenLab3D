# Data Analysis, Graphs, and Reporting

Status: proposed. Requirements: FR-24..FR-28, SR-04.

## 1. Data hierarchy

```
Run
 ├─ raw measurements      append-only, from instrument models
 ├─ observations          qualitative notes from the user
 ├─ processed results     derived by analysis methods, traceable to inputs
 ├─ figures               graph specifications + render exports
 └─ report                rendered document referencing all of the above
```

Every processed value carries: method (fit, mean, conversion...), input ids,
parameters, uncertainty, and the software version. Nothing overwrites raw values.

## 2. Analysis features

| Feature | Method | Notes |
| --- | --- | --- |
| Table view | – | Units shown in headers; missing values explicit |
| Graphs | Plotly.js or a Canvas/SVG plot library; bundle locally | XY scatter, line, bar, residual plot, error bars |
| Curve fitting | SciPy `curve_fit` / LMFit (nonlinear least squares) | User picks or supplies model equation; reports parameters ± standard error, R², residuals |
| Regression | Linear least squares (Tier 0) and SciPy | Weighted option when measurement uncertainties are known |
| Statistics | mean, standard deviation, standard error, confidence interval | Type A uncertainty derived from repeated readings |
| Significant figures | rules tied to resolution/uncertainty | Rounding consistent between value and uncertainty |
| Uncertainty propagation | first-order formulas and seeded Monte Carlo | Uses `uncertainties` (BSD-3) or Tier 0 implementation |
| Unit conversion | unit registry with dimension checking | SI internally, display units configurable |
| Data export | CSV, JSON; PNG/SVG for figures | Raw and processed exports separate |

Equation input: the first release allows parameter selection from pre-defined
models in the experiment package plus a simple formula input with a defined grammar.
Arbitrary code execution from formula inputs is not allowed; if expression
evaluation is added, it runs in a restricted evaluator.

## 3. Where analysis runs

- Tier 0 analysis (mean, linear fit, unit conversion, simple propagation) in
  TypeScript workers for immediate feedback.
- Higher-order analysis (nonlinear fits with covariance, Monte Carlo, symbolic
  checks) through the Tier 1 Python sidecar when present; otherwise a clear
  "requires scientific runtime" message.

## 4. Reports

A report is generated from a report specification (in the experiment package) plus
the run data.

Sections:

1. Title, experiment id/version, date, operator name (optional), app version.
2. Aim, theory summary, and reference equations.
3. Apparatus and instruments used (ids, versions, calibration/resolution).
4. Procedure (performed steps from the experiment definition and run log).
5. **Observations** – raw measurement table with units and uncertainty.
6. **Calculations and analysis** – processed results, formulas, fits, residuals.
7. **Graphs** – with axes, units, error bars, fitted curves.
8. **Discussion and conclusion** – user text.
9. **Declarations:**
   - measured values (from instrument models),
   - calculated values (derived),
   - assumptions/simplifications,
   - simulated/solver-generated values (model-based predictions).
10. Limitations and references.

Export formats: PDF and HTML (required); self-contained HTML with embedded images
is the primary offline format; PDF from the same renderer. Data export: CSV, JSON.

Implemented in the web build: HTML and PDF reports are generated in the browser
from the same run record. The PDF writer (`src/analysis/pdf.ts`) has no
dependency: standard PDF fonts, A4 pages, tables, page breaks and the graph as
vector paths. Its text metrics are estimated, so wrapping is approximate, and
symbols outside WinAnsiEncoding are written as plain words. The graph can also
be downloaded as SVG or PNG (`src/ui/png.ts`). Measurements can be imported from
a CSV with the exported column names (`src/analysis/csvImport.ts`); the imported
readings replace the open run's readings and the analysis is recomputed.

## 5. Styling conventions for measured vs calculated vs simulated

Reports must visually distinguish:
- measured value with uncertainty, for example `12.35 ± 0.05 cm`;
- calculated value (derived from measurements);
- simulated/model value (from the solver's ideal model, for example the theoretical
  curve on the same graph, drawn differently).

## 6. Not in scope for the first release

- Cloud report sharing, collaborative editing.
- Arbitrary scripting inside reports.
