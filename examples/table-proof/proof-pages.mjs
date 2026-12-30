/**
 * Locate a table row in a document.
 *
 * @param {Array<{doc: string, id: string, page: number, rows: number}>} tables
 * @param {string} doc
 * @param {string} id
 * @param {number} row
 * @returns {{page: number, row: number}|null}
 */
export function proofPages(tables, doc, id, row) {
  if (!Array.isArray(tables) || typeof doc !== 'string' || typeof id !== 'string') {
    return null;
  }
  if (!Number.isInteger(row) || row < 1) {
    return null;
  }

  const matches = tables.filter(
    (table) =>
      table !== null &&
      typeof table === 'object' &&
      table.doc === doc &&
      table.id === id,
  );
  if (matches.length !== 1) {
    return null;
  }

  const table = matches[0];
  if (!Number.isInteger(table.page) || table.page < 1) {
    return null;
  }
  if (!Number.isInteger(table.rows) || table.rows < 1 || row > table.rows) {
    return null;
  }

  return { page: table.page, row };
}
