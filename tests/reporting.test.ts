import { describe, expect, it } from 'vitest';
import { buildReportPdf, countPdfPages, pdfText } from '../src/analysis/pdf';
import { parseCsvRows, parseMeasurementsCsv } from '../src/analysis/csvImport';
import { measurementsToCSV } from '../src/analysis/export';
import { BUILT_IN_EXPERIMENTS } from '../src/experiments';
import { experimentGraph } from '../src/ui/graphs';
import type { RunRecord } from '../src/storage/store';
import type { MeasurementRecord } from '../src/core/measurement';

function reading(id: string, value: number, overrides: Partial<MeasurementRecord> = {}): MeasurementRecord {
  return {
    id,
    runId: '',
    simTime: 1,
    instrumentId: 'org.openlab3d.instruments.photogate',
    instrumentVersion: '1.0.0',
    quantity: 'time',
    unit: 's',
    rawValue: value,
    resolution: 0.001,
    standardUncertainty: 0.0004,
    method: 'auto',
    notes: 'period between crossings',
    tag: 'period',
    ...overrides,
  };
}

function sampleRun(count = 3): RunRecord {
  const measurements = Array.from({ length: count }, (_, i) => reading(`m-${i + 1}`, 0.99 + i * 0.001));
  return {
    id: 'r-pdf',
    projectId: 'p-1',
    experimentId: 'org.openlab3d.experiments.physics.shm',
    experimentVersion: '0.1.0',
    createdAt: '2026-12-26T10:00:00.000Z',
    label: 'pdf run',
    seed: 20261223,
    dt: 1 / 120,
    snapshot: {
      schemaVersion: 1,
      experimentId: 'org.openlab3d.experiments.physics.shm',
      solverId: 'shm',
      solverVersion: '1.0.0',
      seed: 20261223,
      dt: 1 / 120,
      stepCount: 120,
      accumulator: 0,
      status: 'paused',
      params: { mass: 0.5, springConstant: 20 },
      inputs: {},
      solverState: {},
      rngState: 1,
      readingCounter: count,
      measurements,
      events: [{ simTime: 0, type: 'param.changed', source: 'user', message: 'mass = 0.5' }],
    },
    measurements,
    results: [
      {
        id: 'k',
        label: 'Spring constant',
        value: 20.02,
        unit: 'N/m',
        standardUncertainty: 0.01,
        formula: 'k = 4 pi^2 m / T^2',
        method: 'derived from the mean period',
        inputs: ['m-1', 'm-2'],
      },
    ],
    notes: '',
  };
}

function reportInput(run: RunRecord) {
  return {
    appVersion: '0.1.0',
    experimentTitle: 'Simple Harmonic Motion - mass on a spring',
    experimentId: run.experimentId,
    experimentVersion: run.experimentVersion,
    validationStatus: 'experimental',
    solverId: 'shm',
    solverVersion: '1.0.0',
    generatedAt: '2026-12-26 12:00',
    run,
    assumptions: ['The spring obeys Hooke\u2019s law', 'Damping is negligible (assumed)'],
    limitations: ['Air drag is not modelled', 'Spring mass \u03a9 is treated as ideal'],
  };
}

function pdfString(bytes: Uint8Array): string {
  return new TextDecoder('latin1').decode(bytes);
}

describe('PDF report', () => {
  it('writes a one-page PDF with the report sections and the graph', () => {
    const run = sampleRun();
    const bytes = buildReportPdf({ ...reportInput(run), graph: experimentGraph(BUILT_IN_EXPERIMENTS[0], run.measurements) });
    const text = pdfString(bytes);

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Type /Catalog');
    expect(text).toContain('/BaseFont /Helvetica');
    expect(countPdfPages(bytes)).toBe(1);
    expect(text).toContain('Simple Harmonic Motion - mass on a spring');
    // PDF literal strings escape parentheses, so search for the unescaped part.
    expect(text).toContain('1. Run and simulation conditions');
    expect(text).toContain('3. Calculated results');
    expect(text).toContain('20.02');
    expect(text).toContain('4. Graph');
    expect(text).toContain('5. Assumptions and limitations');
    expect(text).toContain('6. Reproducibility record');
    // The graph is drawn as vector paths, not text only.
    expect(text).toMatch(/\d+ \d+ m /);
    // Fonts embedded: none (standard 14 fonts only).
    expect(text).not.toContain('/FontFile');
  });

  it('has a valid cross-reference table and grows to more pages with more readings', () => {
    const small = buildReportPdf(reportInput(sampleRun(2)));
    const large = buildReportPdf(reportInput(sampleRun(90)));
    expect(countPdfPages(small)).toBe(1);
    expect(countPdfPages(large)).toBeGreaterThan(1);

    const text = pdfString(large);
    const startxref = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(startxref, startxref + 4)).toBe('xref');
    // Every object offset points at an "N 0 obj" header at that byte position.
    const xrefStart = text.indexOf('xref\n');
    const lines = text.slice(xrefStart).split('\n');
    const objectCount = Number(lines[1].split(' ')[1]) - 1;
    expect(objectCount).toBe(4 + countPdfPages(large) * 2);
    const entries = lines.slice(3, 3 + objectCount);
    expect(entries).toHaveLength(objectCount);
    for (const entry of entries) {
      const offset = Number(entry.slice(0, 10));
      expect(Number.isFinite(offset)).toBe(true);
      expect(text.slice(offset)).toMatch(/^\d+ 0 obj/);
    }
  });

  it('keeps a PDF string valid and transliterates characters the standard fonts cannot show', () => {
    expect(pdfText('a (b) \\ c')).toBe('a \\(b\\) \\\\ c');
    expect(pdfText('\u03a9')).toBe('ohm');
    expect(pdfText('\u03b8')).toBe('theta');
    expect(pdfText('\u2265')).toBe('>=');
    expect(pdfText('20 \u00b1 1 \u00b0C')).toBe('20 \u00b1 1 \u00b0C');
    const text = pdfString(buildReportPdf(reportInput(sampleRun())));
    expect(text).toContain('ohm');
    expect(text).not.toContain('\u03a9');
  });
});

describe('CSV measurement import', () => {
  it('round-trips the measurements CSV that the app writes', () => {
    const run = sampleRun(4);
    const csv = measurementsToCSV(run.measurements);
    const result = parseMeasurementsCsv(csv);
    expect(result.warnings).toEqual([]);
    expect(result.records).toHaveLength(4);
    const first = result.records[0];
    expect(first.id).toBe('m-1');
    expect(first.rawValue).toBe(0.99);
    expect(first.unit).toBe('s');
    expect(first.tag).toBe('period');
    expect(first.instrumentId).toBe('org.openlab3d.instruments.photogate');
    expect(first.method).toBe('auto');
    expect(first.resolution).toBe(0.001);
    expect(first.standardUncertainty).toBe(0.0004);
    expect(first.notes).toBe('period between crossings');
    expect(first.runId).toBe('');
  });

  it('handles quoted cells, a byte-order mark and over-range rows', () => {
    const rows = parseCsvRows('\uFEFFa,b\n"x, y","say ""hi"""\n');
    expect(rows).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
    const csv =
      'id,tag,quantity,rawValue,unit,resolution,standardUncertainty,method,notes\n' +
      'm-1,period,time,0.993,s,0.001,0.0004,auto,\n' +
      'm-2,period,time,,s,0.001,0.0004,auto,over-range\n';
    const result = parseMeasurementsCsv(csv);
    expect(result.records).toHaveLength(2);
    expect(result.records[1].rawValue).toBeNull();
    expect(result.records[1].notes).toBe('over-range');
  });

  it('skips a row with a non-numeric value and reports it', () => {
    const csv =
      'tag,quantity,rawValue,unit\n' +
      'V,voltage,9.5,V\n' +
      'V,voltage,abc,V\n' +
      'I,current,0.95,A\n';
    const result = parseMeasurementsCsv(csv);
    expect(result.records).toHaveLength(2);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('row 3');
    expect(result.warnings[0]).toContain('not a number');
    // A row missing the unit is skipped, never given a guessed unit; a file
    // with only such rows is rejected.
    expect(() => parseMeasurementsCsv('tag,rawValue\nV,9.5\nV,9.6\n')).toThrow('no valid measurement rows');
    const mixed = parseMeasurementsCsv('tag,rawValue,unit\nV,9.5,V\nV,9.6,\n');
    expect(mixed.records).toHaveLength(1);
    expect(mixed.warnings[0]).toContain('unit');
  });

  it('rejects a file that is not a measurements CSV', () => {
    expect(() => parseMeasurementsCsv('')).toThrow('the file is empty');
    expect(() => parseMeasurementsCsv('a,b\n1,2')).toThrow('not a measurements CSV');
    expect(() => parseMeasurementsCsv('tag,quantity,unit\nV,voltage,V')).toThrow('no "rawValue" column');
  });
});
