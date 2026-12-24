import assert from 'node:assert/strict';
import test from 'node:test';

import { readLastDate, splitSteps } from './scheduleSteps.ts';

const reads = (cases) => {
  for (const [when, date] of cases) assert.equal(readLastDate(when), date, when);
};

test('reads the last date of the ways notices write a schedule', () => {
  reads([
    ['2026. 12. 21.(월) 10:00~2026. 12. 23.(수) 16:00', '2026-12-23'],
    ['2026.12.5.(토) ~ 12.18.(금)', '2026-12-18'],
    ['‘27.05.18.(화)', '2027-05-18'],
    ['’27.05.18.(화) 10:00 ~ 05.20.(목) 16:00', '2027-05-20'],
    ['1차 2027.10.19, 2차 2028.5.19', '2028-05-19'],
    ['2027. 04. 23.(금) 17:00 이후', '2027-04-23'],
    ['~2026.12.27.(일) 23:00', '2026-12-27'],
    ['‘26.12.28.(월) 10:00~16:00 (점심시간 12시∼13시 제외)', '2026-12-28'],
    ['2026년 12월 29일 (화) 오전 11시부터 오후 8시까지', '2026-12-29'],
  ]);
});

test('does not read a month without a day or a first date without a year', () => {
  reads([
    ['2027. 3월 중', null],
    ['2027년 5~6월 예정', null],
    ['2027.상반기 중', null],
    ['‘28.6월(예정)', null],
    ['2027.05', null],
    ['2027.1.5 ~ 3월', null],
    ['12.18.(금)', null],
    ['계약일로부터 30일 이내', null],
    ['당첨 후', null],
  ]);
});

test('does not read open, repeating or individually announced periods', () => {
  reads([
    ['2026.12.21.(월)부터', null],
    ['2026.12.21.(월)부터 소진 시까지', null],
    ['2026.12.30.~(약 2개월 소요 예정)', null],
    ['2026.12.30. ~', null],
    ['2026.12.21.부터 매주 수요일', null],
    ['2026.12.21. 이후 별도 안내', null],
    ['2026.12.21. 이후 개별 통보', null],
    ['2026.12.21.부터 순차 발표', null],
  ]);
});

test('does not guess a date that cannot be right', () => {
  reads([
    ['2026.12.28 ~ 1.5', null],
    ['2027.2.30.', null],
    ['2027.13.1.', null],
  ]);
});

test('folds away only the steps that certainly ended before today', () => {
  const step = (label, when) => ({ label, when });
  const items = [
    step('발표', '2027.01.13.(수)'),
    step('접수', '2026.12.21.(월) ~ 12.23.(수)'),
    step('서류', '개별 안내'),
    step('공고', '2026.12.10.(목)'),
    step('마감일 당일', '2026.12.24.(목)'),
  ];
  assert.deepEqual(splitSteps(items, '2026-12-24'), {
    past: [items[1], items[3]],
    rest: [items[0], items[2], items[4]],
  });
});
