import assert from 'node:assert/strict';
import test from 'node:test';

import { highlightDateLabel } from './highlightDateLabel.ts';

test('says today for a notice closing today, and counts down otherwise', () => {
  assert.deepEqual(highlightDateLabel('closing', 0, '2026-12-13'), {
    text: '오늘 마감',
    countdown: false,
  });
  assert.deepEqual(highlightDateLabel('closing', 3, '2026-12-16'), {
    text: 'D-3',
    countdown: true,
  });
});

test('says tomorrow for a notice opening tomorrow, and names the weekday otherwise', () => {
  assert.deepEqual(highlightDateLabel('opening', 0, '2026-12-13'), {
    text: '오늘 시작',
    countdown: false,
  });
  assert.deepEqual(highlightDateLabel('opening', 1, '2026-12-14'), {
    text: '내일 시작',
    countdown: false,
  });
  // 2026-12-17은 목요일이다. 이레 뒤는 오늘과 요일이 같아 날짜로 적는다.
  assert.deepEqual(highlightDateLabel('opening', 4, '2026-12-17'), {
    text: '목요일 시작',
    countdown: false,
  });
  assert.deepEqual(highlightDateLabel('opening', 7, '2026-12-20'), {
    text: '12.20 시작',
    countdown: false,
  });
});

test('shows the announcement date for a new notice', () => {
  assert.deepEqual(highlightDateLabel('new', -2, '2026-12-11'), {
    text: '12.11 공고',
    countdown: false,
  });
  assert.deepEqual(highlightDateLabel('new', 0, '2027-01-05'), {
    text: '01.05 공고',
    countdown: false,
  });
});
