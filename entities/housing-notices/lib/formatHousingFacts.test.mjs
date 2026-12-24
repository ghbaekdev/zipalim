import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatHousingPeriod,
  formatKrw,
  formatManwon,
  housingFactsLine,
} from './formatHousingFacts.ts';

const costs = {
  depositMinKrw: null,
  depositMaxKrw: null,
  monthlyRentMinKrw: null,
  monthlyRentMaxKrw: null,
  salePriceMinKrw: null,
  salePriceMaxKrw: null,
};
const line = (fields, cost) =>
  housingFactsLine({
    tenure: '월세',
    recruitUnits: null,
    exclusiveAreaM2: { min: null, max: null },
    ...fields,
    costs: { ...costs, ...cost },
  });

test('writes won without losing the last digits', () => {
  assert.equal(formatKrw(187_610_000), '1억 8,761만원');
  assert.equal(formatKrw(187_611_000), '1억 8,761만 1,000원');
  assert.equal(formatKrw(200_000_000), '2억원');
  assert.equal(formatKrw(187_350), '18만 7,350원');
  assert.equal(formatKrw(9_800), '9,800원');
  assert.equal(formatKrw(0), '0원');
});

test('drops the digits below 10,000 won', () => {
  assert.equal(formatManwon(1_485_300), '148만원');
  assert.equal(formatManwon(345_000_000), '3억 4,500만원');
  assert.equal(formatManwon(200_009_999), '2억원');
  assert.equal(formatManwon(10_000), '1만원');
  assert.equal(formatManwon(3_000), '1만원 미만');
});

test('summarizes cost, area and units', () => {
  assert.deepEqual(
    line(
      { tenure: '전세', recruitUnits: 14, exclusiveAreaM2: { min: 59.94, max: 59.94 } },
      {
        depositMinKrw: 200_000_000,
        depositMaxKrw: 200_000_000,
        monthlyRentMinKrw: 0,
        monthlyRentMaxKrw: 0,
      },
    ),
    ['보증금 2억원', '월세 없음', '전용 59.94㎡', '14호'],
  );
  assert.deepEqual(
    line(
      { recruitUnits: 1200, exclusiveAreaM2: { min: 24.8, max: 59 } },
      { depositMinKrw: 10_000_000, depositMaxKrw: 50_000_000, monthlyRentMinKrw: 100_000 },
    ),
    ['보증금 1,000만원~5,000만원', '월세 10만원부터', '전용 24.8㎡~59㎡', '1,200호'],
  );
});

test('marks values the notice does not settle', () => {
  assert.deepEqual(line({}), [
    '보증금 확인 필요',
    '월세 확인 필요',
    '전용면적 확인 필요',
    '모집 호수 확인 필요',
  ]);
  assert.equal(line({ tenure: '분양' }, { salePriceMaxKrw: 400_000_000 })[0], '분양가 4억원까지');
});

test('writes the application period in Korean time, with the year once', () => {
  const notice = { pdfStatus: 'parsed', startsOn: '2026-12-10', endsOn: '2027-01-03' };
  const facts = (opensAt, closesAt) => ({ application: { opensAt, closesAt } });
  assert.equal(
    formatHousingPeriod(notice, facts('2026-12-14T10:00', '2026-12-17T16:00')),
    '2026.12.14(월) 10:00 ~ 12.17(목) 16:00',
  );
  assert.equal(formatHousingPeriod(notice), '2026.12.10(목) ~ 2027.01.03(일)');
  assert.equal(
    formatHousingPeriod({ ...notice, startsOn: null }),
    '시작일 확인 필요 ~ 2027.01.03(일)',
  );
  assert.equal(formatHousingPeriod({ ...notice, startsOn: null, endsOn: null }), undefined);
  assert.equal(formatHousingPeriod({ ...notice, pdfStatus: 'correction_pending' }), undefined);
});
