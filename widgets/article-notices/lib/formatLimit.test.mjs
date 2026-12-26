import assert from 'node:assert/strict';
import test from 'node:test';

import { formatCost, formatLimit } from './formatLimit.ts';

test('amounts below ten thousand won are cut', () => {
  assert.equal(formatLimit({ min: 6452897, max: 6452897 }), '645만원');
  assert.equal(formatLimit({ min: 12319167, max: 12319167 }), '1,231만원');
});

test('a range shows both ends', () => {
  assert.equal(formatLimit({ min: 9040516, max: 15067526 }), '904만~1,506만원');
});

test('a round hundred million has no remainder', () => {
  assert.equal(formatCost({ min: 200000000, max: 200000000 }), '2억원');
});

test('costs keep a decimal only when they are small', () => {
  assert.equal(formatCost({ min: 150530, max: 450990 }), '15.1만~45.1만원');
  assert.equal(formatCost({ min: 336000, max: 336000 }), '33.6만원');
  assert.equal(formatCost({ min: 84000000, max: 231200000 }), '8,400만~2억 3,120만원');
});
