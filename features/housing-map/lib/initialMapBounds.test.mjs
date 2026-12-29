import assert from 'node:assert/strict';
import test from 'node:test';

import { initialMapBounds, SEOUL_BOUNDS } from './initialMapBounds.ts';
import { emptyMapFilters } from './mapSearchParams.ts';

const notice = (key, regions, positions) => ({
  key,
  regions,
  places: positions.map((position) => ({ position })),
});

const notices = [
  notice('a', ['서울특별시|서초구'], [{ lat: 37.48, lng: 126.98 }, null]),
  notice('b', ['경기도|성남시'], [{ lat: 37.4, lng: 127.1 }]),
  notice('c', ['경기도|수원시'], [{ lat: 37.26, lng: 127.02 }]),
];

test('initialMapBounds starts at the selected notice', () => {
  assert.deepEqual(
    initialMapBounds(notices, { notice: 'b', place: 0 }, ['서울특별시'], emptyMapFilters),
    {
      south: 37.4,
      west: 127.1,
      north: 37.4,
      east: 127.1,
    },
  );
});

test('initialMapBounds falls back to notices in the desired regions', () => {
  assert.deepEqual(
    initialMapBounds(notices, { notice: 'nope', place: 0 }, ['경기도'], emptyMapFilters),
    {
      south: 37.26,
      west: 127.02,
      north: 37.4,
      east: 127.1,
    },
  );
});

test('initialMapBounds falls back to Seoul', () => {
  assert.deepEqual(
    initialMapBounds(notices, { notice: null, place: null }, [], emptyMapFilters),
    SEOUL_BOUNDS,
  );
  assert.deepEqual(
    initialMapBounds(notices, { notice: null, place: null }, ['부산광역시'], emptyMapFilters),
    SEOUL_BOUNDS,
  );
});

test('initialMapBounds ignores desired-region notices the filters hide', () => {
  const closed = {
    ...notice('d', ['서울특별시|강남구'], [{ lat: 37.5, lng: 127.05 }]),
    status: '접수 종료',
  };
  const desired = ['서울특별시|강남구'];
  assert.deepEqual(
    initialMapBounds([...notices, closed], { notice: null, place: null }, desired, emptyMapFilters),
    SEOUL_BOUNDS,
  );
  assert.deepEqual(
    initialMapBounds([...notices, closed], { notice: null, place: null }, desired, {
      ...emptyMapFilters,
      statuses: ['접수 종료'],
    }),
    { south: 37.5, west: 127.05, north: 37.5, east: 127.05 },
  );
});

test('initialMapBounds opens at the filtered regions rather than the desired ones', () => {
  const none = { notice: null, place: null };
  const filters = { ...emptyMapFilters, regions: ['경기도'] };
  const gyeonggi = { south: 37.26, west: 127.02, north: 37.4, east: 127.1 };
  assert.deepEqual(initialMapBounds(notices, none, [], filters), gyeonggi);
  assert.deepEqual(initialMapBounds(notices, none, ['서울특별시'], filters), gyeonggi);
});
