import assert from 'node:assert/strict';
import test from 'node:test';

import { calendarDays, calendarMonthRange } from './calendarDays.ts';

const today = '2026-12-15';
const notice = (key, opensOn, closesOn, extra = {}) => ({
  key,
  opensOn,
  closesOn,
  saved: false,
  stages: [],
  ...extra,
});

test('시작일과 마감일에 한 번씩 센다', () => {
  const days = calendarDays([notice('a', '2026-12-14', '2026-12-16')]);
  assert.equal(days.get('2026-12-14').opens.length, 1);
  assert.equal(days.get('2026-12-14').closes.length, 0);
  assert.equal(days.get('2026-12-16').closes.length, 1);
  assert.equal(days.has('2026-12-15'), false);
});

test('같은 날 시작·마감하면 양쪽에 센다', () => {
  const days = calendarDays([notice('a', '2026-12-14', '2026-12-14')]);
  assert.equal(days.get('2026-12-14').opens.length, 1);
  assert.equal(days.get('2026-12-14').closes.length, 1);
});

test('날짜가 하나만 있으면 그날에만 센다', () => {
  const days = calendarDays([notice('a', '2026-12-18', null), notice('b', null, '2026-12-20')]);
  assert.deepEqual([...days.keys()].sort(), ['2026-12-18', '2026-12-20']);
  assert.equal(days.get('2026-12-18').opens.length, 1);
  assert.equal(days.get('2026-12-20').closes.length, 1);
});

test('입력 순서를 날짜 안에서 유지한다', () => {
  const days = calendarDays([
    notice('b', '2026-12-14', null),
    notice('a', '2026-12-14', null),
    notice('c', '2026-12-14', null),
  ]);
  assert.deepEqual(
    days.get('2026-12-14').opens.map((n) => n.key),
    ['b', 'a', 'c'],
  );
});

test('관심 공고: 단계가 있으면 단계만, 없으면 접수 시작·접수 마감이 mine에 들어간다', () => {
  const stages = ['특별공급', '1순위', '2순위', '당첨자 발표', '계약 시작', '계약 마감'].map(
    (label, i) => ({ label, on: `2026-12-${14 + i}` }),
  );
  const sale = notice('sale', '2026-12-14', '2026-12-19', { saved: true, stages });
  const rent = notice('rent', '2026-12-14', '2026-12-20', { saved: true });
  const other = notice('other', '2026-12-14', '2026-12-20');
  const days = calendarDays([sale, rent, other]);

  const first = days.get('2026-12-14');
  assert.deepEqual(
    first.mine.map((m) => [m.notice.key, m.label]),
    [
      ['sale', '특별공급'],
      ['rent', '접수 시작'],
    ],
  );
  assert.equal(first.opens.length, 3);
  assert.deepEqual(
    days.get('2026-12-20').mine.map((m) => [m.notice.key, m.label]),
    [['rent', '접수 마감']],
  );
  assert.equal(
    days.get('2026-12-19').mine.some((m) => m.notice.key === 'sale' && m.label === '계약 마감'),
    true,
  );
  assert.equal(
    [...days.values()].some((d) => d.mine.some((m) => m.notice.key === 'other')),
    false,
  );
});

test('관심 공고가 같은 날 시작·마감하면 mine에 둘 다 들어간다', () => {
  const days = calendarDays([notice('a', '2026-12-14', '2026-12-14', { saved: true })]);
  assert.deepEqual(
    days.get('2026-12-14').mine.map((m) => m.label),
    ['접수 시작', '접수 마감'],
  );
});

test('달 범위는 일정이 있는 달 전체와 오늘의 달', () => {
  const stages = [{ label: '계약 마감', on: '2027-01-20' }];
  assert.deepEqual(
    calendarMonthRange(
      [
        notice('a', '2026-10-05', '2026-11-01'),
        notice('b', '2026-12-01', '2026-12-30', { saved: true, stages }),
      ],
      today,
    ),
    { from: '2026-10', to: '2027-01' },
  );
  assert.deepEqual(calendarMonthRange([], today), { from: '2026-12', to: '2026-12' });
  assert.deepEqual(calendarMonthRange([notice('a', '2027-03-01', null)], today), {
    from: '2026-12',
    to: '2027-03',
  });
});
