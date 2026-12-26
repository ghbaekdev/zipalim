import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeTieredUnits } from './mergeTieredUnits.ts';
import { myPriceTier, switchablePriceTiers } from './myPriceTier.ts';

const LOW = '소득 80% 이하 · 시중시세 70%';
const HIGH = '소득 80% 초과 · 시중시세 80%';
const tier = (supplyType, label, over, upTo) => ({
  supplyType,
  label,
  incomeOverKrwByHouseholdSize: over,
  incomeUpToKrwByHouseholdSize: upTo,
  source: { documentHash: 'hash', page: 3 },
});
const limits = { 2: 4_693_016 };
const tiers = [tier(LOW, '소득 80% 이하', null, limits), tier(HIGH, '소득 80% 초과', limits, null)];
const profile = (size, income, { status = 'married', ...conditions } = {}) => ({
  marriage_status: status,
  household_size: size,
  housing_conditions: { assessedHouseholdIncomeKrw: income, ...conditions },
});
const mine = (size, income, list = tiers) =>
  myPriceTier(list, profile(size, income))?.supplyType ?? null;

test('기준 금액까지는 이하, 1원이라도 넘으면 초과 구간이다', () => {
  assert.deepEqual(myPriceTier(tiers, profile(2, 6_200_000)), {
    supplyType: HIGH,
    label: '소득 80% 초과',
    limitKrw: 4_693_016,
    incomeKrw: 6_200_000,
    householdSize: 2,
  });
  assert.equal(mine(2, 4_693_016), LOW);
  assert.equal(mine(2, 4_693_017), HIGH);
  assert.equal(mine(2, 0), LOW);
});

test('소득이나 가구원 수를 모르거나 기준표에 없는 가구원 수면 정하지 않는다', () => {
  assert.equal(myPriceTier(tiers, null), null);
  assert.equal(myPriceTier(tiers, { marriage_status: null, household_size: 2 }), null);
  assert.equal(mine(5, 6_200_000), null);
  assert.equal(mine(2, null), null);
  assert.equal(mine(null, 6_200_000), null);
  assert.equal(mine(2, 6_200_000, []), null);
  // 한 구간에만 내 가구원 수의 금액이 있으면 다른 구간일 수도 있다.
  const uneven = [tiers[0], tier(HIGH, '소득 80% 초과', { 3: 5_000_000 }, null)];
  assert.equal(mine(2, 3_000_000, uneven), null);
});

test('부부인데 1인이면 가구원 수를 답하지 않은 것으로 본다', () => {
  const single = [
    tier(LOW, '소득 80% 이하', null, { 1: 3_000_000 }),
    tier(HIGH, '소득 80% 초과', { 1: 3_000_000 }, null),
  ];
  const statusTier = (status) =>
    myPriceTier(single, profile(1, 4_000_000, { status }))?.supplyType ?? null;
  assert.equal(statusTier('married'), null);
  assert.equal(statusTier('prospective'), null);
  assert.equal(statusTier('other'), HIGH);
});

test('소득으로 갈리지 않는 구간이 하나라도 있으면 정하지 않는다', () => {
  const ranks = [tier('1순위', '1순위', null, null), tier('2순위', '2순위', null, null)];
  assert.equal(mine(2, 6_200_000, ranks), null);
  const middle = tier('소득 70% 초과 80% 이하', '소득 70% 초과 80% 이하', null, null);
  assert.equal(mine(2, 6_200_000, [...tiers, middle]), null);
});

test('세 구간 중 둘에 들면 정하지 않고, 하나에만 들면 그 구간이다', () => {
  const three = [
    tier('가', '소득 50% 이하', null, { 2: 3_000_000 }),
    tier('나', '소득 70% 이하', null, { 2: 4_000_000 }),
    tier('다', '소득 70% 초과', { 2: 4_000_000 }, null),
  ];
  assert.equal(mine(2, 2_000_000, three), null);
  assert.equal(mine(2, 3_500_000, three), '나');
  assert.equal(mine(2, 5_000_000, three), '다');
});

test('임신 중이면 태아를 세어도 같은 구간일 때만 정한다', () => {
  const table = { 2: 4_000_000, 3: 5_000_000 };
  const list = [tier(LOW, '이하', null, table), tier(HIGH, '초과', table, null)];
  const pregnant = (size, income) =>
    myPriceTier(list, profile(size, income, { pregnant: true }))?.supplyType ?? null;
  assert.equal(pregnant(2, 3_900_000), LOW);
  assert.equal(pregnant(2, 4_500_000), null);
  assert.equal(pregnant(2, 5_500_000), HIGH);
  assert.equal(pregnant(3, 5_500_000), null);
});

test('sh-315491: 80% 기준을 넘으면 130% 이하 구간이고 5인까지만 정한다', () => {
  const table = { 2: 5_279_643, 3: 6_534_743, 4: 7_041_762, 5: 7_461_588 };
  const low = '소득 80% 이하(수급계층 포함) · 시세 60%';
  const high = '소득 130% 이하(맞벌이 200% 이하) · 시세 70%';
  const list = [
    tier(low, '소득 80% 이하', null, table),
    tier(high, '소득 130% 이하(맞벌이 200% 이하)', table, null),
  ];
  assert.equal(mine(2, 5_279_643, list), low);
  assert.equal(mine(2, 5_279_644, list), high);
  assert.equal(mine(5, 7_461_588, list), low);
  assert.equal(mine(6, 7_461_588, list), null);
});

test('sh-314821: 70% 상한이 빠진 초과 구간도 고른다', () => {
  const table = { 1: 2_669_354, 2: 3_519_762, 3: 4_084_215, 4: 4_401_101, 5: 4_663_493 };
  const list = [
    tier('소득 50% 이하', '소득 50% 이하', null, table),
    tier('소득 50% 초과 70% 이하', '소득 50% 초과 70% 이하', table, null),
  ];
  assert.equal(mine(2, 3_519_762, list), '소득 50% 이하');
  assert.equal(mine(2, 3_519_763, list), '소득 50% 초과 70% 이하');
});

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
const merged = (...units) => mergeTieredUnits([{ name: '가', address: '서울', units }]);

test('모든 집이 요약의 구간들로 나뉠 때만 구간을 고르게 한다', () => {
  const both = [unit(LOW), unit(HIGH, { depositKrw: 317_081_000 })];
  assert.deepEqual(switchablePriceTiers(tiers, merged(...both)), tiers);
  assert.deepEqual(switchablePriceTiers([], merged(...both)), []);
  assert.deepEqual(switchablePriceTiers([tiers[0]], merged(...both)), []);
  assert.deepEqual(switchablePriceTiers([...tiers, tiers[0]], merged(...both)), []);
  assert.deepEqual(switchablePriceTiers(tiers, []), []);
  // 구간이 없는 집이나 합치지 못한 집이 섞이면 구간의 금액이라고 말할 수 없다.
  const mixed = merged(...both, unit('신혼부부', { houseType: '46A' }));
  assert.deepEqual(switchablePriceTiers(tiers, mixed), []);
  const apart = merged(unit(LOW), unit(HIGH, { count: 2 }));
  assert.deepEqual(switchablePriceTiers(tiers, apart), []);
});
