/**
 * Manual table-proof group editing over an append-only snapshot history.
 *
 * Shapes:
 * - History: Snapshot[]
 * - Snapshot: Group[]
 * - Group: PageId[] (ordered page ids)
 *
 * @typedef {string} PageId
 * @typedef {PageId[]} Group
 * @typedef {Group[]} Snapshot
 * @typedef {Snapshot[]} History
 * @typedef {'join' | 'split' | 'undo'} ProofAction
 */

const ACTIONS = new Set(['join', 'split', 'undo']);

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isHistory(value) {
  return Array.isArray(value)
    && value.length > 0
    && value.every((snapshot) => Array.isArray(snapshot) && snapshot.every(
      (group) => Array.isArray(group) && group.every((page) => typeof page === 'string'),
    ));
}

/**
 * @param {History} history
 * @returns {History}
 */
function cloneHistory(history) {
  return history.map((snapshot) => snapshot.map((group) => [...group]));
}

/**
 * Apply one manual proof action and return a new history. Join merges the
 * first adjacent group pair ending in `left` and starting with `right`; split
 * cuts the first group between adjacent `left` and `right` pages; undo drops
 * the latest snapshot but never the initial one.
 *
 * @param {History} history
 * @param {PageId} [left] - page ending the left group / preceding the split
 * @param {PageId} [right] - page starting the right group / following the split
 * @param {ProofAction} action
 * @returns {History} new history whose latest snapshot is the applied result
 * @throws {TypeError} when history, page ids, or action are invalid
 * @throws {RangeError} when no adjacent pair matches
 */
export function proofSplit(history, left, right, action) {
  if (!isHistory(history)) {
    throw new TypeError('history must be a non-empty array of snapshots of page-id groups');
  }
  if (!ACTIONS.has(action)) {
    throw new TypeError(`unsupported action: ${String(action)}`);
  }

  if (action === 'undo') {
    return cloneHistory(history.length > 1 ? history.slice(0, -1) : history);
  }

  if (typeof left !== 'string' || typeof right !== 'string') {
    throw new TypeError('left and right must be page ids');
  }

  const snapshot = history[history.length - 1];

  if (action === 'join') {
    const index = snapshot.findIndex((group, i) => i + 1 < snapshot.length
      && group[group.length - 1] === left
      && snapshot[i + 1][0] === right);
    if (index === -1) {
      throw new RangeError(`no adjacent groups ending "${left}" and starting "${right}"`);
    }
    const next = snapshot.map((group) => [...group]);
    next.splice(index, 2, [...next[index], ...next[index + 1]]);
    return [...cloneHistory(history), next];
  }

  let groupIndex = -1;
  let pageIndex = -1;
  snapshot.forEach((group, gi) => {
    if (groupIndex !== -1) return;
    const pi = group.findIndex((page, i) => i + 1 < group.length
      && page === left
      && group[i + 1] === right);
    if (pi !== -1) {
      groupIndex = gi;
      pageIndex = pi;
    }
  });
  if (groupIndex === -1) {
    throw new RangeError(`no adjacent pages "${left}" and "${right}" in one group`);
  }

  const next = snapshot.flatMap((group, gi) => (gi === groupIndex
    ? [group.slice(0, pageIndex + 1), group.slice(pageIndex + 1)]
    : [[...group]]));
  return [...cloneHistory(history), next];
}
