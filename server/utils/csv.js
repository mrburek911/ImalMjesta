/**
 * CSV helpers for the municipality export.
 *
 * - Every value is quoted and inner quotes are doubled (RFC 4180).
 * - Values starting with = + - @ (or tab/CR) get a leading apostrophe so a
 *   spreadsheet does not run them as formulas ("CSV injection"), because
 *   descriptions are written by users.
 * - A UTF-8 BOM makes Excel show č, ć, š, đ, ž correctly.
 */

const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value) {
  if (value === null || value === undefined) return '""';
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

/** columns: [{ header: 'Zone', value: (row) => row.name }, ...] */
export function toCsv(rows, columns) {
  const lines = [columns.map((c) => csvCell(c.header)).join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => csvCell(c.value(row))).join(','));
  }
  return `﻿${lines.join('\r\n')}\r\n`;
}
