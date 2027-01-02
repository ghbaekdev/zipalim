import assert from 'node:assert/strict';
import test from 'node:test';

import { daysBetween } from './calendarDate.ts';
import { policyChange, policyEffectiveLabel } from './policyChange.ts';

test('announces the change at least 30 days before it takes effect', () => {
  assert.ok(daysBetween(policyChange.announcedOn, policyChange.effectiveOn) >= 30);
});

test('writes the effective date the way the policy does', () => {
  assert.match(policyEffectiveLabel(), /^20\d\d년 [1-9]\d?월 [1-9]\d?일$/);
  const [year, month, day] = policyChange.effectiveOn.split('-').map(Number);
  assert.deepEqual(policyEffectiveLabel().match(/\d+/g).map(Number), [year, month, day]);
});

test('says what changes in the terms, not only in the privacy policy', () => {
  assert.ok(policyChange.changes.some((change) => change.includes('이용약관')));
});
