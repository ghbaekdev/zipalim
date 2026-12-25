import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyMapFilters } from './mapSearchParams.ts';
import { placeRows, PlaceSort, selectedPlaces, sortPlaces } from './selectedPlaces.ts';

const position = { lat: 37.5, lng: 127 };
const unit = (values) => ({
  supplyType: '신혼부부',
  houseType: '43A',
  exclusiveAreaM2: 43,
  supplyAreaM2: null,
  count: 2,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...values,
});
const place = (units, values) => ({
  name: '단지',
  address: '서울',
  position,
  approximate: false,
  station: null,
  units,
  sourcePage: null,
  ...values,
});
const notice = {
  key: 'a',
  kind: '임대',
  tenure: '월세',
  status: '접수 예정',
  regions: [],
  matchesConditions: true,
  match: null,
  places: [
    place([unit({ supplyType: '청년', exclusiveAreaM2: 20, depositKrw: 10 })]),
    place([
      unit({ supplyType: '청년', exclusiveAreaM2: 20, depositKrw: 1 }),
      unit({ depositKrw: 300, monthlyRentKrw: 1 }),
    ]),
    place([unit({ depositKrw: 200, monthlyRentKrw: 5 })], {
      station: { name: '이대역 2호선', distanceM: 300 },
    }),
    place([unit({ depositKrw: null })], { position: null }),
  ],
  group: { label: '신혼부부', types: ['신혼부부'], places: [1, 2, 3], figures: [] },
};

test('the group comes first and all places can be shown, even without a position', () => {
  assert.deepEqual(selectedPlaces(notice, false, emptyMapFilters), [1, 2, 3]);
  assert.deepEqual(selectedPlaces(notice, true, emptyMapFilters), [0, 1, 2, 3]);
  assert.deepEqual(
    selectedPlaces({ ...notice, group: null }, false, emptyMapFilters),
    [0, 1, 2, 3],
  );
});

test('the area filter looks only at the homes of the group', () => {
  const small = { ...emptyMapFilters, areaMax: 30 };
  // 묶음에는 30㎡ 이하 집이 없어 묶음을 그대로 둔다.
  assert.deepEqual(selectedPlaces(notice, false, small), [1, 2, 3]);
  assert.deepEqual(selectedPlaces(notice, true, small), [0, 1]);
});

test('filters that hide the notice itself do not empty its places', () => {
  const filters = {
    ...emptyMapFilters,
    areaMin: 40,
    statuses: ['접수 중'],
    regions: ['부산광역시'],
  };
  assert.deepEqual(selectedPlaces({ ...notice, status: '접수 종료' }, false, filters), [1, 2]);
});

test('places sort by deposit, rent or station with unknown values last', () => {
  const sort = (by) => sortPlaces(notice, [1, 2, 3], ['신혼부부'], by);
  assert.deepEqual(sort(PlaceSort.DEPOSIT), [2, 1, 3]);
  assert.deepEqual(sort(PlaceSort.RENT), [1, 2, 3]);
  assert.deepEqual(sort(PlaceSort.STATION), [2, 1, 3]);
});

test('identical rows add up, and a repeated house type names its supply type', () => {
  const same = unit({ depositKrw: 300 });
  const rows = placeRows(place([same, same, unit({ supplyType: '청년', depositKrw: 100 })]), null);
  assert.deepEqual(
    rows.map(({ name, count }) => [name, count]),
    [
      ['43A · 신혼부부', 4],
      ['43A · 청년', 2],
    ],
  );
  assert.deepEqual(
    placeRows(place([same, { ...same, count: null }]), null).map(({ name, count }) => [
      name,
      count,
    ]),
    [['43A', null]],
  );
});
