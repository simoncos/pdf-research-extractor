/**
 * @typedef {object} TablePage
 * @property {string} doc Document identifier shared by pages of one file.
 * @property {number|string} page Page number holding the table.
 * @property {string[]} header Header cells in column order.
 */

/**
 * @typedef {object} ContinueEvidence
 * @property {boolean} adjacent Same document and consecutive pages.
 * @property {boolean} width Equal, nonzero header count.
 * @property {number} matching Aligned equal nonblank normalized cells.
 */

/**
 * Normalize one header cell for comparison.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeCell(value) {
  return typeof value === 'string'
    ? value.trim().replace(/\s+/g, ' ').toLowerCase()
    : '';
}

/**
 * Gather evidence that table `b` may continue table `a` across a page
 * break. Evidence only: nothing is merged, mutated or persisted.
 *
 * @param {TablePage} a
 * @param {TablePage} b
 * @returns {ContinueEvidence}
 */
export function proofContinue(a, b) {
  const adjacent =
    a?.doc === b?.doc && Math.abs(Number(a?.page) - Number(b?.page)) === 1;

  const headerA = Array.isArray(a?.header) ? a.header : [];
  const headerB = Array.isArray(b?.header) ? b.header : [];
  const width = headerA.length > 0 && headerA.length === headerB.length;

  const cellsA = headerA.map(normalizeCell);
  const cellsB = headerB.map(normalizeCell);
  let matching = 0;
  const aligned = Math.min(cellsA.length, cellsB.length);
  for (let i = 0; i < aligned; i += 1) {
    if (cellsA[i] !== '' && cellsA[i] === cellsB[i]) matching += 1;
  }

  return { adjacent, width, matching };
}
