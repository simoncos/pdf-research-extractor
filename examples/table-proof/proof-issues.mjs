/**
 * Proof-issue list logic: apply one resolve/reopen action and report totals.
 * Pure and dependency free; the input rows are never mutated.
 *
 * @typedef {'open' | 'resolved'} IssueState
 * @typedef {{ id: string | number, state: IssueState }} IssueRow
 * @typedef {'none' | 'resolve' | 'reopen'} IssueAction
 * @typedef {{ rows: IssueRow[], open: number, total: number }} IssueSnapshot
 */

const ACTIONS = new Set(['none', 'resolve', 'reopen']);

/**
 * @param {IssueRow[]} rows
 * @param {number} index Zero-based action target; ignored for "none".
 * @param {IssueAction} action
 * @returns {IssueSnapshot}
 */
export function proofIssues(rows, index = -1, action = 'none') {
  if (!ACTIONS.has(action)) {
    throw new TypeError(`Unsupported proof-issue action: ${String(action)}`);
  }

  const source = Array.isArray(rows) ? rows : [];
  const next = Array.from(source, (row) => ({
    id: row?.id,
    state: row?.state === 'resolved' ? 'resolved' : 'open',
  }));

  if (action !== 'none') {
    if (!Number.isInteger(index) || index < 0 || index >= next.length) {
      throw new RangeError(`Proof-issue index out of range: ${String(index)}`);
    }
    next[index] = { ...next[index], state: action === 'resolve' ? 'resolved' : 'open' };
  }

  return {
    rows: next,
    total: next.length,
    open: next.reduce((count, row) => (row.state === 'open' ? count + 1 : count), 0),
  };
}
