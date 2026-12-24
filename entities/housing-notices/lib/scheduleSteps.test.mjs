import assert from 'node:assert/strict';
import test from 'node:test';

import { readLastDate, splitSteps, upcomingSteps } from './scheduleSteps.ts';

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

test('does not read a period that waits for something to happen', () => {
  reads([
    ['2026.12.01.(화)부터 1순위 마감 시까지', null],
    ['2026.12.01.(화) 10:00부터 2차 계약 소진 시까지', null],
    ['2026.12.01.(화) ~ 1순위 마감 시', null],
    ['2026.12.01.(화) ~ 2순위 소진 시까지', null],
    ['2026.12.01.(화) - 소진 시까지', null],
    ['2026.12.01.(화) → 계약 완료 시까지', null],
    ['2026.12.01.(화)〜', null],
    ['2026.12.01.(화) →', null],
    ['2026.01.05.(월)~ 2.5주', null],
    ['2026년 7월 8일부터 공급 완료 시까지', null],
  ]);
});

test('does not read an unsettled or continuing step', () => {
  reads([
    ['2026.12.01.(화) 이후 추후 안내', null],
    ['접수 2026.12.01.(화), 발표 추후 공지', null],
    ['당초 2026.12.01.(화), 연기(추후 공지)', null],
    ['2026.12.01.(화) 예정(일정 미정)', null],
    ['2026.12.01.(화) 이후 수시 계약', null],
    ['2026.12.01.(화) 이후 상시 접수', null],
    ['2026.12.01.(화) 이후 접수 가능', null],
    ['2026.12.01.(화) 이후 매월 말 발표', null],
    ['2026.12.01.(화) 발표 후 일주일 이내', null],
    ['2026.12.04. (진행 일정에 따라 변동 가능)', null],
    ['2027.01.08.(진행 일정에 따라 변동 가능)', null],
  ]);
});

test('reads certain dates with the side notes stored notices add to them', () => {
  reads([
    ['2026. 11. 2.(월) ~ 2026. 11. 4.(수) 10:00~17:00 (12~13시 제외)', '2026-11-04'],
    ['2026.7.3.(금) ~ 2026.12.31.(목) 10:00 ~ 16:00 (점심시간 12~13시 제외)', '2026-12-31'],
    ['26.11.30.', '2026-11-30'],
    ['26.11.30 ~26.12.01', '2026-12-01'],
    ['26.12.14 ~ 26.12.15', '2026-12-15'],
    ['2026. 09. 01.(화) ~ 2026. 12. 23.(수) 13:30~16:00 (금요일, 휴무일 제외)', '2026-12-23'],
    ['2026. 12. 14.(월) ~ 12. 24.(목) 우체국 소인분까지', '2026-12-24'],
    ['2026.12.29.(화) 10:00~12.30.(수) 17:00 (야간접수 17:00~10:00 가능)', '2026-12-30'],
    ['2027.01.05.(화) 10:00 ~ 17:00 (점심시간 12:00~13:00 접수 불가)', '2027-01-05'],
    ['2026.11.02. ~ 2026.11.06. (접수마감일 2026.11.06.18:00)', '2026-11-06'],
    ['2027.04.08.(목) 17:00 이후(예정)', '2027-04-08'],
    ['1차 예정일 2027년 4월 30일', '2027-04-30'],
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

test('after closing keeps only the steps that certainly end today or later', () => {
  const step = (label, when) => ({ label, when });
  const items = [
    step('접수', '2026.12.14.(월) ~ 12.16.(수)'),
    step('서류', '2026.12.24.(목)'),
    step('발표', '2027.04.14.(수) 17:00 이후'),
    step('계약', '개별 안내'),
    step('입주', '2027년 6월 예정'),
  ];
  assert.deepEqual(upcomingSteps(items, '2026-12-24'), [items[1], items[2]]);
  assert.deepEqual(upcomingSteps(items, '2027-05-01'), []);
});
