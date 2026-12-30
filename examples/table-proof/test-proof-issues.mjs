import test from 'node:test';
import assert from 'node:assert/strict';
import { proofIssues } from './proof-issues.mjs';

const fixture = () => [
  { id: 'issue-17', state: 'open' },
  { id: 'issue-21', state: 'resolved' },
  { id: 'issue-34', state: 'open' },
  { id: 'issue-48', state: 'open' },
];

test('counts every row and preserves order and ids when no action is applied', () => {
  const result = proofIssues(fixture(), 99, 'none');
  assert.equal(result.total, 4);
  assert.equal(result.open, 3);
  assert.deepEqual(result.rows.map((row) => row.id), ['issue-17', 'issue-21', 'issue-34', 'issue-48']);
  assert.deepEqual(result.rows.map((row) => row.state), ['open', 'resolved', 'open', 'open']);
});

test('never mutates the input rows', () => {
  const rows = fixture();
  const before = structuredClone(rows);
  const result = proofIssues(rows, 2, 'resolve');
  assert.deepEqual(rows, before);
  assert.notEqual(result.rows, rows);
  assert.notEqual(result.rows[2], rows[2]);
});

test('resolve closes the issue at the index and keeps the total', () => {
  const result = proofIssues(fixture(), 2, 'resolve');
  assert.equal(result.rows[2].state, 'resolved');
  assert.equal(result.rows[2].id, 'issue-34');
  assert.equal(result.open, 2);
  assert.equal(result.total, 4);
  assert.deepEqual(result.rows.map((row) => row.id), ['issue-17', 'issue-21', 'issue-34', 'issue-48']);
});

test('reopen restores a resolved issue and stays traceable', () => {
  const result = proofIssues(fixture(), 1, 'reopen');
  assert.equal(result.rows[1].state, 'open');
  assert.equal(result.rows[1].id, 'issue-21');
  assert.equal(result.open, 4);
  assert.equal(result.total, 4);
  assert.deepEqual(result.rows[0], { id: 'issue-17', state: 'open' });
});

test('resolve and reopen are idempotent', () => {
  const once = proofIssues(fixture(), 2, 'resolve');
  const twice = proofIssues(once.rows, 2, 'resolve');
  assert.deepEqual(twice.rows, once.rows);
  assert.equal(twice.open, once.open);
  assert.equal(twice.total, once.total);

  const reopened = proofIssues(once.rows, 2, 'reopen');
  const reopenedTwice = proofIssues(reopened.rows, 2, 'reopen');
  assert.deepEqual(reopenedTwice.rows, reopened.rows);
  assert.equal(reopenedTwice.open, reopened.open);
});

test('rejects an index outside the list when an action is applied', () => {
  assert.throws(() => proofIssues(fixture(), -1, 'resolve'), RangeError);
  assert.throws(() => proofIssues(fixture(), 4, 'resolve'), RangeError);
  assert.throws(() => proofIssues(fixture(), 1.5, 'reopen'), RangeError);
  assert.throws(() => proofIssues(fixture(), Number.NaN, 'reopen'), RangeError);
});

test('rejects an unknown action', () => {
  assert.throws(() => proofIssues(fixture(), 0, 'delete'), TypeError);
});

test('handles an empty list', () => {
  assert.deepEqual(proofIssues([], -1, 'none'), { rows: [], open: 0, total: 0 });
});
