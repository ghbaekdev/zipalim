import assert from 'node:assert/strict';
import test from 'node:test';

import { mapNoticePath } from './mapNoticePath.ts';

test('path carries only the notice, and the place when one is chosen', () => {
  assert.equal(mapNoticePath('rent-1'), '/map?notice=rent-1');
  assert.equal(mapNoticePath('rent-1', 0), '/map?notice=rent-1&place=0');
  assert.equal(mapNoticePath('rent-1', 2), '/map?notice=rent-1&place=2');
});
