import assert from 'node:assert/strict';
import test from 'node:test';

import { nearestStation, ownStation, splitStationName } from './stationLabel.ts';

test('splitStationName separates the station from its line', () => {
  assert.deepEqual(splitStationName('남한산성입구역 8호선'), {
    name: '남한산성입구역',
    line: '8호선',
  });
  assert.deepEqual(splitStationName('양정역 부산1호선'), { name: '양정역', line: '부산1호선' });
  assert.deepEqual(splitStationName('강남역 신분당선'), { name: '강남역', line: '신분당선' });
});

test('splitStationName keeps a name with no line as it is', () => {
  assert.deepEqual(splitStationName('서울역'), { name: '서울역', line: null });
  assert.deepEqual(splitStationName('  '), { name: '', line: null });
});

const place = (station, values = {}) => ({
  name: 'A',
  address: '서울특별시 A',
  position: { lat: 37.5, lng: 127 },
  approximate: false,
  station,
  units: [],
  sourcePage: null,
  ...values,
});

test('nearestStation picks the closest station among exact places', () => {
  const near = nearestStation([
    place({ name: '신천역 서해선', distanceM: 1196 }),
    place({ name: '남한산성입구역 8호선', distanceM: 169 }),
    place(null),
  ]);
  assert.deepEqual(near, { name: '남한산성입구역', line: '8호선', distanceM: 169 });
});

test('nearestStation ignores approximate or unplaced places and returns null when none', () => {
  assert.equal(
    nearestStation([
      place({ name: '양정역 부산1호선', distanceM: 100 }, { approximate: true }),
      place({ name: '양정역 부산1호선', distanceM: 100 }, { position: null }),
    ]),
    null,
  );
  assert.equal(nearestStation([]), null);
});

test('ownStation is the station of that place, and only when its position is exact', () => {
  const station = { name: '신길역 1호선', distanceM: 29 };
  assert.deepEqual(ownStation(place(station)), { name: '신길역', line: '1호선', distanceM: 29 });
  assert.equal(ownStation(place(station, { approximate: true })), null);
  assert.equal(ownStation(place(station, { position: null })), null);
  assert.equal(ownStation(place(null)), null);
});

test('a notice with several places says which one the station is near', () => {
  const near = {
    ...place({ name: '회기역 1호선', distanceM: 100 }),
    name: '가 단지',
    address: 'A',
  };
  const far = { ...place({ name: '신길역 1호선', distanceM: 900 }), name: '나 단지', address: 'B' };
  assert.equal(nearestStation([far, near]).placeName, '가 단지');
  assert.equal(nearestStation([near]).placeName, undefined);
  assert.equal(nearestStation([near, { ...near, name: '다른 이름' }]).placeName, undefined);
});
