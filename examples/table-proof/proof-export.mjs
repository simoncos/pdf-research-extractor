/**
 * @typedef {'header'|'unit'|'width'|'continuation'|'footnote'} ProofKind
 */

/**
 * @typedef {'open'|'resolved'} ProofState
 */

/**
 * @typedef {object} ProofRow
 * @property {string} table
 * @property {number} page
 * @property {number} row
 * @property {ProofKind} kind
 * @property {ProofState} state
 */

/**
 * @typedef {object} ProofExportRow
 * @property {number} table
 * @property {number} page
 * @property {number} row
 * @property {ProofKind} kind
 * @property {ProofState} state
 */

const KINDS = new Set(['header', 'unit', 'width', 'continuation', 'footnote']);
const STATES = new Set(['open', 'resolved']);

/**
 * Build handoff review rows containing only a temporary table number, page,
 * row, kind and state. Table strings are remapped to sequential integers by
 * first appearance; extra input fields (cell values, paths, text) are dropped.
 *
 * @param {ReadonlyArray<Record<string, unknown>>} rows
 * @returns {ProofExportRow[]}
 * @throws {TypeError} if the input or any record is invalid
 */
export function proofExport(rows) {
  if (!Array.isArray(rows)) {
    throw new TypeError('rows must be an array');
  }

  /** @type {Map<string, number>} */
  const tableNumbers = new Map();

  return Array.from(rows, (entry, index) => {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new TypeError(`rows[${index}] must be an object`);
    }

    const { table, page, row, kind, state } = entry;

    if (typeof table !== 'string' || table.trim() === '') {
      throw new TypeError(`rows[${index}].table must be a non-empty string`);
    }
    if (!Number.isInteger(page) || page <= 0) {
      throw new TypeError(`rows[${index}].page must be a positive integer`);
    }
    if (!Number.isInteger(row) || row <= 0) {
      throw new TypeError(`rows[${index}].row must be a positive integer`);
    }
    if (!KINDS.has(/** @type {ProofKind} */ (kind))) {
      throw new TypeError(`rows[${index}].kind must be one of ${[...KINDS].join('/')}`);
    }
    if (!STATES.has(/** @type {ProofState} */ (state))) {
      throw new TypeError(`rows[${index}].state must be one of ${[...STATES].join('/')}`);
    }

    let number = tableNumbers.get(table);
    if (number === undefined) {
      number = tableNumbers.size + 1;
      tableNumbers.set(table, number);
    }

    return {
      table: number,
      page,
      row,
      kind: /** @type {ProofKind} */ (kind),
      state: /** @type {ProofState} */ (state),
    };
  });
}
