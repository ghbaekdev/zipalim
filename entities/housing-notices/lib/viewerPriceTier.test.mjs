import assert from 'node:assert/strict';
import test from 'node:test';

import { viewerPriceTier } from './viewerPriceTier.ts';

const source = { documentHash: 'hash', page: 3 };
const tier = (supplyType, over, upTo) => ({
  supplyType,
  label: supplyType,
  incomeOverKrwByHouseholdSize: over,
  incomeUpToKrwByHouseholdSize: upTo,
  source,
});
const limit = (label, percent, limits) => ({
  label,
  percent,
  basis: percent === null ? null : '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: limits,
  source,
});
const factsOf = (...income) => ({
  tenure: '월세',
  regions: [{ sido: '서울특별시', sigungu: '동작구' }],
  targetGroups: ['신혼부부'],
  homelessRequired: true,
  subscriptionAccount: { required: false, minPayments: null },
  income,
  assets: [],
  ageRange: null,
  marriage: { maxYears: 7, includesEngaged: true, unmarriedRequired: false },
  residency: null,
});

const LOW = '소득 80% 이하(수급계층 포함) · 시세 60%';
const HIGH = '소득 130% 이하(맞벌이 200% 이하) · 시세 70%';
const line = { 2: 5_279_643, 3: 6_534_743 };
const cap = limit('소득 130% 이하', 130, { 2: 8_212_778, 3: 10_618_958 });
const sh315491 = {
  tiers: [tier(LOW, null, line), tier(HIGH, line, null)],
  facts: factsOf(
    limit('소득 80% 이하(수급계층 포함)', 80, line),
    cap,
    limit('맞벌이 소득 200% 이하', 200, { 2: 12_319_167, 3: 16_336_858 }),
  ),
};
const half = { 2: 3_519_762 };
const sh314821 = {
  tiers: [tier('소득 50% 이하', null, half), tier('소득 50% 초과 70% 이하', half, null)],
  facts: factsOf(limit('소득 50% 이하', 50, half), limit('소득 70% 이하', 70, { 2: 4_693_016 })),
};
const mine = ({ tiers, facts }, income, conditions = {}) =>
  viewerPriceTier(
    tiers,
    facts,
    {
      desired_regions: [],
      marriage_status: 'married',
      marriage_registered_on: '2024-05-01',
      household_size: 2,
      housing_conditions: { assessedHouseholdIncomeKrw: income, ...conditions },
    },
    '2026-12-20',
  )?.supplyType ?? null;

test('조건이 없으면 정하지 않는다', () => {
  assert.equal(viewerPriceTier(sh315491.tiers, sh315491.facts, null, '2026-12-20'), null);
});

test('sh-314821: 신청 자격의 상한을 넘으면 정하지 않는다', () => {
  assert.equal(mine(sh314821, 6_200_000), null);
  assert.equal(mine(sh314821, 4_000_000), '소득 50% 초과 70% 이하');
});

test('sh-315491: 맞벌이인지에 따라 상한을 넘을 수 있으면 정하지 않는다', () => {
  assert.equal(mine(sh315491, 9_000_000), null);
  assert.equal(mine(sh315491, 9_000_000, { dualIncome: false }), null);
  assert.equal(mine(sh315491, 9_000_000, { dualIncome: true }), HIGH);
});

test('sh-315491: 맞벌이인지 몰라도 모든 상한 안이면 정한다', () => {
  assert.equal(mine(sh315491, 6_200_000), HIGH);
  assert.equal(mine(sh315491, 8_212_778), HIGH);
  assert.equal(mine(sh315491, 4_000_000), LOW);
});

/** 구간이 우리 가구의 것인지 몰라 소득이 확인 필요인 공고 */
const unsure = (...income) => ({
  tiers: sh315491.tiers,
  facts: factsOf(limit('한부모 130% 이하', 130, cap.monthlyLimitKrwByHouseholdSize), ...income),
});

test('확인 필요여도 알려진 모든 상한 안이면 정하고, 금액을 가르는 기준과 배점은 상한으로 보지 않는다', () => {
  assert.equal(mine(unsure(), 6_200_000), HIGH);
  assert.equal(mine(unsure(limit('한부모 80% 이하', 80, line)), 6_200_000), HIGH);
  assert.equal(mine(unsure(limit('배점 100% 이하', 100, { 2: 6_000_000 })), 6_200_000), HIGH);
  assert.equal(mine(unsure(limit('한부모 100% 이하', 100, { 2: 6_000_000 })), 6_200_000), null);
});

test('내 가구원 수의 상한을 모르거나 소득 기준이 없으면 정하지 않는다', () => {
  assert.equal(mine(unsure(limit('한부모 150% 이하', 150, { 3: 9_000_000 })), 6_200_000), null);
  assert.equal(mine({ ...sh315491, facts: factsOf() }, 6_200_000), null);
});

test('수급자여서 상한을 면제받을 수 있어도 넘은 소득으로는 정하지 않는다', () => {
  assert.equal(mine(sh315491, 20_000_000, { lowIncomeEligible: true }), null);
});

test('sh-314821: 소득이 맞아도 공고 전체가 부적합이면 정하지 않는다', () => {
  const { tiers, facts } = sh314821;
  const couple = {
    desired_regions: [],
    marriage_status: 'married',
    marriage_registered_on: '2024-05-01',
    household_size: 2,
    housing_conditions: { assessedHouseholdIncomeKrw: 4_000_000, children: [], pregnant: false },
  };
  const tierOf = (profile) => viewerPriceTier(tiers, facts, profile, '2026-12-20')?.supplyType;
  assert.equal(tierOf(couple), '소득 50% 초과 70% 이하');
  // 신혼부부만 신청하는 공고의 미혼
  const single = { ...couple, marriage_status: 'other', marriage_registered_on: null };
  assert.equal(tierOf(single), undefined);
  const owner = { ...couple.housing_conditions, householdHomeOwnership: 'owned' };
  assert.equal(tierOf({ ...couple, housing_conditions: owner }), undefined);
});

test('sh-315491: 희망 지역만 다르면 우리 집의 금액을 알려준다', () => {
  const regions = ['강서구', '구로구', '도봉구'].map((sigungu) => ({
    sido: '서울특별시',
    sigungu,
  }));
  const facts = { ...sh315491.facts, regions };
  const tierOf = (conditions = {}) =>
    viewerPriceTier(
      sh315491.tiers,
      facts,
      {
        desired_regions: ['경기도|하남시'],
        marriage_status: 'married',
        marriage_registered_on: '2024-05-01',
        household_size: 2,
        housing_conditions: { assessedHouseholdIncomeKrw: 6_200_000, ...conditions },
      },
      '2026-12-20',
    )?.supplyType;
  assert.equal(tierOf(), HIGH);
  // 다른 조건이 맞지 않으면 희망 지역과 관계없이 정하지 않는다.
  assert.equal(tierOf({ householdHomeOwnership: 'owned' }), undefined);
  assert.equal(tierOf({ assessedHouseholdIncomeKrw: 20_000_000 }), undefined);
});
