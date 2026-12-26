import assert from 'node:assert/strict';
import test from 'node:test';

import { declutterPoints } from './declutterPoints.ts';

const at = (id, lng) => ({ id, position: { lat: 37.5, lng } });
const size = () => ({ width: 60, height: 30 });

test('the earlier pin keeps its label and the ones under it become dots', () => {
  const points = [at('a', 127), at('b', 127.0001), at('c', 127.1)];
  assert.deepEqual([...declutterPoints(points, 10, size)], ['b']);
  assert.deepEqual([...declutterPoints(points.toReversed(), 10, size)], ['a']);
});

test('zooming in brings every label back', () => {
  const points = [at('a', 127), at('b', 127.001)];
  assert.equal(declutterPoints(points, 10, size).size, 1);
  assert.equal(declutterPoints(points, 0.5, size).size, 0);
});

test('a dot does not push other pins away', () => {
  // b는 a와 겹쳐 점이 되고, c는 b하고만 겹친다.
  const points = [at('a', 127), at('b', 127.005), at('c', 127.01)];
  assert.deepEqual([...declutterPoints(points, 10, size)], ['b']);
});
