import assert from 'node:assert/strict';
import test from 'node:test';

import { assessHousingNotice } from './assessHousingNotice.ts';

const asOf = '2026-12-24';
const tier = (label, percent, limits) => ({
  label,
  percent,
  basis: '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: limits,
  source: {},
});

// rent-21681 공고문의 값. 출산자녀 가산은 표가 아니라 본문에만 있다.
const facts = {
  tenure: '월세',
  regions: [{ sido: '경기도', sigungu: '하남시' }],
  targetGroups: ['신혼부부', '예비신혼부부', '한부모가족'],
  application: { opensAt: null, closesAt: null, methods: [] },
  recruitUnits: 10,
  homelessRequired: true,
  subscriptionAccount: { required: false, minPayments: null },
  income: [
    tier('신혼부부·한부모가족 100% 이하(2인 가구 110% 이하)', 100, {
      2: 6452897,
      3: 8168429,
      4: 8802202,
    }),
    tier('맞벌이 신혼부부 120% 이하(2인 가구 130% 이하)', 120, {
      2: 7626151,
      3: 9802115,
      4: 10562642,
    }),
  ],
  assets: [],
  ageRange: null,
  marriage: { maxYears: 7, includesEngaged: true, unmarriedRequired: false },
  residency: null,
};
const raised = { ...facts, raisesIncomeForBirths: true };

const family = (income, conditions = {}, fields = {}) => ({
  desired_regions: [],
  marriage_status: 'married',
  marriage_registered_on: '2023-05-01',
  household_size: 3,
  ...fields,
  housing_conditions: {
    householdHomeOwnership: 'not_owned',
    assessedHouseholdIncomeKrw: income,
    dualIncome: false,
    pregnant: false,
    children: [{ bornOn: '2025-05' }],
    ...conditions,
  },
});
const item = (key, notice, profile) =>
  assessHousingNotice(notice, profile, asOf).items.find((found) => found.key === key);

test('본문에만 적힌 출산자녀 가산 안의 소득은 공고 전체 판정에서도 부적합이 아니다', () => {
  assert.equal(item('income', facts, family(8_900_000)).status, '부적합');
  assert.equal(item('income', raised, family(8_900_000)).status, '확인 필요');
  // 10%를 올려도 넘거나, 2023년 3월 28일 전에 태어난 자녀뿐이면 그대로다
  assert.equal(item('income', raised, family(9_100_000)).status, '부적합');
  const older = { children: [{ bornOn: '2021-06' }] };
  assert.equal(item('income', raised, family(8_900_000, older)).status, '부적합');
});

test('혼인 기간이 지나도 6세 이하 자녀가 있으면 확인 필요로 둔다', () => {
  const nineYears = { marriage_registered_on: '2017-05-01' };
  const five = family(5_000_000, { children: [{ bornOn: '2021-06' }] }, nineYears);
  assert.equal(item('target', facts, five).status, '확인 필요');
  assert.equal(item('target', facts, five).missing, undefined);
  assert.notEqual(assessHousingNotice(facts, five, asOf).status, '부적합');

  const teen = family(5_000_000, { children: [{ bornOn: '2012-06' }] }, nineYears);
  assert.equal(item('target', facts, teen).status, '부적합');

  // 임신 중이면 태아도 자녀로 세고, 자녀를 답하지 않았으면 묻는다
  const expecting = family(5_000_000, { children: [], pregnant: true }, nineYears);
  assert.equal(item('target', facts, expecting).status, '확인 필요');
  const silent = family(5_000_000, { children: null }, nineYears);
  assert.equal(item('target', facts, silent).missing, 'children');
  const half = family(5_000_000, { children: [], pregnant: null }, nineYears);
  assert.equal(item('target', facts, half).missing, 'pregnant');

  const only = { ...facts, targetGroups: ['신혼부부', '예비신혼부부'] };
  assert.equal(item('marriage', only, five).status, '확인 필요');
  assert.equal(item('marriage', only, teen).status, '부적합');
});

test('임신 여부를 답하지 않은 부부는 태아를 세면 맞을 수 있는 소득을 부적합으로 보지 않는다', () => {
  const two = (pregnant, fields) =>
    family(7_000_000, { children: [], pregnant }, { household_size: 2, ...fields });
  const income = (profile) => item('income', facts, profile);
  assert.equal(income(two(null)).status, '확인 필요');
  assert.equal(income(two(null)).missing, 'pregnant');
  assert.equal(income(two(true)).status, '확인 필요');
  assert.equal(income(two(false)).status, '부적합');
  // 혼자 사는 사람에게는 배우자의 임신을 가정하지 않는다
  const single = two(null, { marriage_status: 'other', marriage_registered_on: null });
  assert.equal(income(single).status, '부적합');
});
