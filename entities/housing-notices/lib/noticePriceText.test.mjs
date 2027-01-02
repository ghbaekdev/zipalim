import assert from 'node:assert/strict';
import test from 'node:test';

import { noticePriceText } from './noticePriceText.ts';

const unit = (values) => ({
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...values,
});
const rent = (depositKrw, monthlyRentKrw) => unit({ depositKrw, monthlyRentKrw });
const text = (tenure, units, costs = {}) => noticePriceText(tenure, costs, [{ units }]);

test('집에 적힌 가장 낮은 금액에 부터를 붙이고, 금액이 하나면 뺀다', () => {
  assert.equal(
    text('월세', [rent(50_000_000, 250_000), rent(126_000_000, 510_000)]),
    '보증금 5,000만원부터 · 월 25만원부터',
  );
  assert.equal(text('월세', [rent(50_000_000, 534_000)]), '보증금 5,000만원 · 월 53만 4,000원');
  assert.equal(text('분양', [unit({ salePriceKrw: 467_620_000 })]), '분양가 4억 6,762만원');
});

test('월세가 없는 집만 있으면 월세를 적지 않고, 섞여 있으면 월세를 내는 집끼리 짝짓는다', () => {
  assert.equal(text('전세', [rent(300_000_000, 0)]), '전세 3억원');
  // 월세를 받는 전세형은 보증금과 월세로 적는다.
  assert.equal(
    text('전세', [rent(49_004_000, 273_310)]),
    '보증금 4,900만 4,000원 · 월 27만 3,310원',
  );
  assert.equal(
    text('월세', [rent(50_000_000, 0), rent(60_000_000, 100_000)]),
    '보증금 6,000만원 · 월 10만원',
  );
});

test('집의 금액을 모르면 공고 전체의 금액을 쓰고, 그것도 없으면 null이다', () => {
  const costs = { depositMinKrw: 10_000_000, depositMaxKrw: 20_000_000 };
  assert.equal(text('월세', [rent(null, null)], costs), '보증금 1,000만원부터');
  assert.equal(text('월세', [rent(null, null)]), null);
  assert.equal(text('분양', [unit({})], { salePriceMinKrw: 100_000_000 }), null);
});
