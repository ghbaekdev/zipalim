import assert from 'node:assert/strict';
import test from 'node:test';

import { toggleRegion } from './toggleRegion.ts';

test('toggleRegion adds and removes a value', () => {
  assert.deepEqual(toggleRegion([], '서울특별시|강서구'), ['서울특별시|강서구']);
  assert.deepEqual(toggleRegion(['서울특별시|강서구'], '서울특별시|강서구'), []);
});

test('toggleRegion keeps districts of other provinces', () => {
  assert.deepEqual(toggleRegion(['경기도|성남시'], '서울특별시|강서구'), [
    '경기도|성남시',
    '서울특별시|강서구',
  ]);
});

test('a whole province replaces its districts', () => {
  assert.deepEqual(toggleRegion(['서울특별시|강서구', '경기도|성남시'], '서울특별시'), [
    '경기도|성남시',
    '서울특별시',
  ]);
});

test('a district replaces its whole province', () => {
  assert.deepEqual(toggleRegion(['서울특별시', '경기도'], '서울특별시|강서구'), [
    '경기도',
    '서울특별시|강서구',
  ]);
});
