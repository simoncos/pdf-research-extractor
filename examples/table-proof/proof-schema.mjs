/**
 * Structural issue found in an extracted table.
 *
 * @typedef {{index: number, kind: 'duplicate' | 'page' | 'width'}} ProofIssue
 */

/**
 * @typedef {object} ProofTable
 * @property {unknown} id   Table identifier, compared across all tables.
 * @property {unknown} page Page number, expected to be a positive integer.
 * @property {unknown} header Expected column names.
 * @property {unknown} rows   Expected rows of cells.
 */

/**
 * Checks extracted tables for duplicate ids, invalid pages and width problems.
 * Missing or malformed fields never throw; they are reported as issues instead.
 * Issues are emitted in table order, and per table as duplicate, page, width.
 *
 * @param {ProofTable[]} tables
 * @returns {ProofIssue[]}
 */
export function proofSchema(tables) {
  /** @type {ProofIssue[]} */
  const issues = [];
  if (!Array.isArray(tables)) return issues;

  /** @type {Map<unknown, boolean>} */
  const seenIds = new Map();

  tables.forEach((table, index) => {
    const record = table !== null && typeof table === 'object' ? table : {};

    // Duplicate ids are reported from the second occurrence onwards.
    if (record.id !== undefined && record.id !== null) {
      if (seenIds.has(record.id)) {
        issues.push({ index, kind: 'duplicate' });
      } else {
        seenIds.set(record.id, true);
      }
    }

    // Pages must be positive integers.
    if (!Number.isInteger(record.page) || record.page <= 0) {
      issues.push({ index, kind: 'page' });
    }

    // Header must be a string array and every row must share its width.
    const header = record.header;
    const headerOk = Array.isArray(header)
      && header.every((cell) => typeof cell === 'string');
    const widthOk = headerOk
      && Array.isArray(record.rows)
      && record.rows.every(
        (row) => Array.isArray(row)
          && row.length === header.length
          && row.every((cell) => typeof cell === 'string'),
      );

    if (!widthOk) {
      issues.push({ index, kind: 'width' });
    }
  });

  return issues;
}
