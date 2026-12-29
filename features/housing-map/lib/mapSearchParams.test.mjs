import assert from 'node:assert/strict';
import test from 'node:test';

import {
  emptyMapFilters,
  mapSearchParams,
  resolveSelection,
  toMapSearch,
  usableMapFilters,
} from './mapSearchParams.ts';

const place = { name: 'a', address: 'a', position: { lat: 37, lng: 127 }, units: [] };
const notices = [{ key: 'rent-1', places: [place] }];

test('round trip keeps every filter and the selection', () => {
  const state = {
    filters: {
      regions: ['서울특별시|서초구'],
      tenures: ['전세', '분양'],
      statuses: ['접수 중'],
      areaMin: 20,
      areaMax: 60,
      priceMin: 500000000,
      priceMax: 700000000,
      conditions: true,
    },
    selection: { notice: 'rent-1', place: 1 },
  };
  assert.deepEqual(mapSearchParams(toMapSearch(state.filters, state.selection)), state);
});

test('defaults write no params and garbage is ignored', () => {
  assert.equal(toMapSearch(emptyMapFilters, { notice: null, place: null }).toString(), '');
  assert.deepEqual(mapSearchParams(new URLSearchParams('area=abc&place=-3&kind=x&region=a;b')), {
    filters: emptyMapFilters,
    selection: { notice: null, place: null },
  });
});

test('old kind links read as tenures, and tenure wins over kind', () => {
  const read = (search) => mapSearchParams(new URLSearchParams(search)).filters.tenures;
  assert.deepEqual(read('kind=임대'), ['전세', '월세']);
  assert.deepEqual(read('kind=분양,임대'), ['분양', '전세', '월세']);
  assert.deepEqual(read('kind=임대&tenure=분양'), ['분양']);
  assert.deepEqual(read('tenure=매매'), []);
});

test('old deposit and rent params are dropped', () => {
  assert.deepEqual(
    mapSearchParams(new URLSearchParams('deposit=100000000&rent=300000')).filters,
    emptyMapFilters,
  );
});

test('one-sided and reversed price ranges', () => {
  const read = (search) => {
    const { priceMin, priceMax } = mapSearchParams(new URLSearchParams(search)).filters;
    return [priceMin, priceMax];
  };
  assert.deepEqual(read('price=1500000000-'), [1500000000, null]);
  assert.deepEqual(read('price=-500000000'), [null, 500000000]);
  assert.deepEqual(read('price=700000000-500000000'), [null, null]);
});

test('one-sided area survives a round trip', () => {
  const filters = { ...emptyMapFilters, areaMin: 30 };
  const search = toMapSearch(filters, { notice: null, place: null });
  assert.equal(search.get('area'), '30-');
  assert.equal(mapSearchParams(search).filters.areaMin, 30);
});

test('selection falls back for unknown notice and place', () => {
  assert.equal(resolveSelection(notices, { notice: 'nope', place: 0 }), null);
  assert.equal(resolveSelection(notices, { notice: 'rent-1', place: 9 }).place, null);
  assert.equal(resolveSelection(notices, { notice: 'rent-1', place: 0 }).notice, notices[0]);
});

test('the condition filter is off while there are no conditions to compare', () => {
  const filters = { ...emptyMapFilters, regions: ['경기도'], conditions: true };
  assert.deepEqual(usableMapFilters(filters, false), { ...filters, conditions: false });
  assert.deepEqual(usableMapFilters(filters, true), filters);
});
