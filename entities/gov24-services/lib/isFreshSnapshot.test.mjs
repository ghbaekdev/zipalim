import assert from 'node:assert/strict';
import test from 'node:test';

import { isFreshSnapshot } from './isFreshSnapshot.ts';

const now = Date.parse('2026-12-29T12:00:00Z');

test('a list fetched within the hour is not fetched again', () => {
  assert.equal(isFreshSnapshot({ fetchedAt: '2026-12-29T11:00:01Z' }, now), true);
  assert.equal(isFreshSnapshot({ fetchedAt: '2026-12-29T11:00:00Z' }, now), false);
});

test('an unreadable time counts as old', () => {
  assert.equal(isFreshSnapshot({ fetchedAt: '' }, now), false);
});
