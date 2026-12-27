import { formatWithUncertainty, type MeasurementRecord } from '../core/measurement';
import type { AnalysisResult, RunRecord } from '../storage/store';

/** CSV / JSON / HTML report export (FR-26, FR-28). No external dependencies. */

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCSV(rows: Array<Record<string, string | number | null | undefined>>, columns?: string[]): string {
  if (rows.length === 0) return columns ? columns.join(',') + '\n' : '';
  const cols = columns ?? Object.keys(rows[0]);
  const lines = [cols.map(escapeCsvCell).join(',')];
  for (const row of rows) lines.push(cols.map((c) => escapeCsvCell(row[c])).join(','));
  return lines.join('\n') + '\n';
}

export function measurementsToCSV(records: MeasurementRecord[]): string {
  return toCSV(
    records.map((r) => ({
      id: r.id,
      simTime_s: r.simTime,
      instrument: r.instrumentId,
      quantity: r.quantity,
      tag: r.tag,
      rawValue: r.rawValue,
      unit: r.unit,
      resolution: r.resolution,
      standardUncertainty: r.standardUncertainty,
      method: r.method,
      notes: r.notes,
    })),
  );
}

export function resultsToCSV(results: AnalysisResult[]): string {
  return toCSV(
    results.map((r) => ({
      id: r.id,
      label: r.label,
      value: r.value,
      standardUncertainty: r.standardUncertainty ?? '',
      unit: r.unit,
      formula: r.formula,
      method: r.method,
      inputs: r.inputs.join(' '),
      notes: r.notes ?? '',
    })),
  );
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ReportInput {
  appVersion: string;
  experimentTitle: string;
  experimentId: string;
  experimentVersion: string;
  validationStatus: string;
  solverId: string;
  solverVersion: string;
  generatedAt: string;
  run: RunRecord;
  assumptions: string[];
  limitations: string[];
  theoryExcerptHtml?: string;
  graphSvg?: string;
}

function fmt(value: number | null, digits = 4): string {
  if (value === null || !Number.isFinite(value)) return 'n/a';
  return Number(value.toPrecision(digits)).toString();
}

/**
 * Self-contained HTML report. Labels measured, calculated, assumed and
 * simulated values separately. Shows the software versions and validation
 * status so a reader can see what the numbers rest on.
 */
export function buildReportHtml(input: ReportInput): string {
  const { run } = input;
  const measured = run.measurements
    .map(
      (m) => `<tr><td>${escapeHtml(m.id)}</td><td>${escapeHtml(m.tag)}</td><td>${escapeHtml(m.quantity)}</td><td>${
        m.rawValue === null ? 'over-range' : escapeHtml(String(m.rawValue))
      }</td><td>${escapeHtml(m.unit)}</td><td>${escapeHtml(fmt(m.standardUncertainty))}</td><td>${escapeHtml(
        m.method,
      )}</td><td>${escapeHtml(m.notes)}</td></tr>`,
    )
    .join('\n');
  const calculated = run.results
    .map((r) => {
      const val =
        r.standardUncertainty !== null && Number.isFinite(r.standardUncertainty)
          ? formatWithUncertainty(r.value, r.standardUncertainty)
          : fmt(r.value);
      return `<tr><td>${escapeHtml(r.label)}</td><td><strong>${escapeHtml(val)} ${escapeHtml(r.unit)}</strong></td><td>${escapeHtml(
        r.formula,
      )}</td><td>${escapeHtml(r.method)}</td><td>${escapeHtml(r.inputs.join(', '))}</td><td>${escapeHtml(r.notes ?? '')}</td></tr>`;
    })
    .join('\n');
  const list = (items: string[]) => items.map((i) => `<li>${escapeHtml(i)}</li>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>OpenLab 3D report - ${escapeHtml(input.experimentTitle)}</title>
<style>
body { font-family: system-ui, Arial, sans-serif; max-width: 980px; margin: 2rem auto; padding: 0 1rem; color: #17212b; line-height: 1.45; }
h1 { font-size: 1.6rem; } h2 { font-size: 1.2rem; margin-top: 1.8rem; border-bottom: 1px solid #ccd4dd; padding-bottom: .2rem; }
table { border-collapse: collapse; width: 100%; font-size: .88rem; margin: .6rem 0; }
th, td { border: 1px solid #ccd4dd; padding: .3rem .45rem; text-align: left; vertical-align: top; }
th { background: #eef2f6; }
.badge { display: inline-block; padding: .1rem .45rem; border-radius: 4px; font-size: .78rem; background: #eaf1fb; border: 1px solid #b8cbe6; }
.small { font-size: .82rem; color: #4a5866; }
.measured { border-left: 4px solid #2f6fde; padding-left: .6rem; }
.calculated { border-left: 4px solid #2e8b57; padding-left: .6rem; }
.assumed { border-left: 4px solid #b7791f; padding-left: .6rem; }
</style>
</head>
<body>
<h1>${escapeHtml(input.experimentTitle)}</h1>
<p class="small">Experiment id: ${escapeHtml(input.experimentId)} &middot; version ${escapeHtml(input.experimentVersion)} &middot; run ${escapeHtml(
    run.id,
  )} &middot; generated ${escapeHtml(input.generatedAt)}</p>
<p><span class="badge">Validation status: ${escapeHtml(input.validationStatus)}</span>
<span class="badge">Solver: ${escapeHtml(input.solverId)} v${escapeHtml(input.solverVersion)}</span>
<span class="badge">App: OpenLab 3D ${escapeHtml(input.appVersion)}</span>
<span class="badge">Seed: ${escapeHtml(String(run.seed))} &middot; dt: ${escapeHtml(String(run.dt))} s</span></p>

<h2>1. Run and simulation conditions (simulated)</h2>
<table><tr><th>Parameter</th><th>Value</th></tr>
${Object.entries(run.snapshot.params)
  .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(String(v))}</td></tr>`)
  .join('\n')}
</table>

<h2>2. Raw measurements (measured with a modelled instrument)</h2>
<div class="measured">
<table><tr><th>ID</th><th>Tag</th><th>Quantity</th><th>Reading</th><th>Unit</th><th>Std. uncertainty</th><th>Method</th><th>Notes</th></tr>
${measured || '<tr><td colspan="8">No measurements recorded.</td></tr>'}
</table>
<p class="small">Readings come from instrument models (gain, bias, noise, quantisation) applied to the simulated state. They are simulated observations, not readings from a physical instrument.</p>
</div>

<h2>3. Calculated results (derived from the raw measurements)</h2>
<div class="calculated">
<table><tr><th>Quantity</th><th>Result</th><th>Formula / relation</th><th>Method</th><th>Inputs</th><th>Notes</th></tr>
${calculated || '<tr><td colspan="6">No analysis results.</td></tr>'}
</table>
</div>

${input.graphSvg ? `<h2>4. Graph</h2>\n${input.graphSvg}` : ''}

<h2>${input.graphSvg ? '5' : '4'}. Assumptions and limitations (assumed)</h2>
<div class="assumed">
<p><strong>Simulation assumptions</strong></p><ul>${list(input.assumptions)}</ul>
<p><strong>Known limitations of this simulation</strong></p><ul>${list(input.limitations)}</ul>
</div>

${input.theoryExcerptHtml ?? ''}

<h2>${input.graphSvg ? '6' : '5'}. Reproducibility record</h2>
<p class="small">To reproduce this run, use the same experiment version, solver version, seed, dt, parameters and the recorded user actions (${run.snapshot.events.filter((e) => e.source === 'user').length} user events, ${run.snapshot.events.length} total events). Values labelled "measured" are simulated instrument readings; values labelled "calculated" are derived from them; "assumed" values are model inputs.</p>
</body>
</html>
`;
}
