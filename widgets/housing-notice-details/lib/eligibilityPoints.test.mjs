import assert from 'node:assert/strict';
import test from 'node:test';

import { eligibilityPoints } from './eligibilityPoints.ts';

const income = (label, fields = {}) => ({
  label,
  percent: 100,
  basis: '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: { 2: 6_450_000 },
  ...fields,
});
const asset = (label, totalAssetsKrw) => ({ label, totalAssetsKrw, carKrw: null });
const noIncome = income('기준 없음(일반공급)', {
  percent: null,
  basis: null,
  monthlyLimitKrwByHouseholdSize: null,
});
const facts = (fields = {}) => ({
  targetGroups: [],
  homelessRequired: null,
  marriage: null,
  income: [],
  assets: [],
  subscriptionAccount: { required: null, minPayments: null },
  ageRange: null,
  ...fields,
});
const points = (fields) => eligibilityPoints(facts(fields));
const value = (fields) => points(fields)[0]?.value;

test('요건을 정해진 순서와 말로 적는다', () => {
  assert.deepEqual(
    points({
      targetGroups: ['신혼부부', '예비신혼부부', '한부모가족'],
      homelessRequired: true,
      marriage: { maxYears: 7, includesEngaged: true, unmarriedRequired: false },
      income: [income('외벌이 100%'), income('맞벌이 120%')],
      assets: [asset('2자녀', 417_000_000), asset('자녀 없음', 345_000_000)],
      subscriptionAccount: { required: true, minPayments: 6 },
      ageRange: { min: 19, max: 39 },
    }),
    [
      { label: '대상', value: '신혼부부, 예비신혼부부, 한부모가족' },
      { label: '주택', value: '세대원 모두 무주택' },
      { label: '혼인', value: '7년 이내 (예비부부 가능)' },
      { label: '소득', value: '가구원 수와 맞벌이에 따라 달라요' },
      { label: '총자산', value: '3억 4,500만원 이하부터' },
      { label: '청약통장', value: '필요해요' },
      { label: '나이', value: '만 19세 이상 만 39세 이하' },
    ],
  );
});

test('모르거나 요건이 없으면 줄을 뺀다', () => {
  assert.deepEqual(points(), []);
  assert.deepEqual(
    points({
      homelessRequired: false,
      marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: null },
      income: [noIncome],
      assets: [asset('부동산 기준', null)],
      subscriptionAccount: { required: false, minPayments: null },
      ageRange: { min: null, max: null },
    }),
    [],
  );
});

test('혼인', () => {
  const marriage = (fields) =>
    value({
      marriage: { maxYears: 7, includesEngaged: false, unmarriedRequired: false, ...fields },
    });
  assert.equal(marriage(), '7년 이내');
  assert.equal(marriage({ maxYears: null, unmarriedRequired: true }), '미혼');
});

test('맞벌이 기준이 따로 없으면 맞벌이를 말하지 않는다', () => {
  assert.equal(value({ income: [income('100% 이하')] }), '가구원 수에 따라 달라요');
});

test('배점 구간과 수급자 면제는 소득 요건으로 세지 않는다', () => {
  assert.equal(value({ income: [income('배점 70% 이하')] }), undefined);
  const exempt = { ...noIncome, label: '기준 없음(수급자)' };
  assert.equal(value({ income: [income('100% 이하'), exempt] }), '가구원 수에 따라 달라요');
});

test('기준이 없는 공급 유형이 섞이면 모두에게 걸리는 요건처럼 적지 않는다', () => {
  const byType = '공급 유형에 따라 달라요';
  assert.equal(value({ income: [income('특별공급 100%'), noIncome] }), byType);
  assert.equal(
    value({ assets: [asset('특별공급', 345_000_000), asset('기준 없음(일반공급)', null)] }),
    byType,
  );
});

test('총자산 기준이 하나면 "부터"를 붙이지 않는다', () => {
  assert.equal(value({ assets: [asset('전체', 345_000_000)] }), '3억 4,500만원 이하');
});

test('나이는 아는 쪽만 적는다', () => {
  assert.equal(value({ ageRange: { min: 65, max: null } }), '만 65세 이상');
  assert.equal(value({ ageRange: { min: null, max: 39 } }), '만 39세 이하');
});
