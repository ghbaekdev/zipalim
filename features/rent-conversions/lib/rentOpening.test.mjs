import assert from 'node:assert/strict';
import test from 'node:test';

import { rentOpening } from './rentOpening.ts';
import { toRentConversion } from './toRentConversion.ts';

const home = (supplyType, depositKrw, monthlyRentKrw, houseType = '22') => ({
  supplyType,
  houseType,
  exclusiveAreaM2: 22,
  count: 1,
  depositKrw,
  monthlyRentKrw,
  salePriceKrw: null,
});
const place = (name, ...units) => ({ name, address: '', units, source: {} });
const opened = (locations, supplyTypes) => {
  const found = rentOpening(locations, supplyTypes);
  if (!found) return null;
  const conversion = { allowed: true, increase: null, decrease: null, stepKrw: null, notes: [] };
  const { places } = toRentConversion({ facts: { tenure: '월세', conversion }, locations });
  const { units } = places.find(({ name }) => name === found.placeName);
  return [found.placeName, units.find(({ key }) => key === found.unitKey).label];
};

// sh-315316
const byClass = [
  place(
    '원에디션강남',
    home('청년 · 소득있음', 84_960_000, 339_000),
    home('청년 · 소득없음', 80_240_000, 320_000),
  ),
  place('고덕자이', home('신혼부부', 127_200_000, 510_000, '48')),
];
// sh-315491
const LOW = '소득 80% 이하(수급계층 포함) · 시세 60%';
const HIGH = '소득 130% 이하(맞벌이 200% 이하) · 시세 70%';
const byTier = [
  place(
    '디컬렉션',
    home(LOW, 71_820_000, 740_100, '1A'),
    home(HIGH, 83_790_000, 863_500, '1A'),
    home(HIGH, 84_630_000, 872_100, '1A'),
  ),
];

test('내 유형의 집이 있는 첫 단지에서 연다', () => {
  assert.deepEqual(opened(byClass, ['신혼부부']), ['고덕자이', '신혼부부 48']);
  assert.deepEqual(opened(byClass, ['청년 · 소득없음']), ['원에디션강남', '청년 · 소득없음 22']);
});

test('내 소득 구간의 첫 집에서 연다', () => {
  assert.deepEqual(opened(byTier, [HIGH]), [
    '디컬렉션',
    `${HIGH} 1A · 보증금 8,379만원 / 월 86만 3,500원`,
  ]);
});

test('유형을 모르거나 계산할 수 있는 집이 없으면 처음 그대로 연다', () => {
  assert.equal(rentOpening(byClass, []), null);
  assert.equal(rentOpening(byClass, ['고령자']), null);
  assert.equal(rentOpening([place('가', home('신혼부부', null, 100_000))], ['신혼부부']), null);
});
