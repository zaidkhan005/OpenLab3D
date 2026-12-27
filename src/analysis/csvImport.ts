import type { MeasurementRecord } from '../core/measurement';

/**
 * Import of measured readings from a CSV file (backlog B-10, FR-28).
 *
 * The importer reads the same columns that `measurementsToCSV` writes, so a
 * data set exported on one device can be opened on another. Unknown columns are
 * ignored. A row that has a non-numeric value in a numeric column is skipped
 * and reported in `warnings`; it is never silently changed.
 */

export interface CsvImportResult {
  records: MeasurementRecord[];
  /** Rows that were skipped, with the reason. */
  warnings: string[];
}

/** Split CSV text into rows and cells, following RFC 4180 quoting. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"' && cell === '') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      // Ignore; the newline that follows ends the row.
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function field(row: Record<string, string>, ...names: string[]): string {
  for (const name of names) {
    const value = row[name];
    if (value !== undefined && value !== '') return value;
  }
  return '';
}

function toNumber(text: string, what: string): number {
  const value = Number(text);
  if (!Number.isFinite(value)) throw new Error(`${what} "${text}" is not a number`);
  return value;
}

/**
 * Parse measurement records. `runId` is left empty (the caller stamps it when a
 * run record is made).
 * @throws if the file has no header, lacks a required column, or holds no valid row.
 */
export function parseMeasurementsCsv(text: string): CsvImportResult {
  const rows = parseCsvRows(text);
  if (rows.length === 0) throw new Error('the file is empty');
  const header = rows[0].map((h) => h.trim().toLowerCase());
  if (!header.includes('tag') && !header.includes('quantity')) {
    throw new Error('no "tag" or "quantity" column: this is not a measurements CSV exported by OpenLab 3D');
  }
  if (!header.includes('rawvalue') && !header.includes('value')) {
    throw new Error('no "rawValue" column: this is not a measurements CSV exported by OpenLab 3D');
  }

  const records: MeasurementRecord[] = [];
  const warnings: string[] = [];
  for (let r = 1; r < rows.length; r++) {
    if (rows[r].length !== header.length) {
      warnings.push(`row ${r + 1}: ${rows[r].length} columns, expected ${header.length}; skipped`);
      continue;
    }
    const raw: Record<string, string> = {};
    header.forEach((name, i) => {
      raw[name] = rows[r][i].trim();
    });
    try {
      const rawValueText = field(raw, 'rawvalue', 'value');
      const quantity = field(raw, 'quantity') || 'imported';
      const tag = field(raw, 'tag') || quantity;
      const unit = field(raw, 'unit');
      if (unit === '') throw new Error('the "unit" column is empty');
      const methodText = field(raw, 'method');
      const record: MeasurementRecord = {
        id: field(raw, 'id') || `m-${records.length + 1}`,
        runId: '',
        simTime: field(raw, 'simtime_s', 'simtime', 'time') === '' ? 0 : toNumber(field(raw, 'simtime_s', 'simtime', 'time'), 'simTime'),
        instrumentId: field(raw, 'instrument') || 'imported.unknown',
        instrumentVersion: 'imported',
        quantity,
        unit,
        rawValue: rawValueText === '' ? null : Number(rawValueText),
        resolution: field(raw, 'resolution') === '' ? 0 : toNumber(field(raw, 'resolution'), 'resolution'),
        standardUncertainty:
          field(raw, 'standarduncertainty', 'uncertainty') === ''
            ? 0
            : toNumber(field(raw, 'standarduncertainty', 'uncertainty'), 'standardUncertainty'),
        method: methodText === 'auto' ? 'auto' : 'user-read',
        notes: field(raw, 'notes') || 'imported from CSV',
        tag,
      };
      if (record.rawValue !== null && !Number.isFinite(record.rawValue)) throw new Error(`"${rawValueText}" is not a number`);
      records.push(record);
    } catch (e) {
      warnings.push(`row ${r + 1}: ${(e as Error).message}; skipped`);
    }
  }

  if (records.length === 0) throw new Error('no valid measurement rows were found');
  return { records, warnings };
}
