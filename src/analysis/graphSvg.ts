import { escapeHtml } from './export';

/** Dependency-free SVG scatter/line chart used in the UI and in HTML reports. */

export interface Series {
  label: string;
  color: string;
  points: Array<[number, number]>;
  /** Draw connecting lines between points (in point order). */
  line?: boolean;
}

export interface ScatterSvgOptions {
  title: string;
  xLabel: string;
  yLabel: string;
  series: Series[];
  /** Optional tick labels override. */
  xSuffix?: string;
  ySuffix?: string;
}

/** Axis bounds with a small margin, shared with the PDF report graph. */
export function niceBounds(min: number, max: number): [number, number] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    return [min - pad, max + pad];
  }
  const pad = (max - min) * 0.06;
  return [min - pad, max + pad];
}

export function buildScatterSvg(opts: ScatterSvgOptions): string {
  const width = 560;
  const height = 332;
  const m = { left: 64, right: 18, top: 54, bottom: 44 };
  const plotW = width - m.left - m.right;
  const plotH = height - m.top - m.bottom;
  const all = opts.series.flatMap((s) => s.points).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const [x0, x1] = all.length ? niceBounds(Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))) : [0, 1];
  const [y0, y1] = all.length ? niceBounds(Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))) : [0, 1];
  const sx = (x: number) => m.left + ((x - x0) / (x1 - x0)) * plotW;
  const sy = (y: number) => m.top + (1 - (y - y0) / (y1 - y0)) * plotH;

  const ticks = 5;
  let grid = '';
  for (let i = 0; i <= ticks; i++) {
    const yv = y0 + ((y1 - y0) * i) / ticks;
    const yp = sy(yv);
    grid += `<line x1="${m.left}" y1="${yp.toFixed(1)}" x2="${width - m.right}" y2="${yp.toFixed(1)}" stroke="#e3e8ee" stroke-width="1"/>`;
    grid += `<text x="${m.left - 8}" y="${(yp + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#4a5866">${yv.toPrecision(3)}</text>`;
    const xv = x0 + ((x1 - x0) * i) / ticks;
    const xp = sx(xv);
    grid += `<line x1="${xp.toFixed(1)}" y1="${m.top}" x2="${xp.toFixed(1)}" y2="${height - m.bottom}" stroke="#f0f3f6" stroke-width="1"/>`;
    grid += `<text x="${xp.toFixed(1)}" y="${height - m.bottom + 16}" text-anchor="middle" font-size="11" fill="#4a5866">${xv.toPrecision(3)}</text>`;
  }

  let body = '';
  for (const s of opts.series) {
    const pts = s.points.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (pts.length === 0) continue;
    if (s.line && pts.length > 1) {
      body += `<polyline fill="none" stroke="${s.color}" stroke-width="1.8" points="${pts
        .map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`)
        .join(' ')}"/>`;
    }
    for (const p of pts) {
      body += `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="3.2" fill="${s.color}" stroke="#fff" stroke-width="1"/>`;
    }
  }

  const legend = opts.series
    .map((s, i) => `<g transform="translate(${m.left + i * 170},38)"><rect width="10" height="10" y="-9" fill="${s.color}"/><text x="15" y="0" font-size="11" fill="#17212b">${escapeHtml(s.label)}</text></g>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeHtml(opts.title)}">
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  <text x="${m.left}" y="20" font-size="14" font-weight="600" fill="#17212b">${escapeHtml(opts.title)}</text>
  ${grid}
  <line x1="${m.left}" y1="${height - m.bottom}" x2="${width - m.right}" y2="${height - m.bottom}" stroke="#9aa8b6" stroke-width="1.2"/>
  <line x1="${m.left}" y1="${m.top}" x2="${m.left}" y2="${height - m.bottom}" stroke="#9aa8b6" stroke-width="1.2"/>
  <text x="${m.left + plotW / 2}" y="${height - 9}" text-anchor="middle" font-size="12" fill="#17212b">${escapeHtml(opts.xLabel)}</text>
  <text transform="translate(16,${m.top + plotH / 2}) rotate(-90)" text-anchor="middle" font-size="12" fill="#17212b">${escapeHtml(opts.yLabel)}</text>
  ${body}
  ${legend}
  ${all.length === 0 ? `<text x="${m.left + plotW / 2}" y="${m.top + plotH / 2}" text-anchor="middle" font-size="12" fill="#6b7785">No data yet</text>` : ''}
</svg>`;
}
