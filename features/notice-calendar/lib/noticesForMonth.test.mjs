import assert from 'node:assert/strict';
import test from 'node:test';

import { coversMonth, noticesForMonth } from './noticesForMonth.ts';

const TODAY = '2027-01-02';
const notice = (key, opensOn, closesOn, values) => ({
  key,
  opensOn,
  closesOn,
  closed: true,
  saved: false,
  rolling: false,
  trackStarts: [],
  stages: [],
  ...values,
});
const notices = [
  notice('november', '2026-11-03', '2026-11-10'),
  notice('december', '2026-12-08', '2026-12-10'),
  notice('edge', '2026-12-20', '2026-12-28'),
  notice('january', '2026-12-21', '2027-01-01'),
  notice('saved', '2026-10-01', '2026-10-05', { saved: true }),
  notice('always', '2026-06-01', null, { closed: false }),
  notice('track', '2026-11-16', '2026-11-20', {
    trackStarts: [{ label: '일반', on: '2026-10-07' }],
  }),
];
const keys = (month) => noticesForMonth(notices, month, TODAY).map(({ key }) => key);

test('이번 달을 열면 지난달에 끝난 공고는 달력 가장자리에 보이는 것만 남는다', () => {
  assert.deepEqual(keys('2027-01'), ['edge', 'january', 'saved', 'always']);
});

test('앞으로의 달도 이번 달과 같다', () => {
  assert.deepEqual(keys('2027-03'), keys('2027-01'));
});

test('지난달을 열면 그 달의 일정을 더한다', () => {
  assert.deepEqual(keys('2026-12'), ['december', 'edge', 'january', 'saved', 'always']);
  // 10월 말의 날짜 띠는 11월 초까지 이어진다.
  assert.deepEqual(keys('2026-10'), ['november', 'edge', 'january', 'saved', 'always', 'track']);
});

test('지난달은 그 달로 받은 공고로만 그린다', () => {
  assert.equal(coversMonth('2027-02', '2027-01', TODAY), true);
  assert.equal(coversMonth('2026-12', '2027-01', TODAY), false);
  assert.equal(coversMonth('2026-12', '2026-12', TODAY), true);
});
