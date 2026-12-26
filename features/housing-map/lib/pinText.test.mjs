import assert from 'node:assert/strict';
import test from 'node:test';

import { pinLabel, pinName, shortKrw, unitsOf } from './pinText.ts';

const unit = (values) => ({
  supplyType: '일반',
  houseType: '59A',
  exclusiveAreaM2: null,
  supplyAreaM2: null,
  count: null,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...values,
});
const place = (units, name = '마포더클래시') => ({ name, address: '서울 마포구', units });
const rent = { kind: '임대', tenure: '월세', listsLowestOnly: false };
const jeonse = { ...rent, tenure: '전세' };
const sale = { kind: '분양', tenure: '분양', listsLowestOnly: false };

test('shortKrw rounds down so a pin never shows more than the price', () => {
  assert.equal(shortKrw(414_000), '41만');
  assert.equal(shortKrw(101_430_000), '1억');
  assert.equal(shortKrw(329_900_000), '3.2억');
  assert.equal(shortKrw(50_000_000), '5,000만');
});

test('a pin shows the deposit with the rent, the jeonse deposit or the sale price', () => {
  const monthly = unit({ depositKrw: 101_430_000, monthlyRentKrw: 414_000 });
  assert.equal(pinLabel(rent, place([monthly]), null), '1억/41만');
  assert.equal(pinLabel(jeonse, place([unit({ depositKrw: 324_000_000 })]), null), '전세 3.2억');
  assert.equal(pinLabel(sale, place([unit({ salePriceKrw: 510_000_000 })]), null), '분양 5.1억');
});

test('a jeonse-type home that also charges rent shows both amounts', () => {
  const units = [
    unit({ depositKrw: 49_004_000, monthlyRentKrw: 273_310, count: 1 }),
    unit({ depositKrw: 49_004_000, monthlyRentKrw: 350_660, count: 1 }),
  ];
  assert.equal(pinLabel(jeonse, place(units), null), '4,900만/27만~');
  assert.equal(
    pinName(jeonse, place([units[0]]), null),
    '마포더클래시, 보증금 4,900만 4,000원 · 월세 27만 3,310원, 1호',
  );
  const free = unit({ depositKrw: 324_000_000, monthlyRentKrw: 0 });
  assert.equal(pinLabel(jeonse, place([free]), null), '전세 3.2억');
});

test('an Applyhome sale shows the lowest price of the notice, not the highest of a type', () => {
  const applyhome = { ...sale, minSalePriceKrw: 522_000_000 };
  const units = [unit({ salePriceKrw: 590_000_000, count: 154 })];
  assert.equal(pinLabel(applyhome, place(units), null), '분양 5.2억~');
  assert.equal(
    pinName(applyhome, place(units), null),
    '마포더클래시, 분양가 5억 2,200만원부터, 154세대',
  );
});

test('several or partly unknown prices get a tilde', () => {
  const units = [unit({ monthlyRentKrw: 300_000 }), unit({ monthlyRentKrw: 200_000 })];
  assert.equal(pinLabel(rent, place(units), null), '월세 20만~');
  assert.equal(pinLabel(rent, place([units[0], unit({})]), null), '월세 30만~');
  const lowest = { ...sale, listsLowestOnly: true };
  assert.equal(pinLabel(lowest, place([unit({ salePriceKrw: 510_000_000 })]), null), '분양 5.1억~');
});

test('a pin falls back to the deposit without rent, then to a short name', () => {
  const free = unit({ depositKrw: 70_000_000, monthlyRentKrw: 0 });
  assert.equal(pinLabel(rent, place([free]), null), '보증금 7,000만');
  assert.equal(
    pinLabel(rent, place([unit({})], '아주아주아주긴단지이름입니다'), null),
    '아주아주아주긴단지이…',
  );
  assert.equal(pinLabel(rent, place([], ''), null), '서울 마포구');
});

test('only the homes of the chosen types count, unless the place has none', () => {
  const units = [
    unit({ supplyType: '청년', count: 3, monthlyRentKrw: 100_000 }),
    unit({ supplyType: '신혼부부', count: 10, depositKrw: 101_430_000, monthlyRentKrw: 414_000 }),
  ];
  assert.equal(pinLabel(rent, place(units), ['신혼부부']), '1억/41만');
  assert.equal(
    pinName(rent, place(units), ['신혼부부']),
    '마포더클래시, 보증금 1억 143만원 · 월세 41만 4,000원, 10호',
  );
  assert.equal(unitsOf(place(units), ['고령자']).length, 2);
});

test('deposit and rent come from the same home', () => {
  const units = [
    unit({ depositKrw: 180_500_000, monthlyRentKrw: 419_500 }),
    unit({ depositKrw: 90_000_000, monthlyRentKrw: 799_500 }),
  ];
  assert.equal(pinLabel(rent, place(units), null), '9,000만/79만~');
  assert.equal(
    pinName(rent, place(units), null),
    '마포더클래시, 보증금 9,000만원 · 월세 79만 9,500원부터',
  );
  // 한쪽만 아는 집은 짝이 되지 않는다.
  const partly = [unit({ depositKrw: 10_000_000 }), units[0]];
  assert.equal(pinLabel(rent, place(partly), null), '1.8억/41만~');
});
