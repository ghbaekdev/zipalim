import assert from 'node:assert/strict';
import test from 'node:test';

import { compareRent } from './compareRent.ts';

const unit = {
  depositKrw: 101988000,
  monthlyRentKrw: 424950,
  minDepositKrw: 16988000,
  maxDepositKrw: 151988000,
};
const terms = {
  increase: { ratePercent: 6, maxRentShare: null },
  decrease: { ratePercent: 3.5, maxDepositShare: null },
  stepKrw: 1000000,
};
const compare = (depositKrw, loan = null) => compareRent(unit, terms, depositKrw, loan);

test('월세와 대출이자를 더해 비교한다', () => {
  assert.deepEqual(compare(121988000, { cashKrw: 50000000, ratePercent: 3 }), {
    base: { rentKrw: 424950, interestKrw: 129970, totalKrw: 554920 },
    changed: { rentKrw: 324950, interestKrw: 179970, totalKrw: 504920 },
    headline: '매달 내는 돈이 5만원 줄어요',
  });
});

test('대출을 계산하지 않으면 월세만 비교한다', () => {
  assert.equal(compare(121988000).headline, '월세가 10만원 줄어요');
  assert.equal(compare(121988000).changed.interestKrw, 0);
  assert.equal(compare(100988000).headline, '월세가 2,910원 늘어요');
});

test('기본 조건이거나 차이가 없을 때의 문장', () => {
  assert.equal(compare(101988000).headline, '보증금을 움직여 비교해 보세요');
  const same = compare(121988000, { cashKrw: 0, ratePercent: 6 });
  assert.equal(same.headline, '매달 내는 돈이 같아요');
});

test('현금이 보증금보다 많거나 금리가 0이면 이자는 0원이다', () => {
  for (const loan of [
    { cashKrw: 200000000, ratePercent: 3 },
    { cashKrw: 0, ratePercent: 0 },
  ]) {
    const { base, changed } = compare(121988000, loan);
    assert.deepEqual([base.interestKrw, changed.interestKrw], [0, 0]);
  }
});
