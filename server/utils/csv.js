/**
 * csv.js - CSV helpers for the municipality export.
 *
 * - Every value is put in quotes and inner quotes are doubled (RFC 4180).
 * - Values starting with = + - @ (or tab / carriage return) get a leading
 *   apostrophe, so a spreadsheet does not run them as formulas ("CSV
 *   injection"). This matters because descriptions are written by users.
 * - A UTF-8 BOM at the start makes Excel show č, ć, š, đ, ž correctly.
 *
 * Uses: no other file of the project
 * Used by: server/controllers/adminController.js, tests/unit/server-utils.test.js
 */

const FORMULA_START = /^[=+\-@\t\r]/; // a regular expression: ^ = at the start, [ ] = one of these characters; "\-" is a real minus, \t a tab, \r a carriage return. /.../ = a pattern that a text can be compared with. const = a name whose value is set once

/**
 * Turn one value into a safe CSV cell.
 * @param {*} value text, number, Date, null ...
 * @returns {string} the quoted cell, e.g. "IUS Parking A"
 * Used by: tests/unit/server-utils.test.js
 */
export function csvCell(value) { // used by toCsv below and by the unit tests. export = other files may import it
  if (value === null || value === undefined) return '""'; // "||" = or: no value gives an empty cell, written as two quotes. || = or. === = is exactly the same
  let text = value instanceof Date ? value.toISOString() : String(value); // instanceof asks whether it is a Date; toISOString gives 2026-12-21T10:00:00.000Z. Everything else becomes text with String(). a ? b : c = if a is true take b, otherwise c. let = a name whose value may change later
  if (FORMULA_START.test(text)) text = `'${text}`; // put an apostrophe in front, so Excel shows "=1+1" as text and does not calculate it. .test() = does the text fit the pattern?. `text ${value}` = a text with values put into it
  return `"${text.replaceAll('"', '""')}"`; // replaceAll doubles every quote inside, as the CSV rules demand; then quotes are placed around the whole text. return = the result of the function
} // end of csvCell: } ends the function csvCell

/**
 * Build a whole CSV file.
 * @param {Array<object>} rows the data rows
 * @param {Array<{header: string, value: (row: object) => any}>} columns column titles and how to read each value
 * @returns {string} the CSV text (with BOM and Windows line endings)
 * Used by: server/controllers/adminController.js, tests/unit/server-utils.test.js
 */
export function toCsv(rows, columns) { // used by adminController.js for the monthly export
  const lines = [columns.map((c) => csvCell(c.header)).join(',')]; // map turns each column into its title as a safe cell; join(',') puts them in one line. The outer [ ] starts the list of lines with it. .join() makes one text of a list. .map() makes a new list by doing something with every element
  for (const row of rows) { // one more line for every row from the database. for (... of list) = do this once for every element
    lines.push(columns.map((c) => csvCell(c.value(row))).join(',')); // c.value is a function that takes the right value out of the row; push adds the finished line to the end of the list. .push() adds something at the end of the list. (x) => y = a short function: it gets x and gives back y
  } // end of the loop: } ends the loop
  return `﻿${lines.join('\r\n')}\r\n`; // an invisible BOM character first (so Excel recognises č, ć, š, đ, ž), then all lines separated by \r\n, and a line break at the end
} // end of toCsv: } ends the function toCsv
