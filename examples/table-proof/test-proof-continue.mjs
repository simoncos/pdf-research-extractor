import test from 'node:test';
import assert from 'node:assert/strict';
import { proofContinue } from './proof-continue.mjs';

/**
 * @param {string} doc
 * @param {number} page
 * @param {string[]} header
 */
function table(doc, page, header) {
  return { doc, page, header };
}

test('adjacent is true only within one document on consecutive pages', () => {
  assert.equal(
    proofContinue(table('booklet', 2, ['Item']), table('booklet', 3, ['Item'])).adjacent,
    true,
  );
  assert.equal(
    proofContinue(table('booklet', 2, ['Item']), table('manual', 3, ['Item'])).adjacent,
    false,
  );
});

test('adjacent is false when pages are not consecutive', () => {
  assert.equal(
    proofContinue(table('booklet', 2, ['Item']), table('booklet', 4, ['Item'])).adjacent,
    false,
  );
  assert.equal(
    proofContinue(table('booklet', 2, ['Item']), table('booklet', 2, ['Item'])).adjacent,
    false,
  );
});

test('width requires equal nonzero header counts', () => {
  assert.equal(
    proofContinue(table('booklet', 2, ['Item', 'Qty']), table('booklet', 3, ['Item', 'Qty'])).width,
    true,
  );
  assert.equal(
    proofContinue(table('booklet', 2, ['Item']), table('booklet', 3, ['Item', 'Qty'])).width,
    false,
  );
  assert.equal(proofContinue(table('booklet', 2, []), table('booklet', 3, [])).width, false);
});

test('matching counts aligned equal nonblank normalized cells', () => {
  const a = table('booklet', 2, [' Item  Name ', '', 'Qty']);
  const b = table('booklet', 3, ['item name', ' ', ' QTY ']);
  assert.equal(proofContinue(a, b).matching, 2);
});

test('matching ignores shifted cells and different lengths', () => {
  assert.equal(
    proofContinue(table('booklet', 2, ['Item', 'Qty']), table('booklet', 3, ['Qty', 'Item'])).matching,
    0,
  );
  assert.equal(
    proofContinue(table('booklet', 2, ['Item', 'Qty', 'Price']), table('booklet', 3, ['Item'])).matching,
    1,
  );
});

test('returns all evidence for a plausible continuation', () => {
  const result = proofContinue(
    table('catalog', 7, ['Sku', 'Price', 'Stock']),
    table('catalog', 8, [' sku ', 'price', 'stock ']),
  );
  assert.deepEqual(result, { adjacent: true, width: true, matching: 3 });
});

test('collects evidence without merging or mutating the tables', () => {
  const a = table('catalog', 7, ['Sku', 'Price']);
  const b = table('catalog', 8, ['Sku', 'Price']);
  const snapshotA = structuredClone(a);
  const snapshotB = structuredClone(b);
  const result = proofContinue(a, b);
  assert.deepEqual(a, snapshotA);
  assert.deepEqual(b, snapshotB);
  assert.deepEqual(Object.keys(result).sort(), ['adjacent', 'matching', 'width']);
});
