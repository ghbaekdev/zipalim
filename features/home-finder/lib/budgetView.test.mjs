import assert from 'node:assert/strict';
import test from 'node:test';

import { budgetView } from './budgetView.ts';
import { filterHomes } from './filterHomes.ts';

const FIRST = '청년 1순위';
const SECOND = '청년 2순위';
/** 만원 단위 월세. 한 집에 순위마다 금액이 있다. */
const home = (region, first, second) => {
  const tier = (supplyType, rent) => ({
    supplyType,
    depositKrw: 1_000_000,
    monthlyRentKrw: rent && rent * 10_000,
  });
  const tiers = [tier(FIRST, first), tier(SECOND, second)];
  const { depositKrw, monthlyRentKrw } = tiers[0];
  return {
    key: region,
    name: region,
    address: region,
    region,
    exclusiveAreaM2: 20,
    depositKrw,
    monthlyRentKrw,
    tiers,
    station: null,
    supplies: [{ type: FIRST, count: 1 }],
  };
};
const homes = [home('가', 20, 32), home('나', 24, 30), home('다', 28, 42)];
const filters = (changes) => ({
  maxKrw: null,
  area: null,
  regions: [],
  supplies: [],
  moveIn: null,
  ...changes,
});
const view = (changes) => budgetView(homes, filters(changes), 'rent');
const foundCount = (changes) => filterHomes(homes, filters(changes), 'rent').length;
const second = { supplies: [SECOND] };

test('구간을 고르면 가로축과 빠른 선택도 그 구간의 금액이다', () => {
  const { chart, quick } = view(second);
  assert.deepEqual(chart.axis, {
    startKrw: 300_000,
    stepKrw: 10_000,
    size: 13,
    maxKrw: 420_000,
    overflow: false,
  });
  assert.deepEqual(
    chart.bars.map(({ count }) => count),
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  );
  assert.deepEqual(quick, [300_000, 320_000]);
  for (const maxKrw of quick) assert.ok(foundCount({ ...second, maxKrw }) > 0);
  assert.equal(view({}).chart.axis.startKrw, 200_000);
});

test('칠한 막대는 예산으로 찾은 집 수와 맞는다', () => {
  // 앞서 넣어 둔 예산이 바뀐 가로축의 아래나 위에 있어도 맞는다
  for (const [maxKrw, found] of [
    [290_000, 0],
    [300_000, 1],
    [320_000, 2],
    [410_000, 2],
    [420_000, 3],
    [900_000, 3],
  ]) {
    const { bars } = view({ ...second, maxKrw }).chart;
    const inFilled = bars
      .filter(({ filledPercent }) => filledPercent > 0)
      .reduce((sum, { count }) => sum + count, 0);
    assert.deepEqual([inFilled, foundCount({ ...second, maxKrw })], [found, found], `${maxKrw}`);
    if (!found) assert.ok(bars.every(({ filledPercent }) => filledPercent === 0));
  }
});

test('지역은 막대의 집 수만 바꾸고 가로축은 그대로 둔다', () => {
  const all = view(second);
  const one = view({ ...second, regions: ['나'] });
  assert.deepEqual([one.chart.axis, one.quick], [all.chart.axis, all.quick]);
  assert.equal(
    one.chart.bars.reduce((sum, { count }) => sum + count, 0),
    1,
  );
});

test('고른 유형의 금액을 모르면 그래프 없이 예산만 남긴다', () => {
  const unknown = [home('가', 20, null)];
  const budget = budgetView(unknown, filters({ ...second, maxKrw: 290_000 }), 'rent');
  assert.deepEqual(budget, { chart: null, quick: [], raise: null });
  const none = budgetView(homes, filters({ supplies: ['없는 유형'] }), 'rent');
  assert.deepEqual(none, { chart: null, quick: [], raise: null });
  // 공고의 금액을 하나도 모르면 예산을 묻지 않는다
  assert.equal(budgetView([home('가', null, null)], filters({}), 'rent'), null);
});
