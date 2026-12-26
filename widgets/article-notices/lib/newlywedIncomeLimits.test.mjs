import assert from 'node:assert/strict';
import test from 'node:test';

import { incomeNotices } from './incomeNotices.fixture.mjs';
import { newlywedIncomeLimits, NO_INCOME_LIMIT } from './newlywedIncomeLimits.ts';

const limitsOf = (slug) =>
  newlywedIncomeLimits(incomeNotices[slug].facts, incomeNotices[slug].tracks);
const limits = (single, dual) => ({
  single: { min: single[0], max: single.at(-1) },
  dual: { min: dual[0], max: dual.at(-1) },
});

test('one income and dual income limits come from the couple tiers', () => {
  assert.deepEqual(limitsOf('rent-21693'), limits([6452897], [7626151]));
  assert.deepEqual(limitsOf('lh-2015122300021202'), limits([4693016], [5866270]));
});

test('a tier made for two people replaces the general one', () => {
  assert.deepEqual(limitsOf('rent-21698'), limits([6452897], [7626151]));
});

test('several steps or sizes become a range', () => {
  assert.deepEqual(limitsOf('sh-315160'), limits([7039524, 8799405], [10559286, 11732540]));
  assert.deepEqual(limitsOf('sale-2026000652'), limits([7533763, 10547268], [9040516, 12054021]));
});

test('a sale table that starts at three people also covers two', () => {
  assert.deepEqual(limitsOf('sale-1539'), limits([7533763, 9793892], [9040516, 15067526]));
});

test('a couple supply without an income rule is not given the youth amounts', () => {
  assert.equal(limitsOf('soco-6953'), NO_INCOME_LIMIT);
});

test('tiers that do not say who is a dual income couple are left out', () => {
  assert.equal(limitsOf('rent-21692'), null);
});

test('a notice that couples cannot apply for has no limits', () => {
  assert.equal(limitsOf('soco-6952'), null);
});

test('a tier shared by both kinds of couples counts for both', () => {
  const tier = (label, percent, amount) => ({
    label,
    percent,
    basis: '도시근로자 월평균소득',
    monthlyLimitKrwByHouseholdSize: { 2: amount },
  });
  const income = [
    tier('신혼부부 2인 110% 이하', 110, 6452897),
    tier('맞벌이 신혼부부 2인 130% 이하', 130, 7626151),
    tier('신혼부부·한부모가족·맞벌이 신혼부부 3순위 150% 이하', 150, 8799405),
  ];
  assert.deepEqual(
    newlywedIncomeLimits({ tenure: '월세', targetGroups: ['신혼부부'], income }, []),
    limits([6452897, 8799405], [7626151, 8799405]),
  );
});

test('a tier that only scores points is not a limit', () => {
  assert.deepEqual(limitsOf('sale-1535'), limits([7533763, 9793892], [9040516, 15067526]));
});

test('a notice is left out when its dual income limit is not certain', () => {
  // 맞벌이 금액이 괄호 안에만 있거나(sale-1536), 가산 구간에 섞여 있다(rent-21628).
  assert.equal(limitsOf('sale-1536'), null);
  assert.equal(limitsOf('rent-21628'), null);
});
