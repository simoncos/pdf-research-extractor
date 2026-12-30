import test from 'node:test';
import assert from 'node:assert/strict';
import { proofSplit } from './proof-split.mjs';

const deepFreeze = (value) => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
};

test('join appends a snapshot merging adjacent groups', () => {
  const history = [[['a'], ['b']]];
  const result = proofSplit(history, 'a', 'b', 'join');

  assert.deepEqual(result, [
    [['a'], ['b']],
    [['a', 'b']],
  ]);
  assert.deepEqual(history, [[['a'], ['b']]]);
});

test('join keeps page order and only touches the matching pair', () => {
  const result = proofSplit([[['a', 'b'], ['c'], ['d', 'e']]], 'b', 'c', 'join');

  assert.deepEqual(result.at(-1), [['a', 'b', 'c'], ['d', 'e']]);
});

test('split appends a snapshot cutting one group between adjacent pages', () => {
  const history = [[['a', 'b', 'c']]];
  const result = proofSplit(history, 'b', 'c', 'split');

  assert.deepEqual(result, [
    [['a', 'b', 'c']],
    [['a', 'b'], ['c']],
  ]);
  assert.deepEqual(history, [[['a', 'b', 'c']]]);
});

test('undo pops the latest snapshot and preserves the initial one', () => {
  let history = [[['a'], ['b']]];
  history = proofSplit(history, 'a', 'b', 'join');
  history = proofSplit(history, 'a', 'b', 'split');
  assert.equal(history.length, 3);

  history = proofSplit(history, undefined, undefined, 'undo');
  assert.deepEqual(history, [[['a'], ['b']], [['a', 'b']]]);

  history = proofSplit(history, undefined, undefined, 'undo');
  assert.deepEqual(history, [[['a'], ['b']]]);

  const extraUndo = proofSplit(history, undefined, undefined, 'undo');
  assert.deepEqual(extraUndo, [[['a'], ['b']]]);
});

test('rejects pairs that are not adjacent in the required direction', () => {
  const history = [[['a'], ['b']]];

  assert.throws(() => proofSplit(history, 'b', 'a', 'join'), /no adjacent groups/);
  assert.throws(() => proofSplit(history, 'a', 'c', 'join'), /no adjacent groups/);
  assert.throws(() => proofSplit(history, 'a', 'b', 'split'), /no adjacent pages/);
});

test('rejects unsupported actions, malformed history, and missing page ids', () => {
  assert.throws(() => proofSplit([[['a']]], 'a', 'a', 'merge'), /unsupported action/);
  assert.throws(() => proofSplit([], 'a', 'b', 'join'), /history/);
  assert.throws(() => proofSplit([[['a']]], undefined, 'b', 'join'), /page ids/);
});

test('does not mutate the input history', () => {
  const history = deepFreeze([[['a'], ['b']], [['a', 'b']]]);
  const before = JSON.parse(JSON.stringify(history));

  const split = proofSplit(history, 'a', 'b', 'split');
  assert.equal(split.length, 3);
  assert.deepEqual(split[2], [['a'], ['b']]);
  assert.deepEqual(history, before);

  const undone = proofSplit(split, undefined, undefined, 'undo');
  assert.deepEqual(undone, before);

  split[0][0][0] = 'z';
  assert.deepEqual(history, before);
});

test('join, split, and undo restore the original order', () => {
  const initial = [[['a', 'b'], ['c'], ['d', 'e']]];
  const joined = proofSplit(initial, 'b', 'c', 'join');
  const split = proofSplit(joined, 'b', 'c', 'split');

  assert.deepEqual(split.at(-1), [['a', 'b'], ['c'], ['d', 'e']]);
  assert.deepEqual(proofSplit(split, undefined, undefined, 'undo').at(-1), [['a', 'b', 'c'], ['d', 'e']]);
  assert.deepEqual(initial, [[['a', 'b'], ['c'], ['d', 'e']]]);
});
