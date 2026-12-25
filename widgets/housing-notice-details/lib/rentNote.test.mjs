import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rentNote } from './rentNote.ts';

const home = {
  supplyType: '청년',
  houseType: '18A',
  exclusiveAreaM2: 18,
  count: 1,
  salePriceKrw: null,
};
const locations = [
  {
    name: '가',
    address: '서울',
    units: [{ ...home, depositKrw: 55_700_000, monthlyRentKrw: 560_000 }],
  },
];
const facts = (conversion) => ({ tenure: '월세', recruitUnits: null, conversion });
const terms = { allowed: true, increase: null, decrease: null, stepKrw: null, notes: [] };
const option = (percent, depositKrw, monthlyRentKrw) => ({
  supplyType: '청년',
  houseType: '18A',
  percent,
  depositKrw,
  monthlyRentKrw,
});

test('비율을 고르는 공고는 어느 비율의 금액인지 적는다', () => {
  const options = [option(30, 55_700_000, 560_000), option(40, 74_300_000, 480_000)];
  assert.deepEqual(rentNote(facts(terms), locations, options), {
    text: '보증금 30% 기준 금액이에요. 보증금은 30%, 40% 중에 고를 수 있어요.',
    calculator: false,
  });
});

test('보증금을 바꿀 수 있으면 계산기로 보낸다', () => {
  assert.equal(rentNote(facts(terms), locations, []).calculator, true);
});

test('바꿀 수 없거나 공고문에 말이 없으면 적지 않는다', () => {
  assert.equal(rentNote(facts({ ...terms, allowed: false }), locations, []), null);
  assert.equal(rentNote(facts(null), locations, []), null);
});
