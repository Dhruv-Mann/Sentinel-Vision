type Cell = string | number;

/**
 * Quote one CSV cell.
 *
 * Cells that start with = + - @ are run as formulas by Excel and Sheets, so
 * they get a leading apostrophe. Numbers are ours and are written as they are.
 */
function escapeCell(value: Cell): string {
  if (typeof value === "number") return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** The leading BOM makes Excel read the file as UTF-8 ("São Paulo"). */
export function toCsv(rows: Cell[][]): string {
  return "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}
