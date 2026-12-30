import test from 'node:test';
import assert from 'node:assert/strict';
import { proofUnits } from './proof-units.mjs';

test('returns an empty array when every raw field matches', () => {
  const left = { unit: 'mg', footnote: null, value: 0 };
  const right = { unit: 'mg', footnote: null, value: 0 };

  assert.deepEqual(proofUnits(left, right), []);
});

test('reports changed fields in unit, footnote, value order', () => {
  const left = { value: 2, footnote: 'a', unit: 'kg' };
  const right = { footnote: 'b', unit: 'g', value: 2.5 };

  assert.deepEqual(proofUnits(left, right), ['unit', 'footnote', 'value']);
});

test('keeps null distinct from zero in every field', () => {
  const left = { unit: null, footnote: null, value: null };
  const right = { unit: 0, footnote: 0, value: 0 };

  assert.deepEqual(proofUnits(left, right), ['unit', 'footnote', 'value']);
});

test('does not coerce number and string values', () => {
  const left = { unit: 'mg', footnote: 'a', value: 0 };
  const right = { unit: 'mg', footnote: 'a', value: '0' };

  assert.deepEqual(proofUnits(left, right), ['value']);
});

test('does not convert between equivalent units', () => {
  const left = { unit: 'kg', footnote: 'a', value: 1 };
  const right = { unit: 'g', footnote: 'a', value: 1 };

  assert.deepEqual(proofUnits(left, right), ['unit']);
});

test('reports only a footnote change when values match', () => {
  const left = { unit: 'mg', footnote: 'a', value: 5 };
  const right = { unit: 'mg', footnote: 'b', value: 5 };

  assert.deepEqual(proofUnits(left, right), ['footnote']);
});

test('preserves both input cells', () => {
  const left = Object.freeze({ unit: 'mg', footnote: 'a', value: 5 });
  const right = Object.freeze({ unit: 'mg', footnote: 'b', value: 5 });
  const beforeLeft = { ...left };
  const beforeRight = { ...right };

  assert.deepEqual(proofUnits(left, right), ['footnote']);
  assert.deepEqual(left, beforeLeft);
  assert.deepEqual(right, beforeRight);
});
