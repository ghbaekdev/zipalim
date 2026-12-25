import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeTieredUnits, placesInTier, totalUnits } from './mergeTieredUnits.ts';

const LOW = '소득 80% 이하 · 시중시세 70%';
const HIGH = '소득 80% 초과 · 시중시세 80%';

const unit = (supplyType, fields = {}) => ({
  supplyType,
  houseType: '36A',
  exclusiveAreaM2: 36.96,
  count: 1,
  depositKrw: 277_446_000,
  monthlyRentKrw: 0,
  salePriceKrw: null,
  ...fields,
});
const place = (units) => ({
  name: '강남역삼동 엔트라움',
  address: '서울특별시 강남구 역삼동 1',
  units,
  source: { documentHash: 'hash', page: 3 },
});
const merge = (...units) => mergeTieredUnits([place(units)])[0].units;
const pair = (first, second) => merge(unit(first), unit(second, { depositKrw: 317_081_000 }));

test('소득 구간만 다른 줄은 순서대로 합쳐 금액이 낮은 구간을 앞에 둔다', () => {
  const rows = (supplyType, depositKrw) =>
    [1, 2, 3].map((floor) =>
      unit(supplyType, { depositKrw, count: floor, houseType: '36A', monthlyRentKrw: floor }),
    );
  const units = merge(...rows(HIGH, 317_081_000), ...rows(LOW, 277_446_000));
  assert.equal(units.length, 3);
  assert.deepEqual(units[0], {
    ...unit(LOW, { monthlyRentKrw: 1 }),
    tiers: [
      { supplyType: LOW, depositKrw: 277_446_000, monthlyRentKrw: 1 },
      { supplyType: HIGH, depositKrw: 317_081_000, monthlyRentKrw: 1 },
    ],
  });
  assert.deepEqual(
    units.map(({ count }) => count),
    [1, 2, 3],
  );
});

test('순위만 다른 줄도 합친다', () => {
  const units = pair('청년 1순위 · 시중시세 40%', '청년 2·3순위 · 시중시세 50%');
  assert.equal(units.length, 1);
  assert.equal(units[0].tiers.length, 2);
});

test('대상이나 공급 방식이 다르거나 구간 이름이 아니면 합치지 않는다', () => {
  const names = [
    ['청년', '신혼부부'],
    ['청년 1순위', '신혼부부 1순위'],
    ['그 외(소득 70% 이하) · 시중시세 40%', '수급자·지원대상 한부모가족·차상위계층 · 시중시세 30%'],
    ['수급자 · 시세 30%', '그 외 · 시세 40%'],
    ['차상위계층 · 시세 30%', '그 외 · 시세 40%'],
    ['청년 특별공급', '청년 일반공급'],
    ['청년 특별공급 1순위', '청년 일반공급 1순위'],
    ['일반', '주거약자'],
  ];
  for (const [first, second] of names) {
    const units = pair(first, second);
    assert.equal(units.length, 2, `${first} / ${second}`);
    assert.deepEqual(
      units.map(({ tiers }) => tiers),
      [[], []],
    );
  }
});

test('구간끼리 줄 수나 호수가 다르면 합치지 않는다', () => {
  assert.equal(merge(unit(LOW), unit(LOW), unit(LOW), unit(HIGH), unit(HIGH)).length, 5);
  assert.equal(merge(unit(LOW), unit(HIGH, { count: 2 })).length, 2);
});

test('주택형이나 면적이 다르면 합치지 않고, 남은 줄의 순서를 지킨다', () => {
  assert.equal(merge(unit(LOW), unit(HIGH, { houseType: '36B' })).length, 2);
  assert.equal(merge(unit(LOW), unit(HIGH, { exclusiveAreaM2: 40 })).length, 2);
  const units = merge(unit('일반'), unit('일반', { houseType: '36B' }), unit('주거약자'));
  assert.deepEqual(
    units.map(({ supplyType, houseType }) => `${supplyType} ${houseType}`),
    ['일반 36A', '일반 36B', '주거약자 36A'],
  );
});

test('입력을 바꾸지 않는다', () => {
  const locations = [place([unit(HIGH, { depositKrw: 317_081_000 }), unit(LOW)])];
  const before = structuredClone(locations);
  mergeTieredUnits(locations);
  assert.deepEqual(locations, before);
});

test('합계는 호수를 모두 알고 모집 호수를 넘지 않을 때만 낸다', () => {
  const places = (...counts) =>
    mergeTieredUnits([place(counts.map((count) => unit('일반', { count })))]);
  assert.equal(totalUnits(places(100, 53), 153), 153);
  assert.equal(totalUnits(places(100, 53), 200), 153);
  assert.equal(totalUnits(places(100, 53), null), 153);
  assert.equal(totalUnits(places(100, null), 153), null);
  assert.equal(totalUnits(places(153, 153), 153), null);
  assert.equal(totalUnits([], 153), null);
});

test('한 구간의 줄만 남기면 집 수와 그 구간의 최대 전환 금액이 그대로다', () => {
  const locations = [
    place([
      unit(LOW, { maxDepositKrw: 300_000_000 }),
      unit(HIGH, { depositKrw: 317_081_000, maxDepositKrw: 340_000_000 }),
    ]),
  ];
  const [{ units }] = placesInTier(locations, HIGH);
  assert.equal(units.length, mergeTieredUnits(locations)[0].units.length);
  assert.deepEqual(units, [
    { ...unit(HIGH, { depositKrw: 317_081_000, maxDepositKrw: 340_000_000 }), tiers: [] },
  ]);
});
