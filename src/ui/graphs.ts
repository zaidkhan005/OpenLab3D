import type { MeasurementRecord } from '../core/measurement';
import { linearRegression } from '../analysis/stats';
import { buildScatterSvg, type ScatterSvgOptions } from '../analysis/graphSvg';
import type { ExperimentPackage } from '../experiments/types';

function tagged(records: readonly MeasurementRecord[], tag: string): number[] {
  return records.filter((r) => r.tag === tag && r.rawValue !== null).map((r) => r.rawValue as number);
}

function pairSeries(records: readonly MeasurementRecord[], tagX: string, tagY: string): Array<[number, number]> {
  const xs = tagged(records, tagX);
  const ys = tagged(records, tagY);
  const n = Math.min(xs.length, ys.length);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) pts.push([xs[i], ys[i]]);
  return pts;
}

function fitLine(points: Array<[number, number]>): Array<[number, number]> {
  if (points.length < 3) return [];
  try {
    const fit = linearRegression(points.map((p) => p[0]), points.map((p) => p[1]));
    const x0 = Math.min(...points.map((p) => p[0]));
    const x1 = Math.max(...points.map((p) => p[0]));
    return [
      [x0, fit.slope * x0 + fit.intercept],
      [x1, fit.slope * x1 + fit.intercept],
    ];
  } catch {
    return [];
  }
}

/**
 * Graph series for this experiment. Shared by the SVG graph in the UI and the
 * HTML report, the PNG download and the vector graph in the PDF report.
 */
export function experimentGraph(pkg: ExperimentPackage, records: readonly MeasurementRecord[]): ScatterSvgOptions {
  const scene = pkg.manifest.scene;
  if (scene === 'shm') {
    const periods = tagged(records, 'period');
    return {
      title: 'Recorded periods (photogate)',
      xLabel: 'reading number',
      yLabel: 'period T (s)',
      series: [
        { label: 'measured period', color: '#2f6fde', points: periods.map((v, i) => [i + 1, v]) },
      ],
    };
  }
  if (scene === 'circuit') {
    const pts = pairSeries(records, 'I', 'V');
    const fit = fitLine(pts);
    return {
      title: 'Voltage across R1 against current through R1',
      xLabel: 'current I (A)',
      yLabel: 'voltage V (V)',
      series: [
        { label: 'measured pairs', color: '#2f6fde', points: pts },
        ...(fit.length ? [{ label: 'least-squares fit', color: '#d97706', points: fit, line: true }] : []),
      ],
    };
  }
  if (scene === 'titration') {
    const pts = pairSeries(records, 'volume', 'pH').sort((a, b) => a[0] - b[0]);
    return {
      title: 'Titration curve (measured points joined)',
      xLabel: 'titrant volume (mL)',
      yLabel: 'pH',
      series: [{ label: 'measured pH', color: '#be3b7a', points: pts, line: true }],
    };
  }
  // optics: 1/di against 1/do
  const pairs = pairSeries(records, 'do', 'di').filter((p) => p[0] > 0 && p[1] > 0);
  const pts: Array<[number, number]> = pairs.map(([dO, dI]) => [1 / dO, 1 / dI]);
  const fit = fitLine(pts);
  return {
    title: '1/di against 1/do (thin lens)',
    xLabel: '1/do (1/m)',
    yLabel: '1/di (1/m)',
    series: [
      { label: 'measured pairs', color: '#2f6fde', points: pts },
      ...(fit.length ? [{ label: 'least-squares fit (slope -1, intercept 1/f)', color: '#d97706', points: fit, line: true }] : []),
    ],
  };
}

/** Build the graph shown in the Data tab and in the HTML report for this experiment. */
export function experimentGraphSvg(pkg: ExperimentPackage, records: readonly MeasurementRecord[]): string {
  return buildScatterSvg(experimentGraph(pkg, records));
}

/** Series of the live displacement trace for the SHM experiment. */
export function shmTrace(trace: Array<[number, number]>): ScatterSvgOptions {
  return {
    title: 'Displacement x(t) - live simulation state',
    xLabel: 'simulation time (s)',
    yLabel: 'displacement x (m)',
    series: [{ label: 'x(t)', color: '#16a34a', points: trace, line: true }],
  };
}

/** Live displacement trace for the SHM experiment. */
export function shmTraceSvg(trace: Array<[number, number]>): string {
  return buildScatterSvg(shmTrace(trace));
}
