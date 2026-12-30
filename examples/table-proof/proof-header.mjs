/**
 * Suggest rows that may repeat the header.
 *
 * @param {string[]} header - Header cells; blank cells act as wildcards.
 * @param {string[][]} rows - Table body rows.
 * @returns {number[]} 1-based indices of candidate repeated headers.
 */
export function proofHeader(header, rows) {
  if (!Array.isArray(header) || !Array.isArray(rows)) return [];

  const normalize = (value) =>
    typeof value === "string"
      ? value.trim().replace(/\s+/g, " ").toLowerCase()
      : "";

  const required = header.map(normalize);
  if (!required.some(Boolean)) return [];

  const matches = [];
  rows.forEach((row, index) => {
    if (!Array.isArray(row)) return;
    if (required.every((cell, cellIndex) => !cell || normalize(row[cellIndex]) === cell)) {
      matches.push(index + 1);
    }
  });
  return matches;
}
