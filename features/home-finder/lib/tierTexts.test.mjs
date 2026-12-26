import assert from 'node:assert/strict';
import test from 'node:test';

import { myTierTexts, tierIntro, tierOptions } from './tierTexts.ts';

const tier = (label, over, upTo, supplyType = label) => ({
  supplyType,
  label,
  incomeOverKrwByHouseholdSize: over,
  incomeUpToKrwByHouseholdSize: upTo,
  source: { documentHash: 'hash', page: 3 },
});
const limits = { 2: 4_693_016 };
const tiers = [tier('소득 80% 이하', null, limits), tier('소득 80% 초과', limits, null)];
const mine = (label, incomeKrw, limitKrw = 4_693_016) => ({
  supplyType: label,
  label,
  limitKrw,
  incomeKrw,
  householdSize: 2,
});
const labels = (...input) => tierOptions(...input).map(({ label }) => label);

test('내 구간을 앞에 두고 둘 다를 마지막에 둔다', () => {
  assert.deepEqual(tierOptions(tiers, mine('소득 80% 초과', 6_200_000)), [
    { value: '소득 80% 초과', label: '80% 초과 (우리 집)' },
    { value: '소득 80% 이하', label: '80% 이하' },
    { value: null, label: '둘 다' },
  ]);
  assert.deepEqual(labels(tiers, null), ['80% 이하', '80% 초과', '둘 다']);
});

test('구간이 셋이면 버튼도 셋이고 마지막은 모두다', () => {
  const ranks = ['1순위', '2순위', '3순위'].map((label) => tier(label, null, null));
  assert.deepEqual(labels(ranks, null), ['1순위', '2순위', '3순위', '모두']);
});

test('무엇에 따라 금액이 다른지 적는다', () => {
  assert.equal(tierIntro(tiers), '같은 집이라도 소득에 따라 금액이 달라요.');
  const ranks = [tier('청년 1순위', null, null), tier('청년 2순위', null, null)];
  assert.equal(tierIntro(ranks), '같은 집이라도 순위에 따라 금액이 달라요.');
});

test('우리 집의 구간과 기준 금액, 소득을 함께 적는다', () => {
  assert.deepEqual(myTierTexts(tiers, mine('소득 80% 초과', 6_200_000)), {
    title: '우리 집은 80% 초과 금액이에요',
    basis: '2인 가구 80% 기준은 월 469만원이고, 우리 집은 620만원이에요.',
  });
});

test('만원 아래만 달라 같은 금액으로 보이면 끝까지 적는다', () => {
  assert.equal(
    myTierTexts(tiers, mine('소득 80% 초과', 4_693_017)).basis,
    '2인 가구 80% 기준은 월 469만 3,016원이고, 우리 집은 469만 3,017원이에요.',
  );
});

test('기준의 퍼센트는 금액을 가르는 쪽의 것이고, 알 수 없으면 뺀다', () => {
  // sh-315491: 내 구간 이름의 130%는 신청 자격의 상한이다.
  const table = { 2: 5_279_643 };
  const label = '소득 130% 이하(맞벌이 200% 이하)';
  const sh315491 = [tier('소득 80% 이하', null, table), tier(label, table, null)];
  assert.deepEqual(myTierTexts(sh315491, mine(label, 6_200_000, 5_279_643)), {
    title: '우리 집은 130% 이하(맞벌이 200% 이하) 금액이에요',
    basis: '2인 가구 80% 기준은 월 527만원이고, 우리 집은 620만원이에요.',
  });
  // sh-314821
  const half = { 2: 3_519_762 };
  const over = '소득 50% 초과 70% 이하';
  const sh314821 = [tier('소득 50% 이하', null, half), tier(over, half, null)];
  assert.match(myTierTexts(sh314821, mine(over, 4_000_000, 3_519_762)).basis, /^2인 가구 50% 기준/);
  const unnamed = [tier('낮은 구간', null, limits), tier('높은 구간', limits, null)];
  assert.match(myTierTexts(unnamed, mine('높은 구간', 6_200_000)).basis, /^2인 가구 기준은 월 469/);
});
