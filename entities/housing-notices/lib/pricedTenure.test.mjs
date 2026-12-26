import assert from 'node:assert/strict';
import test from 'node:test';

import { pricedTenure } from './pricedTenure.ts';

test('모든 집이 월세를 받는 전세형만 금액을 월세처럼 다룬다', () => {
  const of = (tenure, monthlyRentMinKrw) => pricedTenure({ tenure, costs: { monthlyRentMinKrw } });
  assert.equal(of('전세', 273_310), '월세');
  assert.equal(of('전세', 0), '전세');
  assert.equal(of('전세', null), '전세');
  assert.equal(of('월세', 0), '월세');
  assert.equal(of('분양', null), '분양');
});
