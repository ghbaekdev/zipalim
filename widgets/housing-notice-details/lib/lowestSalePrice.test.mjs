import assert from 'node:assert/strict';
import test from 'node:test';

import { toSimilarNotice } from '../../../features/similar-notices/lib/toSimilarNotice.ts';
import { areaPrices } from './areaPrices.ts';
import { noticeFigures } from './noticeFigures.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const home = (houseType, exclusiveAreaM2, count, salePriceKrw = 420_000_000) => ({
  supplyType: '일반',
  houseType,
  exclusiveAreaM2,
  count,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw,
  tiers: [],
});

/** 공고 머리, 면적별 금액, 비슷한 공고에 나오는 분양가 */
function salePrices(units, salePriceMaxKrw, recruitUnits = 100) {
  const facts = {
    tenure: '분양',
    regions: [],
    targetGroups: [],
    application: { opensAt: null, closesAt: null, methods: [] },
    recruitUnits,
    exclusiveAreaM2: { min: null, max: null },
    costs: { salePriceMinKrw: 390_000_000, salePriceMaxKrw },
  };
  const places = [{ name: '당수', address: '경기도 수원시', units }];
  const { rows, homes } = areaPrices({ facts, locations: places }, places);
  const notice = { slug: 'sale', title: 'sale', kind: '분양', supplier: 'LH', regions: [] };
  return {
    head: noticeFigures(facts, places)[0].value,
    rows: (rows ?? homes).map(({ price }) => price),
    similar: toSimilarNotice(
      { ...notice, supplyType: '', announceDate: null, startsOn: null, endsOn: null },
      facts,
      places,
      now,
    ).price,
  };
}

test('공고의 최고가가 집에 적힌 금액보다 높으면 어디서나 부터를 붙인다', () => {
  assert.deepEqual(salePrices([home('59A', 59.98, 100)], 500_000_000), {
    head: '4억 2,000만원부터',
    rows: ['4억 2,000만원부터'],
    similar: '분양가 4억 2,000만원부터',
  });
});

test('주택형이 여럿이고 적힌 금액이 같아도 부터를 붙인다', () => {
  const units = [home('59A', 59.98, 50), home('74A', 74.95, 50)];
  assert.deepEqual(salePrices(units, 500_000_000), {
    head: '4억 2,000만원부터',
    rows: ['4억 2,000만원부터', '4억 2,000만원부터'],
    similar: '분양가 4억 2,000만원부터',
  });
});

test('몇 집만 모집해 집을 하나씩 적을 때도 같다', () => {
  assert.deepEqual(salePrices([home('59A', 59.98, 1)], 500_000_000, 1), {
    head: '4억 2,000만원부터',
    rows: ['분양가 4억 2,000만원부터'],
    similar: '분양가 4억 2,000만원부터',
  });
});

test('최고가가 집에 적힌 금액과 같거나 모르면 부터를 붙이지 않는다', () => {
  for (const max of [420_000_000, null]) {
    assert.deepEqual(salePrices([home('59A', 59.98, 100)], max), {
      head: '4억 2,000만원',
      rows: ['4억 2,000만원'],
      similar: '분양가 4억 2,000만원',
    });
  }
});
