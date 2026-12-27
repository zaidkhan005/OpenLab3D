import { formatWithUncertainty } from '../core/measurement';
import type { ReportInput } from './export';
import { niceBounds, type ScatterSvgOptions } from './graphSvg';

/**
 * Dependency-free PDF report writer (FR-28, backlog B-10).
 *
 * The report uses the 14 standard PDF fonts (Helvetica, Helvetica-Bold), so no
 * font file is embedded and the output stays a few kilobytes. Only the WinAnsi
 * character set is available: symbols outside it are transliterated to ASCII
 * text (for example "ohm", "theta", ">=") by `pdfText`.
 *
 * Text width is estimated from a small character-width table, so line wrapping
 * is approximate, not metrically exact. The graph is drawn as vector paths from
 * the same series data that the on-screen SVG graph uses.
 */

type RGB = readonly [number, number, number];

const PAGE_W = 595.28; // A4 portrait, points
const PAGE_H = 841.89;
const M = { left: 50, right: 50, top: 56, bottom: 56 };
const CONTENT_W = PAGE_W - M.left - M.right;

const BLACK: RGB = [0.09, 0.13, 0.17];
const GREY: RGB = [0.78, 0.82, 0.87];
const LIGHT_GREY: RGB = [0.9, 0.92, 0.95];
const AXIS: RGB = [0.6, 0.66, 0.71];
const MUTED: RGB = [0.36, 0.44, 0.5];

/** Characters that WinAnsiEncoding cannot represent, with plain-text replacements. */
const TRANSLITERATIONS: Record<string, string> = {
  'Ω': 'ohm',
  'ω': 'omega',
  'α': 'alpha',
  'β': 'beta',
  'γ': 'gamma',
  'δ': 'delta',
  'Δ': 'Delta',
  'θ': 'theta',
  'λ': 'lambda',
  'µ': '\u00b5',
  'μ': '\u00b5',
  'π': 'pi',
  'ρ': 'rho',
  'σ': 'sigma',
  'τ': 'tau',
  'φ': 'phi',
  'ψ': 'psi',
  '≈': '~',
  '∞': 'infinity',
  '√': 'sqrt',
  '≥': '>=',
  '≤': '<=',
  '≠': '!=',
  '→': '->',
  '←': '<-',
  '−': '-',
  '–': '-',
  '—': '-',
  '‘': "'",
  '’': "'",
  '“': '"',
  '”': '"',
  '…': '...',
  '‰': ' per mille',
  '′': "'",
  '″': '"',
  '•': '-',
};

/** Make a string safe for a PDF literal string in WinAnsiEncoding. */
export function pdfText(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\\' || ch === '(' || ch === ')') {
      out += `\\${ch}`;
    } else if (code >= 32 && code <= 126) {
      out += ch;
    } else if (TRANSLITERATIONS[ch] !== undefined) {
      out += TRANSLITERATIONS[ch];
    } else if (code >= 160 && code <= 255) {
      out += ch;
    } else {
      out += '?';
    }
  }
  return out;
}

function charWidthEm(ch: string): number {
  if (ch === ' ') return 0.28;
  if ('iljI.,:;\'!|`'.includes(ch)) return 0.28;
  if ('frt()[]{}"/\\-'.includes(ch)) return 0.36;
  if ('mwMW'.includes(ch)) return 0.83;
  if (ch >= '0' && ch <= '9') return 0.556;
  if (ch >= 'A' && ch <= 'Z') return 0.67;
  if (ch >= 'a' && ch <= 'z') return 0.52;
  return 0.55;
}

/** Approximate Helvetica text width in points. */
export function pdfTextWidth(text: string, size: number): number {
  let width = 0;
  for (const ch of pdfText(text)) width += charWidthEm(ch) * size;
  return width;
}

function wrapText(text: string, size: number, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (pdfTextWidth(word, size) > maxWidth) {
      if (line) {
        lines.push(line);
        line = '';
      }
      let chunk = '';
      for (const ch of word) {
        if (chunk && pdfTextWidth(chunk + ch, size) > maxWidth) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      line = chunk;
      continue;
    }
    const next = line ? `${line} ${word}` : word;
    if (pdfTextWidth(next, size) <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

/** Tick label with enough decimals to tell neighbouring ticks apart. */
function tickLabel(value: number, step: number): string {
  if (!Number.isFinite(value)) return '';
  const decimals = step > 0 ? Math.min(6, Math.max(0, Math.ceil(-Math.log10(step)))) : 3;
  return value.toFixed(decimals);
}

function hexToRgb(hex: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return BLACK;
  const n = Number.parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

class PdfWriter {
  private readonly pages: string[][] = [];
  /** Current baseline of the flowing text, in points from the page bottom. */
  y = PAGE_H - M.top;

  constructor() {
    this.pages.push([]);
    this.put('0 0 0 rg');
  }

  private get ops(): string[] {
    return this.pages[this.pages.length - 1];
  }

  private put(op: string): void {
    this.ops.push(op);
  }

  private static num(n: number): string {
    return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : '0';
  }

  private static rgb(color: RGB): string {
    return `${PdfWriter.num(color[0])} ${PdfWriter.num(color[1])} ${PdfWriter.num(color[2])}`;
  }

  private ensure(height: number): void {
    if (this.y - height < M.bottom) this.newPage();
  }

  private newPage(): void {
    this.pages.push(['0 0 0 rg']);
    this.y = PAGE_H - M.top;
  }

  text(x: number, y: number, str: string, size = 9, bold = false, color: RGB = BLACK): void {
    this.put(`${PdfWriter.rgb(color)} rg`);
    this.put(
      `BT /${bold ? 'F2' : 'F1'} ${PdfWriter.num(size)} Tf 1 0 0 1 ${PdfWriter.num(x)} ${PdfWriter.num(y)} Tm (${pdfText(str)}) Tj ET`,
    );
    this.put('0 0 0 rg');
  }

  /** Rotated text (reads bottom to top), used for the y-axis label. */
  private rotatedText(x: number, y: number, str: string, size: number, color: RGB = BLACK): void {
    this.put(`${PdfWriter.rgb(color)} rg`);
    this.put(`BT /F1 ${PdfWriter.num(size)} Tf 0 1 -1 0 ${PdfWriter.num(x)} ${PdfWriter.num(y)} Tm (${pdfText(str)}) Tj ET`);
    this.put('0 0 0 rg');
  }

  private rule(x1: number, y1: number, x2: number, y2: number, width = 0.7, color: RGB = GREY): void {
    this.put(`${PdfWriter.rgb(color)} RG ${PdfWriter.num(width)} w ${PdfWriter.num(x1)} ${PdfWriter.num(y1)} m ${PdfWriter.num(x2)} ${PdfWriter.num(y2)} l S`);
    this.put(`${PdfWriter.rgb(GREY)} RG 0.7 w`);
  }

  private box(x: number, yBottom: number, width: number, height: number, fill?: RGB): void {
    const path = `${PdfWriter.num(x)} ${PdfWriter.num(yBottom)} ${PdfWriter.num(width)} ${PdfWriter.num(height)} re`;
    if (fill) this.put(`${PdfWriter.rgb(fill)} rg ${path} f 0 0 0 rg`);
    this.put(`${path} S`);
  }

  h1(text: string): void {
    this.ensure(46);
    this.text(M.left, this.y, text, 16, true);
    this.y -= 22;
    this.rule(M.left, this.y, PAGE_W - M.right, this.y, 1, GREY);
    this.y -= 12;
  }

  h2(text: string): void {
    this.ensure(38);
    this.y -= 8;
    this.text(M.left, this.y, text, 11, true);
    this.y -= 16;
  }

  para(text: string, size = 9, bold = false, indent = 0): void {
    const lineH = size * 1.35;
    for (const line of wrapText(text, size, CONTENT_W - indent)) {
      this.ensure(lineH);
      this.text(M.left + indent, this.y, line, size, bold);
      this.y -= lineH;
    }
  }

  bullets(items: string[], size = 8.5): void {
    const lineH = size * 1.35;
    for (const item of items) {
      const lines = wrapText(item, size, CONTENT_W - 12);
      this.ensure(lineH * lines.length);
      lines.forEach((line, i) => {
        if (i === 0) this.text(M.left, this.y, '-', size);
        this.text(M.left + 12, this.y, line, size);
        this.y -= lineH;
      });
    }
  }

  /** Two-column key/value table. */
  kv(entries: Array<[string, string]>): void {
    const size = 8.5;
    const lineH = size * 1.3;
    const keyW = 150;
    const valueW = CONTENT_W - keyW;
    for (const [key, value] of entries) {
      const left = wrapText(key, size, keyW - 8);
      const right = wrapText(value, size, valueW - 8);
      const height = Math.max(left.length, right.length) * lineH + 6;
      this.ensure(height);
      const top = this.y;
      this.box(M.left, top - height, keyW, height, LIGHT_GREY);
      this.box(M.left + keyW, top - height, valueW, height);
      left.forEach((l, i) => this.text(M.left + 4, top - 4 - size - i * lineH, l, size, true));
      right.forEach((l, i) => this.text(M.left + keyW + 4, top - 4 - size - i * lineH, l, size));
      this.y = top - height;
    }
    this.y -= 4;
  }

  table(headers: string[], rows: string[][], widths: number[], size = 7.4): void {
    const pad = 3.5;
    const lineH = size * 1.28;
    const drawRow = (cells: string[], bold: boolean, fill?: RGB): void => {
      const wrapped = cells.map((cell, i) => wrapText(cell, size, widths[i] - 2 * pad));
      const height = Math.max(...wrapped.map((c) => c.length)) * lineH + 2 * pad;
      if (this.y - height < M.bottom) {
        this.newPage();
        drawRow(headers, true, LIGHT_GREY);
      }
      const top = this.y;
      let x = M.left;
      wrapped.forEach((lines, i) => {
        this.box(x, top - height, widths[i], height, fill);
        lines.forEach((line, k) => {
          this.text(x + pad, top - pad - size - k * lineH, line, size, bold);
        });
        x += widths[i];
      });
      this.y = top - height;
    };
    drawRow(headers, true, LIGHT_GREY);
    let shade = false;
    for (const row of rows) {
      drawRow(row, false, shade ? [0.98, 0.985, 0.99] : undefined);
      shade = !shade;
    }
    this.y -= 4;
  }

  /** Vector chart from the same series data as the on-screen SVG graph. */
  graph(opts: ScatterSvgOptions, height = 170): void {
    this.ensure(height + 54);
    this.text(M.left, this.y, opts.title, 9.5, true);
    this.y -= 13;
    let legendX = M.left;
    for (const series of opts.series) {
      const color = hexToRgb(series.color);
      const label = series.label.length > 52 ? `${series.label.slice(0, 49)}...` : series.label;
      this.put(`${PdfWriter.rgb(color)} rg ${PdfWriter.num(legendX)} ${PdfWriter.num(this.y - 1)} 6 6 re f 0 0 0 rg`);
      this.text(legendX + 9, this.y + 1, label, 7.2, false, MUTED);
      legendX += 9 + pdfTextWidth(label, 7.2) + 14;
    }
    this.y -= 12;

    const plotLeft = M.left + 40;
    const plotRight = PAGE_W - M.right - 6;
    const plotTop = this.y;
    const plotBottom = plotTop - height;
    const plotW = plotRight - plotLeft;
    const plotH = height;

    const points = opts.series
      .flatMap((s) => s.points)
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    const [x0, x1] = points.length > 0 ? niceBounds(Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))) : [0, 1];
    const [y0, y1] = points.length > 0 ? niceBounds(Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))) : [0, 1];
    const sx = (x: number) => plotLeft + ((x - x0) / (x1 - x0 || 1)) * plotW;
    const sy = (y: number) => plotTop - ((y - y0) / (y1 - y0 || 1)) * plotH;

    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const yv = y0 + ((y1 - y0) * i) / ticks;
      const yp = sy(yv);
      this.rule(plotLeft, yp, plotRight, yp, 0.4, [0.92, 0.94, 0.96]);
      const label = tickLabel(yv, (y1 - y0) / ticks);
      this.text(plotLeft - 4 - pdfTextWidth(label, 7), yp - 2.5, label, 7, false, MUTED);
      const xv = x0 + ((x1 - x0) * i) / ticks;
      const xp = sx(xv);
      const xLabel = tickLabel(xv, (x1 - x0) / ticks);
      this.text(xp - pdfTextWidth(xLabel, 7) / 2, plotBottom - 9, xLabel, 7, false, MUTED);
    }

    this.rule(plotLeft, plotBottom, plotRight, plotBottom, 1, AXIS);
    this.rule(plotLeft, plotTop, plotLeft, plotBottom, 1, AXIS);

    for (const series of opts.series) {
      const color = hexToRgb(series.color);
      const pts = series.points.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
      if (pts.length === 0) continue;
      if (series.line && pts.length > 1) {
        const path = pts.map((p, i) => `${PdfWriter.num(sx(p[0]))} ${PdfWriter.num(sy(p[1]))} ${i === 0 ? 'm' : 'l'}`).join(' ');
        this.put(`${PdfWriter.rgb(color)} RG 1.1 w ${path} S ${PdfWriter.rgb(GREY)} RG 0.7 w`);
      }
      for (const p of pts) {
        const px = sx(p[0]) - 1.4;
        const py = sy(p[1]) - 1.4;
        this.put(`${PdfWriter.rgb(color)} rg ${PdfWriter.num(px)} ${PdfWriter.num(py)} 2.8 2.8 re f 0 0 0 rg`);
      }
    }

    if (points.length === 0) {
      const msg = 'No data yet';
      this.text(plotLeft + plotW / 2 - pdfTextWidth(msg, 8) / 2, plotTop - plotH / 2, msg, 8, false, MUTED);
    }

    const xLabelPos = plotLeft + plotW / 2 - pdfTextWidth(opts.xLabel, 7.5) / 2;
    this.text(xLabelPos, plotBottom - 21, opts.xLabel, 7.5, false, MUTED);
    this.rotatedText(M.left + 8, plotBottom + plotH / 2 - pdfTextWidth(opts.yLabel, 7.5) / 2, opts.yLabel, 7.5, MUTED);
    this.y = plotBottom - 30;
  }

  spacer(height: number): void {
    this.y -= height;
  }

  /** Serialise the document. Returns Latin-1 bytes (single byte per character). */
  finish(footerNote: string): Uint8Array {
    const pageCount = this.pages.length;
    this.pages.forEach((ops, i) => {
      ops.push(`${PdfWriter.rgb(GREY)} RG 0.5 w ${PdfWriter.num(M.left)} 44 m ${PdfWriter.num(PAGE_W - M.right)} 44 l S`);
      ops.push(
        `${PdfWriter.rgb(MUTED)} rg BT /F1 7 Tf 1 0 0 1 ${PdfWriter.num(M.left)} 33 Tm (${pdfText(footerNote)}) Tj ET 0 0 0 rg`,
      );
      ops.push(
        `${PdfWriter.rgb(MUTED)} rg BT /F1 7 Tf 1 0 0 1 ${PdfWriter.num(PAGE_W - M.right - 52)} 33 Tm (${pdfText(
          `Page ${i + 1} of ${pageCount}`,
        )}) Tj ET 0 0 0 rg`,
      );
    });

    let body = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
    const offsets: number[] = [];
    const addObject = (content: string): void => {
      const id = offsets.length + 1;
      offsets.push(body.length);
      body += `${id} 0 obj\n${content}\nendobj\n`;
    };

    const pageIds = this.pages.map((_, i) => 6 + 2 * i);
    addObject('<< /Type /Catalog /Pages 2 0 R >>');
    addObject(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`);
    addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    this.pages.forEach((ops, i) => {
      const content = ops.join('\n');
      addObject(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      addObject(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${
          5 + 2 * i
        } 0 R >>`,
      );
    });

    const xrefStart = body.length;
    const count = offsets.length + 1;
    let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
    for (const offset of offsets) xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
    body += xref;
    body += `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

    const bytes = new Uint8Array(body.length);
    for (let i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 0xff;
    return bytes;
  }
}

export interface PdfReportInput extends Omit<ReportInput, 'graphSvg' | 'theoryExcerptHtml'> {
  /** Graph series (the same data as the on-screen SVG graph). */
  graph?: ScatterSvgOptions;
}

function valueWithUncertainty(value: number, uncertainty: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'not defined';
  if (uncertainty !== null && Number.isFinite(uncertainty) && uncertainty > 0) {
    return formatWithUncertainty(value, uncertainty);
  }
  return Number(value.toPrecision(5)).toString();
}

/**
 * Build the PDF report. Sections mirror the HTML report: simulated conditions,
 * modelled measurements, calculated results, graph, assumptions and
 * limitations, reproducibility record.
 */
export function buildReportPdf(input: PdfReportInput): Uint8Array {
  const { run } = input;
  const w = new PdfWriter();

  w.h1(input.experimentTitle);
  w.para(
    `Experiment id: ${input.experimentId} - version ${input.experimentVersion} - run ${run.id} - generated ${input.generatedAt}`,
    8.5,
  );
  w.para(
    `Validation status: ${input.validationStatus} - Solver: ${input.solverId} v${input.solverVersion} - App: OpenLab 3D ${input.appVersion} - Seed: ${run.seed} - dt: ${run.dt} s`,
    8.5,
    true,
  );

  w.h2('1. Run and simulation conditions (simulated)');
  const params = Object.entries(run.snapshot.params);
  if (params.length === 0) w.para('No parameters recorded.');
  else w.kv(params.map(([key, value]) => [key, String(value)]));

  w.h2(`2. Raw measurements (measured with a modelled instrument) - ${run.measurements.length}`);
  if (run.measurements.length === 0) {
    w.para('No measurements recorded.');
  } else {
    w.table(
      ['ID', 'Tag', 'Quantity', 'Reading', 'Unit', 'Std. unc.', 'Method', 'Notes'],
      run.measurements.map((m) => [
        m.id,
        m.tag,
        m.quantity,
        m.rawValue === null ? 'over-range' : String(m.rawValue),
        m.unit,
        Number(m.standardUncertainty.toPrecision(3)).toString(),
        m.method,
        m.notes,
      ]),
      [40, 44, 78, 48, 26, 42, 40, 176],
    );
  }
  w.para(
    'Readings come from instrument models (gain, bias, noise, quantisation) applied to the simulated state. They are simulated observations, not readings from a physical instrument.',
    8,
  );

  w.h2(`3. Calculated results (derived from the raw measurements) - ${run.results.length}`);
  if (run.results.length === 0) {
    w.para('No analysis results.');
  } else {
    w.table(
      ['Quantity', 'Result', 'Formula / relation', 'Method', 'Inputs', 'Notes'],
      run.results.map((r) => [
        r.label,
        `${valueWithUncertainty(r.value, r.standardUncertainty)} ${r.unit === '1' ? '' : r.unit}`.trim(),
        r.formula,
        r.method,
        r.inputs.join(', '),
        r.notes ?? '',
      ]),
      [96, 84, 112, 62, 70, 70],
    );
  }

  if (input.graph) {
    w.h2('4. Graph');
    w.graph(input.graph);
  }

  const assumptionsSection = input.graph ? 5 : 4;
  w.h2(`${assumptionsSection}. Assumptions and limitations (assumed)`);
  w.para('Simulation assumptions', 9, true);
  w.bullets(input.assumptions);
  w.para('Known limitations of this simulation', 9, true);
  w.bullets(input.limitations);

  w.h2(`${assumptionsSection + 1}. Reproducibility record`);
  const userEvents = run.snapshot.events.filter((e) => e.source === 'user').length;
  w.para(
    `To reproduce this run, use the same experiment version, solver version, seed, dt, parameters and the recorded user actions (${userEvents} user events, ${run.snapshot.events.length} total events). Values labelled "measured" are simulated instrument readings; values labelled "calculated" are derived from them; "assumed" values are model inputs.`,
    8.5,
  );

  return w.finish(`OpenLab 3D report - ${input.experimentTitle} - simulated instrument readings (validation status: ${input.validationStatus})`);
}

/** Number of pages in a PDF produced by `buildReportPdf` (test helper). */
export function countPdfPages(bytes: Uint8Array): number {
  const text = new TextDecoder('latin1').decode(bytes);
  const match = /\/Type \/Pages[\s\S]*?\/Count (\d+)/.exec(text);
  return match ? Number(match[1]) : 0;
}
