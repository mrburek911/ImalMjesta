/**
 * csv.js - CSV helpers for the municipality export.
 *
 * - Every value is put in quotes and inner quotes are doubled (RFC 4180).
 * - Values starting with = + - @ (or tab / carriage return) get a leading
 *   apostrophe, so a spreadsheet does not run them as formulas ("CSV
 *   injection"). This matters because descriptions are written by users.
 * - A UTF-8 BOM at the start makes Excel show č, ć, š, đ, ž correctly.
 */

const FORMULA_START = /^[=+\-@\t\r]/; // characters that make Excel/LibreOffice treat a cell as a formula

/**
 * Turn one value into a safe CSV cell.
 * @param {*} value text, number, Date, null ...
 * @returns {string} the quoted cell, e.g. "IUS Parking A"
 */
export function csvCell(value) { // used for every cell
  if (value === null || value === undefined) return '""'; // empty cell
  let text = value instanceof Date ? value.toISOString() : String(value); // dates in ISO format, everything else as text
  if (FORMULA_START.test(text)) text = `'${text}`; // neutralise a possible formula
  return `"${text.replaceAll('"', '""')}"`; // wrap in quotes, double any quote inside
} // end of csvCell

/**
 * Build a whole CSV file.
 * @param {Array<object>} rows the data rows
 * @param {Array<{header: string, value: (row: object) => any}>} columns column titles and how to read each value
 * @returns {string} the CSV text (with BOM and Windows line endings)
 */
export function toCsv(rows, columns) { // used by the admin export
  const lines = [columns.map((c) => csvCell(c.header)).join(',')]; // first line: the column titles
  for (const row of rows) { // one line per data row
    lines.push(columns.map((c) => csvCell(c.value(row))).join(',')); // read each column's value and join with commas
  } // end of the loop
  return `﻿${lines.join('\r\n')}\r\n`; // BOM + lines separated by CRLF + final line ending
} // end of toCsv
