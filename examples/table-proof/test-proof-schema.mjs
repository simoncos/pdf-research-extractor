import test from 'node:test';
import assert from 'node:assert/strict';
import { proofSchema } from './proof-schema.mjs';

/**
 * Builds a structurally valid table, then applies overrides.
 *
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function makeTable(overrides = {}) {
  return {
    id: 't1',
    page: 1,
    header: ['name', 'value'],
    rows: [['a', '1']],
    ...overrides,
  };
}

test('returns no issues for structurally valid tables', () => {
  assert.deepEqual(proofSchema([
    makeTable(),
    makeTable({ id: 't2', page: 2, header: ['x'], rows: [['1'], ['2']] }),
  ]), []);
});

test('flags a duplicate id from the second occurrence only', () => {
  assert.deepEqual(proofSchema([
    makeTable({ id: 'a' }),
    makeTable({ id: 'b', page: 2 }),
    makeTable({ id: 'a', page: 3 }),
    makeTable({ id: 'a', page: 4 }),
  ]), [
    { index: 2, kind: 'duplicate' },
    { index: 3, kind: 'duplicate' },
  ]);
});

test('flags non-positive, non-integer and missing pages', () => {
  const pages = [0, -1, 1.5, NaN, '2', undefined];
  const tables = pages.map((page, i) => makeTable({ id: `p${i}`, page }));
  assert.deepEqual(proofSchema(tables), pages.map((_, index) => ({ index, kind: 'page' })));
});

test('flags malformed headers and mismatched rows as width issues', () => {
  const broken = [
    makeTable({ id: 'w0', header: 'name,value' }),
    makeTable({ id: 'w1', header: ['name', 1] }),
    makeTable({ id: 'w2', rows: [['a', '1', 'extra']] }),
    makeTable({ id: 'w3', rows: [['a', '1'], ['b']] }),
    makeTable({ id: 'w4', rows: undefined }),
    makeTable({ id: 'w5', rows: ['a', '1'] }),
    makeTable({ id: 'w6', rows: [[1, '1']] }),
  ];
  assert.deepEqual(proofSchema(broken), broken.map((_, index) => ({ index, kind: 'width' })));
});

test('reports duplicate, page and width together for one table', () => {
  assert.deepEqual(proofSchema([
    makeTable({ id: 'dup' }),
    makeTable({ id: 'dup', page: 0, header: ['name'], rows: [['a', '1']] }),
  ]), [
    { index: 1, kind: 'duplicate' },
    { index: 1, kind: 'page' },
    { index: 1, kind: 'width' },
  ]);
});

test('does not throw on missing fields or malformed tables', () => {
  const tables = [{}, null, 7, { id: 1 }];
  assert.doesNotThrow(() => proofSchema(tables));
  assert.deepEqual(proofSchema(tables), [
    { index: 0, kind: 'page' }, { index: 0, kind: 'width' },
    { index: 1, kind: 'page' }, { index: 1, kind: 'width' },
    { index: 2, kind: 'page' }, { index: 2, kind: 'width' },
    { index: 3, kind: 'page' }, { index: 3, kind: 'width' },
  ]);
});

test('returns an empty array for non-array input', () => {
  assert.deepEqual(proofSchema(undefined), []);
  assert.deepEqual(proofSchema(null), []);
});
