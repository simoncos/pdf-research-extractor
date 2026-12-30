import test from 'node:test';
import assert from 'node:assert/strict';
import { proofPages } from './proof-pages.mjs';

const tables = [
  { doc: 'paper-a', id: 't1', page: 3, rows: 5 },
  { doc: 'paper-b', id: 't1', page: 7, rows: 2 },
];

test('returns page and row for a unique doc+id match', () => {
  assert.deepEqual(proofPages(tables, 'paper-a', 't1', 2), { page: 3, row: 2 });
  assert.deepEqual(proofPages(tables, 'paper-b', 't1', 1), { page: 7, row: 1 });
});

test('the same table id in another document does not match', () => {
  assert.equal(proofPages(tables, 'paper-c', 't1', 1), null);
  assert.equal(proofPages(tables, 'paper-a', 't2', 1), null);
});

test('rejects an ambiguous duplicate doc+id', () => {
  const duplicated = [
    ...tables,
    { doc: 'paper-a', id: 't1', page: 9, rows: 5 },
  ];
  assert.equal(proofPages(duplicated, 'paper-a', 't1', 1), null);
});

test('rejects page values that are not positive integers', () => {
  for (const page of [0, -1, 1.5, '2', NaN, null]) {
    const invalid = [{ doc: 'paper-a', id: 't1', page, rows: 3 }];
    assert.equal(proofPages(invalid, 'paper-a', 't1', 1), null, `page ${String(page)}`);
  }
});

test('rejects row counts that are not positive integers', () => {
  for (const rows of [0, -2, 2.5, '3', NaN, undefined]) {
    const invalid = [{ doc: 'paper-a', id: 't1', page: 1, rows }];
    assert.equal(proofPages(invalid, 'paper-a', 't1', 1), null, `rows ${String(rows)}`);
  }
});

test('accepts only a 1-based integer row within the table', () => {
  for (const row of [0, -1, 1.5, 6, NaN, '2']) {
    assert.equal(proofPages(tables, 'paper-a', 't1', row), null, `row ${String(row)}`);
  }
  assert.deepEqual(proofPages(tables, 'paper-a', 't1', 5), { page: 3, row: 5 });
});

test('tolerates malformed table entries but rejects malformed lookups', () => {
  assert.deepEqual(proofPages([null, ...tables], 'paper-a', 't1', 1), {
    page: 3,
    row: 1,
  });
  assert.equal(proofPages(null, 'paper-a', 't1', 1), null);
  assert.equal(proofPages(tables, null, 't1', 1), null);
  assert.equal(proofPages(tables, 'paper-a', 't1', '1'), null);
});
