import assert from 'node:assert/strict';
import test from 'node:test';

import { dayLabel, monthLabel } from './calendarDayText.ts';

test('달과 날짜 이름', () => {
  assert.equal(monthLabel('2026-12'), '2026년 12월');
  assert.equal(monthLabel('2027-01'), '2027년 1월');
  assert.equal(dayLabel('2026-12-15'), '12월 15일 화요일');
  assert.equal(dayLabel('2027-01-03'), '1월 3일 일요일');
});
