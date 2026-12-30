import test from 'node:test';
import assert from 'node:assert/strict';
import { proofExport } from './proof-export.mjs';

test('remaps tables by first appearance and keeps only whitelisted fields', () => {
  const rows = [
    { table: 'T-9', page: 1, row: 2, kind: 'header', state: 'open', value: 'Q1', path: '/tmp/a.docx' },
    { table: 'T-3', page: 1, row: 3, kind: 'unit', state: 'resolved', value: 'kg', note: 'cell text' },
    { table: 'T-9', page: 2, row: 1, kind: 'footnote', state: 'open' },
  ];
  const out = proofExport(rows);
  assert.deepEqual(out, [
    { table: 1, page: 1, row: 2, kind: 'header', state: 'open' },
    { table: 2, page: 1, row: 3, kind: 'unit', state: 'resolved' },
    { table: 1, page: 2, row: 1, kind: 'footnote', state: 'open' },
  ]);
  for (const item of out) {
    assert.deepEqual(Object.keys(item).sort(), ['kind', 'page', 'row', 'state', 'table']);
  }
});

test('accepts every whitelisted kind and state', () => {
  const kinds = ['header', 'unit', 'width', 'continuation', 'footnote'];
  const states = ['open', 'resolved'];
  const rows = kinds.map((kind, i) => ({
    table: `T${i}`,
    page: 1,
    row: i + 1,
    kind,
    state: states[i % 2],
  }));
  const out = proofExport(rows);
  assert.deepEqual(out.map((r) => r.table), [1, 2, 3, 4, 5]);
  assert.deepEqual(out.map((r) => r.kind), kinds);
  assert.deepEqual(out.map((r) => r.state), ['open', 'resolved', 'open', 'resolved', 'open']);
});

test('rejects kinds and states outside the whitelist', () => {
  const base = { table: 'T1', page: 1, row: 1, state: 'open' };
  for (const kind of ['value', 'header ', '', 'Header', null, undefined, 1]) {
    assert.throws(() => proofExport([{ ...base, kind }]), TypeError, `kind ${String(kind)}`);
  }
  for (const state of ['pending', 'OPEN', '', null, undefined, 1]) {
    assert.throws(() => proofExport([{ ...base, kind: 'header', state }]), TypeError, `state ${String(state)}`);
  }
});

test('requires page and row to be positive integers', () => {
  const base = { table: 'T1', kind: 'header', state: 'open' };
  for (const field of ['page', 'row']) {
    for (const bad of [0, -1, 1.5, NaN, Infinity, '2', null, undefined, true]) {
      assert.throws(
        () => proofExport([{ ...base, page: 1, row: 1, [field]: bad }]),
        TypeError,
        `${field}=${String(bad)}`,
      );
    }
  }
  assert.deepEqual(proofExport([{ ...base, page: 1, row: 1 }]), [
    { table: 1, page: 1, row: 1, kind: 'header', state: 'open' },
  ]);
});

test('requires a non-empty table string', () => {
  const base = { page: 1, row: 1, kind: 'header', state: 'open' };
  for (const table of ['', '   ', 7, null, undefined, {}, ['T1']]) {
    assert.throws(() => proofExport([{ ...base, table }]), TypeError, `table ${String(table)}`);
  }
  assert.deepEqual(proofExport([{ ...base, table: 'T1' }]), [
    { table: 1, page: 1, row: 1, kind: 'header', state: 'open' },
  ]);
});

test('rejects a non-array input and non-object rows', () => {
  for (const bad of [null, undefined, 'rows', 42, {}, { length: 1 }]) {
    assert.throws(() => proofExport(bad), TypeError, `input ${String(bad)}`);
  }
  for (const bad of [null, undefined, 'row', 42, [], true]) {
    assert.throws(() => proofExport([bad]), TypeError, `row ${String(bad)}`);
  }
  assert.throws(() => proofExport(new Array(1)), TypeError, 'sparse row');
});

test('returns an empty array for no rows and does not mutate input', () => {
  assert.deepEqual(proofExport([]), []);
  assert.ok(Array.isArray(proofExport([])));

  const rows = [{ table: 'T1', page: 3, row: 4, kind: 'width', state: 'resolved', value: '12mm' }];
  const before = structuredClone(rows);
  rows.forEach(Object.freeze);
  Object.freeze(rows);
  assert.deepEqual(proofExport(rows), [{ table: 1, page: 3, row: 4, kind: 'width', state: 'resolved' }]);
  assert.deepEqual(rows, before);
});
