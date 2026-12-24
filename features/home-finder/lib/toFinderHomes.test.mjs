import assert from 'node:assert/strict';
import test from 'node:test';

import { isHomeFinderTarget } from './isHomeFinderTarget.ts';
import { toFinderHomes } from './toFinderHomes.ts';

const unit = (fields = {}) => ({
  supplyType: '일반',
  houseType: '36A',
  exclusiveAreaM2: 36.96,
  count: 4,
  depositKrw: 300_000_000,
  monthlyRentKrw: 0,
  salePriceKrw: null,
  tiers: [],
  ...fields,
});
const place = (name, address, units = [unit()]) => ({ name, address, units, source: {} });
const homes = (locations, geocoded = []) => toFinderHomes(locations, geocoded);

test('금액과 면적이 같은 줄은 합치고 공급 유형별 호수를 따로 둔다', () => {
  const units = [unit(), unit({ supplyType: '주거약자', count: null })];
  const result = homes([place('수서', '서울특별시 강남구 수서동 1', units)]);
  assert.equal(result.length, 1);
  assert.deepEqual(result[0].supplies, [
    { type: '일반', count: 4 },
    { type: '주거약자', count: null },
  ]);
});

test('유형이 같고 주택형만 다르면 호수를 더하고, 하나라도 모르면 모름이다', () => {
  const count = (second) =>
    homes([
      place('수서', '서울특별시 강남구 수서동 1', [
        unit({ count: 3 }),
        unit({ houseType: '36B', count: second }),
      ]),
    ])[0].supplies;
  assert.deepEqual(count(2), [{ type: '일반', count: 5 }]);
  assert.deepEqual(count(null), [{ type: '일반', count: null }]);
});

test('주소나 월세가 다르면 다른 집이고 key도 다르다', () => {
  const result = homes([
    place('왕십리', '서울특별시 성동구 하왕십리동 1', [unit(), unit({ monthlyRentKrw: 100_000 })]),
    place('왕십리', '서울특별시 성동구 하왕십리동 2'),
  ]);
  assert.equal(result.length, 3);
  assert.equal(new Set(result.map(({ key }) => key)).size, 3);
});

test('첫 금액이 같아도 소득 구간이 다르면 다른 집이다', () => {
  const tier = (supplyType, depositKrw) => ({ supplyType, depositKrw, monthlyRentKrw: 0 });
  const tiers = (second) => [tier('1순위', 300_000_000), tier('2순위', second)];
  const result = homes([
    place('수서', '서울특별시 강남구 수서동 1', [
      unit({ tiers: tiers(400_000_000) }),
      unit({ tiers: tiers(500_000_000) }),
    ]),
  ]);
  assert.deepEqual(
    result.map((home) => home.tiers),
    [tiers(400_000_000), tiers(500_000_000)],
  );
  assert.equal(new Set(result.map(({ key }) => key)).size, 2);
});

test('지역은 시군구이고, 다른 시도에 같은 이름이 있으면 시도를 붙인다', () => {
  const regions = (...addresses) =>
    homes(addresses.map((address) => place('단지', address))).map(({ region }) => region);
  assert.deepEqual(regions('서울특별시 강서구 마곡동 1', '경기도 안산시 단원구 고잔동 1'), [
    '강서구',
    '안산시',
  ]);
  assert.deepEqual(regions('서울특별시 중구 신당동 1', '인천광역시 중구 운서동 1'), [
    '서울특별시 중구',
    '인천광역시 중구',
  ]);
  assert.deepEqual(regions('세종특별자치시 한누리대로 1'), ['세종특별자치시']);
});

test('역은 정확한 좌표일 때만 붙인다', () => {
  const address = '서울특별시 강남구 수서동 1';
  const entry = (precision) => ({
    address,
    status: 'found',
    precision,
    lat: 37,
    lng: 127,
    stationName: '수서역 3호선',
    stationDistanceM: 410,
  });
  const station = (geocoded) =>
    homes([place('수서', '서울특별시  강남구 수서동 1')], geocoded)[0].station;
  assert.deepEqual(station([entry('exact')]), { name: '수서역 3호선', distanceM: 410 });
  assert.equal(station([entry('approximate')]), null);
  assert.equal(station([]), null);
});

test('단지가 5곳 이상이고 기준 금액이 있는 임대 공고에만 보인다', () => {
  const target = (tenure, count, fields) =>
    isHomeFinderTarget({
      facts: { tenure },
      locations: Array.from({ length: count }, (_, i) =>
        place(`${i}`, `서울특별시 강남구 ${i}`, [unit(fields)]),
      ),
    });
  assert.equal(target('전세', 5), true);
  assert.equal(target('월세', 5), true);
  assert.equal(target('전세', 4), false);
  assert.equal(target('분양', 5), false);
  assert.equal(target('전세', 5, { depositKrw: null }), false);
  assert.equal(target('월세', 5, { monthlyRentKrw: null }), false);
  assert.equal(isHomeFinderTarget({ facts: { tenure: '전세' }, locations: undefined }), false);
});
