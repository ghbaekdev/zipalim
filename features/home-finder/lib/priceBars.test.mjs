import assert from 'node:assert/strict';
import test from 'node:test';

import { priceAxis, priceBars } from './priceBars.ts';
import { quickPrices } from './quickPrices.ts';

const EOK = 100_000_000;
/** 부천시 행복주택(rent-21656)의 월세 */
const BUCHEON = [
  103820, 109930, 111900, 118480, 172530, 182680, 198270, 209940, 264030, 279570, 284250, 290100,
  363100, 382450, 424950, 511910,
];
const rents = (...values) => values.map((monthlyRentKrw) => ({ monthlyRentKrw, depositKrw: 1 }));
const deposits = (...values) => values.map((eok) => ({ depositKrw: eok * EOK, monthlyRentKrw: 0 }));
/** 1.5억부터 8억까지 5천만원 간격, 그리고 12억 */
const JEONSE = deposits(...Array.from({ length: 14 }, (_, i) => 1.5 + i / 2), 12);
const filled = (homes, budgetKrw) =>
  priceBars(priceAxis(homes, 'deposit'), homes, 'deposit', budgetKrw).map(
    ({ filledPercent }) => filledPercent,
  );

test('부천 행복주택은 월세 10만원부터 5만원 간격이다', () => {
  const homes = rents(...BUCHEON);
  const axis = priceAxis(homes, 'rent');
  assert.deepEqual(axis, {
    startKrw: 100_000,
    stepKrw: 50_000,
    size: 9,
    maxKrw: 511_910,
    overflow: false,
  });
  assert.deepEqual(
    priceBars(axis, homes, 'rent', null).map(({ count }) => count),
    [4, 3, 1, 4, 0, 2, 1, 0, 1],
  );
});

test('막대는 13개까지이고 넘치는 집은 마지막 막대에 모은다', () => {
  const axis = priceAxis(JEONSE, 'deposit');
  assert.deepEqual(
    [axis.startKrw, axis.stepKrw, axis.size, axis.overflow],
    [1.5 * EOK, EOK / 2, 13, true],
  );
  assert.equal(priceBars(axis, JEONSE, 'deposit', null).at(-1).count, 3);
});

test('예산이 막대 중간이면 그 비율만큼만 칠한다', () => {
  assert.deepEqual(filled(JEONSE, 3.25 * EOK).slice(0, 5), [100, 100, 100, 50, 0]);
  assert.ok(filled(JEONSE, null).every((percent) => percent === 100));
  assert.equal(filled(JEONSE, 12 * EOK).at(-1), 100);
  assert.ok(filled(JEONSE, 8 * EOK).at(-1) < 100);
});

test('예산이 막대 시작 금액과 같아도 살 수 있는 집이 있으면 칠한다', () => {
  const homes = deposits(3, 3, 3, 3.5, 4, 4);
  const [first, ...rest] = filled(homes, 3 * EOK);
  assert.ok(first > 0 && first < 100);
  assert.ok(rest.every((percent) => percent === 0));
  const next = filled(homes, 3.5 * EOK);
  const at = priceBars(priceAxis(homes, 'deposit'), homes, 'deposit', null);
  const start = priceAxis(homes, 'deposit');
  const index = Math.floor((3.5 * EOK - start.startKrw) / start.stepKrw);
  assert.equal(at[index].count, 1);
  assert.ok(next[index] > 0);
});

test('금액을 모르는 집은 막대에서 뺀다', () => {
  const homes = [...deposits(3), { depositKrw: null, monthlyRentKrw: null }];
  const bars = priceBars(priceAxis(homes, 'deposit'), homes, 'deposit', null);
  assert.deepEqual(bars, [{ count: 1, filledPercent: 100 }]);
});

test('금액이 모두 같으면 막대와 빠른 선택이 하나다', () => {
  const homes = rents(600_000, 600_000, 600_000);
  assert.deepEqual(priceBars(priceAxis(homes, 'rent'), homes, 'rent', 600_000), [
    { count: 3, filledPercent: 100 },
  ]);
  assert.deepEqual(quickPrices(homes, 'rent'), [600_000]);
});

test('빠른 선택은 앞쪽 10·25·50% 지점을 어림한 금액이다', () => {
  assert.deepEqual(quickPrices(rents(...BUCHEON), 'rent'), [110_000, 200_000]);
  assert.deepEqual(
    quickPrices(deposits(1.6, 3.8, 3.9, 4.5, 4.9, 5.1, 6, 7, 8, 9), 'deposit'),
    [160_000_000, 390_000_000, 490_000_000],
  );
  assert.deepEqual(quickPrices(deposits(1.6, 3.8, 4.2, 4.9, 5.1, 5.2, 6, 7, 8, 9, 10), 'deposit'), [
    3 * EOK,
    4 * EOK,
    5 * EOK,
  ]);
});
