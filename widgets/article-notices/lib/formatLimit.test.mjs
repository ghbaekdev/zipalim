import assert from 'node:assert/strict';
import test from 'node:test';

import { formatLimit } from './formatLimit.ts';

test('amounts below ten thousand won are cut', () => {
  assert.equal(formatLimit({ min: 6452897, max: 6452897 }), '645만원');
  assert.equal(formatLimit({ min: 12319167, max: 12319167 }), '1,231만원');
});

test('a range shows both ends', () => {
  assert.equal(formatLimit({ min: 9040516, max: 15067526 }), '904만~1,506만원');
});
