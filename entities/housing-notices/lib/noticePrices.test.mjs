import assert from 'node:assert/strict';
import test from 'node:test';

import { formatManwon } from './formatHousingFacts.ts';
import { noticePrices } from './noticePrices.ts';

const rent = (depositKrw, monthlyRentKrw) => ({ depositKrw, monthlyRentKrw, salePriceKrw: null });
const sale = (salePriceKrw) => ({ depositKrw: null, monthlyRentKrw: null, salePriceKrw });
const prices = (tenure, units, costs = {}) =>
  noticePrices(tenure, costs, units ? [{ units }] : [], formatManwon).map(
    ({ label, amount }) => `${label} ${amount}`,
  );

test('월세 공고는 보증금과 월세를 만원 단위로 나눠 적는다', () => {
  assert.deepEqual(prices('월세', [rent(26_744_000, 68_100)]), ['보증금 2,674만원', '월세 6만원']);
  assert.deepEqual(prices('월세', [rent(20_250_000, 264_000), rent(36_810_000, 479_500)]), [
    '보증금 2,025만원부터',
    '월세 26만원부터',
  ]);
});

test('전세형과 월세형을 함께 모집하면 월세를 내는 집끼리 짝짓는다', () => {
  // 군산시 국민임대(rent-20935)
  const units = [rent(9_330_000, 82_630), rent(25_856_000, 0), rent(6_664_000, 55_970)];
  assert.deepEqual(prices('월세', units), ['보증금 666만원부터', '월세 5만원부터']);
  // 전세형의 보증금이 더 싸도 섞지 않는다.
  assert.deepEqual(prices('월세', [rent(1_000_000, 0), rent(5_000_000, 100_000)]), [
    '보증금 500만원',
    '월세 10만원',
  ]);
});

test('월세가 없는 집만 있으면 전세나 보증금 하나만 적는다', () => {
  assert.deepEqual(prices('전세', [rent(156_000_000, 0)]), ['전세 1억 5,600만원']);
  assert.deepEqual(prices('월세', [rent(50_000_000, 0)]), ['보증금 5,000만원']);
  // 월세를 받는 전세형 매입임대는 전세라고 적지 않는다.
  assert.deepEqual(prices('전세', [rent(53_092_000, 490_910)]), [
    '보증금 5,309만원',
    '월세 49만원',
  ]);
});

test('분양은 분양가를 적고, 집별 금액을 모르면 적지 않는다', () => {
  assert.deepEqual(prices('분양', [sale(554_143_000), sale(700_000_000)]), [
    '분양가 5억 5,414만원부터',
  ]);
  assert.deepEqual(prices('분양', [sale(null)], { salePriceMinKrw: 100_000_000 }), []);
});

test('집을 정리하지 못했으면 공고 전체의 금액을 쓰고, 그것도 없으면 비운다', () => {
  assert.deepEqual(prices('월세', null, { depositMinKrw: 10_000_000, depositMaxKrw: 20_000_000 }), [
    '보증금 1,000만원부터',
  ]);
  assert.deepEqual(prices('월세', null), []);
});
