import assert from 'node:assert/strict';
import test from 'node:test';

import { convertedRent, depositRange } from './convertRent.ts';

/** 부천시 행복주택 공고(rent-21656) 표: 보증금, 월세, 증액 한도, 최대 전환 월세, 감액 한도, 최소 전환 월세 */
const bucheon = [
  [26856000, 111900, 10000000, 61900, 22000000, 176060],
  [28436000, 118480, 11000000, 63480, 23000000, 185560],
  [69624000, 290100, 34000000, 120100, 58000000, 459260],
  [41408000, 172530, 20000000, 72530, 34000000, 271690],
  [43844000, 182680, 21000000, 77680, 36000000, 287680],
  [63369000, 264030, 31000000, 109030, 53000000, 418610],
  [67096000, 279570, 33000000, 114570, 56000000, 442900],
  [91789000, 382450, 45000000, 157450, 77000000, 607030],
  [101988000, 424950, 50000000, 174950, 85000000, 672860],
  [122860000, 511910, 61000000, 206910, 103000000, 812320],
  [87144000, 363100, 43000000, 148100, 73000000, 576010],
  [24918000, 103820, 8000000, 63820, 20000000, 162150],
  [26384000, 109930, 9000000, 64930, 22000000, 174090],
  [68220000, 284250, 34000000, 114250, 57000000, 450500],
  [47586000, 198270, 23000000, 83270, 40000000, 314930],
  [50385000, 209940, 25000000, 84940, 42000000, 332440],
];
const lh = {
  increase: { ratePercent: 6, maxRentShare: 0.6 },
  decrease: { ratePercent: 3.5, maxDepositShare: null },
  stepKrw: 1000000,
};
const unit = (depositKrw, monthlyRentKrw, limits = {}) => ({
  depositKrw,
  monthlyRentKrw,
  minDepositKrw: null,
  maxDepositKrw: null,
  ...limits,
});

test('공고 표의 최대·최소 전환 월세와 같다', () => {
  assert.equal(bucheon.length, 16);
  for (const [deposit, rent, up, upRent, down, downRent] of bucheon) {
    const home = unit(deposit, rent);
    assert.equal(convertedRent(home, lh, deposit + up), upRent);
    assert.equal(convertedRent(home, lh, deposit - down), downRent);
    assert.equal(convertedRent(home, lh, deposit), rent);
  }
});

test('월세는 0원 아래로 내려가지 않는다', () => {
  assert.equal(convertedRent(unit(10000000, 50000), lh, 30000000), 0);
});

test('주택형 한도를 비율보다 먼저 쓴다', () => {
  const home = unit(26856000, 111900, { minDepositKrw: 4856000, maxDepositKrw: 36856000 });
  assert.deepEqual(depositRange(home, lh), {
    minKrw: 4856000,
    maxKrw: 36856000,
    stepKrw: 1000000,
  });
});

test('한도가 없으면 비율로 계산하고 단위 아래는 버린다', () => {
  assert.equal(depositRange(unit(69624000, 290100), lh).maxKrw, 103624000);
  const purchase = {
    increase: { ratePercent: 6, maxRentShare: 0.6 },
    decrease: { ratePercent: 3.5, maxDepositShare: 0.9 },
    stepKrw: 100000,
  };
  assert.equal(depositRange(unit(10000000, 100000), purchase).minKrw, 1000000);
  // 정확히 나누어떨어지는 값이 부동소수점 때문에 한 칸 모자라지 않는다.
  assert.equal(depositRange(unit(10000000, 100000), purchase).maxKrw, 22000000);
});

test('안 되는 방향과 한도를 모르는 방향은 기본 보증금에서 멈춘다', () => {
  const home = unit(10000000, 100000, { minDepositKrw: 1000000 });
  assert.equal(depositRange(home, { ...lh, decrease: null }).minKrw, 10000000);
  const unknown = {
    increase: { ratePercent: 6, maxRentShare: null },
    decrease: { ratePercent: 3.5, maxDepositShare: null },
    stepKrw: null,
  };
  assert.deepEqual(depositRange(unit(10000000, 100000), unknown), {
    minKrw: 10000000,
    maxKrw: 10000000,
    stepKrw: 1000000,
  });
});

test('공고문의 최소 증액을 범위에 담고, 없으면 넣지 않는다', () => {
  const increase = { ratePercent: 7, maxRentShare: null, minAddedKrw: 5000000 };
  const limits = unit(3222000, 482600, { maxDepositKrw: 53222000 });
  assert.equal(depositRange(limits, { ...lh, increase }).minAddedKrw, 5000000);
  assert.ok(!('minAddedKrw' in depositRange(limits, lh)));
});
