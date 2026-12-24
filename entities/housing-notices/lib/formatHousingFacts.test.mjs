import assert from 'node:assert/strict';
import test from 'node:test';

import { formatHousingPeriod, formatKrw, formatManwon } from './formatHousingFacts.ts';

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
