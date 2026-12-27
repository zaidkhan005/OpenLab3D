import { describe, expect, it } from 'vitest';
import { MemoryBackend, WorkspaceStore, newRunId, stampRunId, type RunRecord } from '../src/storage/store';
import { buildReportHtml, escapeCsvCell, measurementsToCSV, resultsToCSV, toCSV } from '../src/analysis/export';
import { buildScatterSvg } from '../src/analysis/graphSvg';
import { AnalysisResult } from '../src/storage/store';

function sampleRun(overrides: Partial<RunRecord> = {}): RunRecord {
  return {
    id: 'r-1',
    projectId: 'p-1',
    experimentId: 'exp',
    experimentVersion: '0.1.0',
    createdAt: '2026-12-23T10:00:00.000Z',
    label: 'test run',
    seed: 1,
    dt: 1 / 120,
    snapshot: {
      schemaVersion: 1,
      experimentId: 'exp',
      solverId: 'solver',
      solverVersion: '1.0.0',
      seed: 1,
      dt: 1 / 120,
      stepCount: 120,
      accumulator: 0,
      status: 'running',
      params: { mass: 0.5 },
      inputs: {},
      solverState: {},
      rngState: 1,
      readingCounter: 1,
      measurements: [],
      events: [{ simTime: 0, type: 'param.changed', source: 'user', message: 'mass = 0.5' }],
    },
    measurements: [
      {
        id: 'm-1',
        runId: '',
        simTime: 1,
        instrumentId: 'org.openlab3d.instruments.photogate',
        instrumentVersion: '1.0.0',
        quantity: 'time',
        unit: 's',
        rawValue: 0.993,
        resolution: 0.001,
        standardUncertainty: 0.0004,
        method: 'auto',
        notes: 'period',
        tag: 'period',
      },
    ],
    results: [],
    notes: '',
    ...overrides,
  };
}

describe('workspace store', () => {
  it('creates one default project and reuses it', async () => {
    const store = new WorkspaceStore(new MemoryBackend());
    const a = await store.ensureDefaultProject();
    const b = await store.ensureDefaultProject();
    expect(a.id).toBe(b.id);
    expect((await store.listProjects()).length).toBe(1);
  });

  it('saves and lists runs by project, newest first', async () => {
    const store = new WorkspaceStore(new MemoryBackend());
    await store.saveRun(sampleRun({ id: 'r-1', createdAt: '2026-12-23T10:00:00.000Z', projectId: 'p-1' }));
    await store.saveRun(sampleRun({ id: 'r-2', createdAt: '2026-12-23T11:00:00.000Z', projectId: 'p-1' }));
    await store.saveRun(sampleRun({ id: 'r-3', createdAt: '2026-12-23T12:00:00.000Z', projectId: 'p-2' }));
    const p1 = await store.listRuns('p-1');
    expect(p1.map((r) => r.id)).toEqual(['r-2', 'r-1']);
    expect((await store.listRuns()).length).toBe(3);
  });

  it('stored runs are deep copies (later mutation does not change the store)', async () => {
    const store = new WorkspaceStore(new MemoryBackend());
    const run = sampleRun();
    await store.saveRun(run);
    run.measurements[0].rawValue = 999;
    expect((await store.listRuns())[0].measurements[0].rawValue).toBe(0.993);
  });

  it('uninstalling a package keeps run records readable', async () => {
    const store = new WorkspaceStore(new MemoryBackend());
    await store.installPackage({
      id: 'exp',
      version: '0.1.0',
      type: 'experiment',
      name: 'Experiment',
      installedAt: '2026-12-23T10:00:00.000Z',
      source: 'imported',
    });
    await store.saveRun(sampleRun());
    await store.uninstallPackage('exp');
    expect(await store.listInstalled()).toEqual([]);
    const runs = await store.listRuns();
    expect(runs.length).toBe(1);
    expect(runs[0].experimentId).toBe('exp');
    expect(runs[0].measurements[0].rawValue).toBe(0.993);
  });

  it('generates unique run ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => newRunId()));
    expect(ids.size).toBe(50);
  });

  it('stampRunId writes the run id on run and snapshot measurements without changing the input', () => {
    const run = sampleRun({ id: 'r-42' });
    run.snapshot.measurements = [{ ...run.measurements[0] }];
    const stamped = stampRunId(run);
    expect(stamped.id).toBe('r-42');
    expect(stamped.measurements.every((m) => m.runId === 'r-42')).toBe(true);
    expect(stamped.snapshot.measurements.every((m) => m.runId === 'r-42')).toBe(true);
    expect(stamped.measurements[0]).not.toBe(run.measurements[0]);
    expect(stamped.snapshot.measurements[0]).not.toBe(run.snapshot.measurements[0]);
    // Other fields are kept, and the original record is not changed.
    expect(stamped.measurements[0].rawValue).toBe(0.993);
    expect(run.measurements[0].runId).toBe('');
    expect(run.snapshot.measurements[0].runId).toBe('');
  });
});

describe('CSV and report export', () => {
  it('escapes CSV cells with commas, quotes and newlines', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvCell(3.5)).toBe('3.5');
    expect(escapeCsvCell(null)).toBe('');
  });

  it('builds CSV with a header in declared column order', () => {
    const csv = toCSV([{ b: 2, a: 1 }, { b: 4, a: 3 }], ['a', 'b']);
    expect(csv).toBe('a,b\n1,2\n3,4\n');
  });

  it('measurement and result CSVs include the key columns', () => {
    const run = sampleRun();
    const m = measurementsToCSV(run.measurements);
    expect(m.split('\n')[0]).toContain('rawValue');
    expect(m).toContain('0.993');
    const results: AnalysisResult[] = [
      { id: 'x', label: 'Resistance', value: 9.96, unit: 'ohm', standardUncertainty: 0.04, formula: 'slope', method: 'OLS', inputs: ['m-1', 'm-2'] },
    ];
    const r = resultsToCSV(results);
    expect(r).toContain('Resistance,9.96,0.04,ohm');
  });

  it('report labels measured, calculated and assumed sections and escapes HTML', () => {
    const run = sampleRun({ results: [{ id: 'k', label: 'Spring constant', value: 20.02, unit: 'N/m', standardUncertainty: 0.01, formula: 'k = 4 pi^2 m / T^2', method: 'derived', inputs: ['m-1'] }] });
    const html = buildReportHtml({
      appVersion: '0.1.0',
      experimentTitle: 'Test <script>alert(1)</script>',
      experimentId: 'exp',
      experimentVersion: '0.1.0',
      validationStatus: 'experimental',
      solverId: 'solver',
      solverVersion: '1.0.0',
      generatedAt: '2026-12-23',
      run,
      assumptions: ['Ideal spring'],
      limitations: ['No air drag'],
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Raw measurements');
    expect(html).toContain('Calculated results');
    expect(html).toContain('Assumptions and limitations');
    expect(html).toContain('Validation status: experimental');
    expect(html).toContain('20.02 ± 0.01');
    expect(html).toContain('No air drag');
    expect(html).toContain('m-1');
  });

  it('scatter SVG contains data points, legend and an empty-state message', () => {
    const svg = buildScatterSvg({
      title: 'V vs I',
      xLabel: 'I (A)',
      yLabel: 'V (V)',
      series: [{ label: 'V-I', color: '#2f6fde', points: [[0.2, 2], [0.5, 5]], line: true }],
    });
    expect(svg).toContain('<circle');
    expect(svg).toContain('V vs I');
    expect(svg).toContain('V-I');
    const empty = buildScatterSvg({ title: 'Empty', xLabel: 'x', yLabel: 'y', series: [{ label: 's', color: '#000', points: [] }] });
    expect(empty).toContain('No data yet');
  });
});
