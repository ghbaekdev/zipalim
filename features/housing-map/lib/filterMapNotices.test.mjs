import assert from 'node:assert/strict';
import test from 'node:test';

import { filterMapNotices } from './filterMapNotices.ts';
import { emptyMapFilters } from './mapSearchParams.ts';

const unit = (over = {}) => ({
  supplyType: '전체',
  houseType: 'x',
  exclusiveAreaM2: null,
  supplyAreaM2: null,
  count: 1,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...over,
});
const place = (lat, lng, units = [unit()]) => ({
  name: 'p',
  address: 'a',
  position: lat === null ? null : { lat, lng },
  approximate: false,
  station: null,
  units,
  sourcePage: null,
});
const notice = (key, over = {}) => ({
  key,
  kind: '임대',
  tenure: '월세',
  status: '접수 중',
  regions: ['서울특별시|서초구'],
  matchesConditions: false,
  places: [place(37.5, 127)],
  ...over,
});
const run = (notices, filters = {}, bounds = null) =>
  filterMapNotices(notices, { ...emptyMapFilters, ...filters }, bounds);

test('no filters keeps every notice with its positioned places', () => {
  const result = run([notice('a', { places: [place(null), place(37.5, 127)] })]);
  assert.deepEqual(
    result.map((r) => r.places),
    [[1]],
  );
});

test('area filter is per address on exclusive area', () => {
  const n = notice('a', {
    places: [
      place(37.5, 127, [unit({ exclusiveAreaM2: 20 })]),
      place(37.6, 127, [unit({ exclusiveAreaM2: 40 })]),
    ],
  });
  assert.deepEqual(run([n], { areaMin: 30 })[0].places, [1]);
  assert.deepEqual(run([n], { areaMax: 30 })[0].places, [0]);
  assert.deepEqual(run([n], { areaMin: 10, areaMax: 50 })[0].places, [0, 1]);
});

test('unparsed area never matches an area filter', () => {
  const n = notice('a', { places: [place(37.5, 127, [unit({ exclusiveAreaM2: null })])] });
  assert.deepEqual(run([n], { areaMin: 0 }), []);
  assert.deepEqual(run([n], { areaMax: 999 }), []);
});

test('sale price filter applies per address and keeps sales only', () => {
  const sale = notice('s', {
    kind: '분양',
    tenure: '분양',
    places: [
      place(37.5, 127, [unit({ salePriceKrw: 400000000 })]),
      place(37.6, 127, [unit({ salePriceKrw: 800000000 })]),
      place(37.7, 127, [unit({ salePriceKrw: null })]),
    ],
  });
  const rent = notice('r', { places: [place(37.5, 127, [unit({ salePriceKrw: 1 })])] });
  assert.deepEqual(
    run([rent, sale], { priceMax: 500000000 }).map((r) => [r.notice.key, r.places]),
    [['s', [0]]],
  );
  assert.deepEqual(run([rent, sale], { priceMin: 700000000 })[0].places, [1]);
  assert.deepEqual(run([rent, sale], { priceMin: 500000000, priceMax: 700000000 }), []);
});

test('sale price filter matches the range between the lowest and the top price of a home', () => {
  const sale = notice('s', {
    kind: '분양',
    tenure: '분양',
    places: [
      place(37.5, 127, [
        unit({ exclusiveAreaM2: 59, minSalePriceKrw: 480000000, salePriceKrw: 560000000 }),
        unit({ exclusiveAreaM2: 84, minSalePriceKrw: 620000000, salePriceKrw: 700000000 }),
      ]),
    ],
  });
  const found = (filters) => run([sale], filters).length === 1;
  assert.equal(found({ priceMax: 500000000 }), true);
  assert.equal(found({ priceMin: 500000000, priceMax: 550000000 }), true);
  assert.equal(found({ priceMax: 480000000 }), true);
  assert.equal(found({ priceMax: 470000000 }), false);
  assert.equal(found({ priceMin: 570000000, priceMax: 610000000 }), false);
  assert.equal(found({ priceMin: 710000000 }), false);
  // 59㎡의 최저가로 84㎡가 맞는 것처럼 보이면 안 된다.
  assert.equal(found({ areaMin: 80, priceMax: 500000000 }), false);
});

test('conditions keep matchesConditions only', () => {
  const result = run([notice('a'), notice('b', { matchesConditions: true })], { conditions: true });
  assert.deepEqual(
    result.map((r) => r.notice.key),
    ['b'],
  );
});

test('tenure and status filters', () => {
  const list = [
    notice('a'),
    notice('b', { kind: '분양', tenure: '분양', status: '접수 예정' }),
    notice('c', { tenure: '전세' }),
    notice('d', { tenure: null }),
  ];
  assert.deepEqual(
    run(list, { tenures: ['분양'] }).map((r) => r.notice.key),
    ['b'],
  );
  assert.deepEqual(
    run(list, { tenures: ['전세', '월세'] }).map((r) => r.notice.key),
    ['a', 'c'],
  );
  assert.deepEqual(
    run(list, { statuses: ['접수 중'] }).map((r) => r.notice.key),
    ['a', 'c', 'd'],
  );
});

test('bounds restrict places and a notice needs one place inside', () => {
  const n = notice('a', { places: [place(37.5, 127), place(35, 129)] });
  const inside = { south: 37, west: 126, north: 38, east: 128 };
  assert.deepEqual(run([n], {}, inside)[0].places, [0]);
  assert.deepEqual(run([n], {}, { south: 0, west: 0, north: 1, east: 1 }), []);
});

test('bounds null means no bounds filter and null positions stay out of places', () => {
  const n = notice('a', { places: [place(null), place(35, 129)] });
  assert.deepEqual(
    run([n], {}, null).map((r) => r.places),
    [[1]],
  );
});

test('region filter matches sido or sido|sigungu prefix', () => {
  const n = notice('a');
  assert.equal(run([n], { regions: ['서울특별시'] }).length, 1);
  assert.equal(run([n], { regions: ['서울특별시|서초구'] }).length, 1);
  assert.equal(run([n], { regions: ['서울특별시|강남구'] }).length, 0);
  assert.equal(run([n], { regions: ['서울'] }).length, 0);
  assert.equal(run([n], { regions: ['경기도', '서울특별시'] }).length, 1);
});

test('closed notices are hidden until 접수 종료 is chosen', () => {
  const notices = [notice('open'), notice('closed', { status: '접수 종료' })];
  assert.deepEqual(
    run(notices).map(({ notice }) => notice.key),
    ['open'],
  );
  assert.deepEqual(
    run(notices, { statuses: ['접수 종료'] }).map(({ notice }) => notice.key),
    ['closed'],
  );
});

test('province-only notice stays when a district of that province is picked', () => {
  const n = notice('a', { regions: ['경기도'] });
  assert.equal(run([n], { regions: ['경기도|남양주시'] }).length, 1);
  assert.equal(run([n], { regions: ['경기도'] }).length, 1);
  assert.equal(run([n], { regions: ['서울특별시|서초구'] }).length, 0);
});

test('conditions drop a notice the detail page calls a mismatch', () => {
  const matching = (key, tone) =>
    notice(key, { matchesConditions: true, match: tone && { tone, headline: '' } });
  const result = run([matching('a', 'blocked'), matching('b', 'check'), matching('c', null)], {
    conditions: true,
  });
  assert.deepEqual(
    result.map(({ notice: { key } }) => key),
    ['b', 'c'],
  );
});
