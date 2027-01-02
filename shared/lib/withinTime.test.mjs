import assert from 'node:assert/strict';
import test from 'node:test';

import { withinTime } from './withinTime.ts';

test('returns the value when it arrives in time', async () => {
  assert.equal(await withinTime(Promise.resolve(23), 50), 23);
});

test('returns null instead of waiting for a stalled value', async () => {
  assert.equal(await withinTime(new Promise(() => {}), 10), null);
});

test('passes a failure on', async () => {
  await assert.rejects(withinTime(Promise.reject(new Error('down')), 50), /down/);
});
