import assert from 'node:assert/strict';
import { test } from 'node:test';

import { calendarSummary, daysAway, periodText } from './agendaText.ts';
import { agendaDays, listedDays, openNotices, savedSchedule } from './calendarAgenda.ts';

const today = '2026-12-25';
const notice = (key, opensOn, closesOn, values) => ({
  key,
  title: key,
  opensOn,
  closesOn,
  rolling: false,
  ongoing: false,
  trackStarts: [],
  saved: false,
  stages: [],
  ...values,
});
const keys = (rows) => rows.map((row) => (row.notice ?? row).key);

test('open notices come by deadline, and long or first-come ones are set apart', () => {
  const { open, always } = openNotices(
    [
      notice('late', '2026-12-20', '2027-01-04'),
      notice('soon', '2026-12-20', '2026-12-26'),
      notice('long', '2026-06-01', '2027-03-31'),
      notice('long-closing', '2026-06-01', '2026-12-31'),
      notice('rolling', '2026-06-01', '2026-12-26', { rolling: true }),
      notice('future', '2026-12-28', '2026-12-30'),
      notice('closed', '2026-12-01', '2026-12-24'),
    ],
    today,
  );
  assert.deepEqual(keys(open), ['soon', 'long-closing', 'late']);
  assert.deepEqual(keys(always), ['long', 'rolling']);
});

test('a notice without a deadline is open only while the detail says it goes on', () => {
  const { open } = openNotices(
    [
      notice('ongoing', '2026-12-01', null, { ongoing: true }),
      notice('unknown', '2026-12-01', null),
    ],
    today,
  );
  assert.deepEqual(keys(open), ['ongoing']);
});

test('a one-day notice counts once, and saved notices move to their own rows', () => {
  const day = agendaDays([
    notice('one-day', '2026-12-28', '2026-12-28'),
    notice('saved', '2026-12-20', '2026-12-28', { saved: true }),
  ]).get('2026-12-28');
  assert.equal(day.count, 2);
  assert.equal(day.openCount, 1);
  assert.deepEqual(keys(day.closes), ['one-day']);
  assert.deepEqual(
    day.mine.map(({ label }) => label),
    ['접수 마감'],
  );
});

test('notices that start for the first time come before later supply types', () => {
  const days = agendaDays([
    notice('track', '2026-12-28', '2026-12-29', {
      trackStarts: [
        { label: '1순위', on: '2026-12-28' },
        { label: '2순위', on: '2026-12-29' },
      ],
    }),
    notice('new', '2026-12-29', '2027-01-04'),
  ]);
  assert.deepEqual(keys(days.get('2026-12-28').opens), ['track']);
  assert.deepEqual(
    days.get('2026-12-29').opens.map(({ notice: { key }, label }) => [key, label]),
    [
      ['new', null],
      ['track', '2순위'],
    ],
  );
});

test('the chosen date decides which days are listed', () => {
  const days = agendaDays([
    notice('a', '2026-12-02', '2026-12-10'),
    notice('b', '2026-12-28', '2027-01-04'),
  ]);
  const dates = (date) => listedDays(days, date, today).map((day) => day.date);
  assert.deepEqual(dates(today), ['2026-12-28', '2027-01-04']);
  assert.deepEqual(dates('2027-01-01'), ['2027-01-04']);
  assert.deepEqual(dates('2026-12-10'), ['2026-12-10']);
  assert.deepEqual(dates('2026-12-01'), ['2026-12-02', '2026-12-10']);
});

test('the saved schedule shows the nearest step of each saved notice', () => {
  const rows = savedSchedule(
    [
      notice('a', '2026-12-20', '2027-01-04', { saved: true }),
      notice('b', '2026-12-28', '2026-12-30', { saved: true }),
      notice('c', '2026-12-28', '2026-12-30'),
    ],
    today,
  );
  assert.deepEqual(
    rows.map(({ notice: { key }, label, on }) => [key, label, on]),
    [
      ['b', '접수 시작', '2026-12-28'],
      ['a', '접수 마감', '2027-01-04'],
    ],
  );
});

test('texts of the period, the distance and the summary', () => {
  assert.equal(periodText(notice('a', '2026-12-28', '2026-12-28')), '12. 28.(월) 하루');
  assert.equal(
    periodText(notice('a', '2026-12-16', '2026-12-24', { rolling: true })),
    '12. 16.(수)부터 · 마감일 없음',
  );
  assert.equal(daysAway('2026-12-26', today), '내일');
  assert.equal(daysAway('2026-12-28', today), '3일 뒤');
  const days = agendaDays([notice('a', '2026-12-28', '2026-12-30')]);
  assert.equal(
    calendarSummary(11, days.values(), today),
    '지금 11건이 접수 중이고, 12월 28일 월요일에 1건이 시작해요.',
  );
});

test('a notice that closed earlier today is no longer open', () => {
  const { open, always } = openNotices(
    [
      notice('closed-today', '2026-12-20', today, { closed: true }),
      notice('closes-tonight', '2026-12-20', today, { closed: false }),
      notice('rolling-closed', '2026-12-20', null, { rolling: true, closed: true }),
    ],
    today,
  );
  assert.deepEqual(keys(open), ['closes-tonight']);
  assert.deepEqual(keys(always), []);
});
