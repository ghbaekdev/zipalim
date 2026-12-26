import assert from 'node:assert/strict';
import test from 'node:test';

import { matchResidence, shortProvince } from './matchResidence.ts';

const home = (province, district = null) => ({ province, district });

test('a listed district or province matches the home in it', () => {
  assert.equal(matchResidence(['부천시'], home('경기도', '부천시'), ['경기도']), 'match');
  assert.equal(matchResidence(['경기도 하남시'], home('경기도', '하남시'), ['경기도']), 'match');
  assert.equal(matchResidence(['서울특별시'], home('서울특별시', '강동구'), []), 'match');
  for (const name of ['서울', '서울시', '수도권'])
    assert.equal(matchResidence([name], home('서울특별시', '강동구'), []), 'match');
  assert.equal(matchResidence(['성남시', '하남시'], home('경기도', '하남시'), ['경기도']), 'match');
  assert.equal(matchResidence(['경기도 광주시'], home('경기도', '광주시'), ['경기도']), 'match');
});

test('a district name shared with another province does not match', () => {
  assert.equal(matchResidence(['중구'], home('인천광역시', '중구'), ['서울특별시']), 'differs');
  assert.equal(matchResidence(['광주시'], home('광주광역시', '북구'), ['경기도']), 'differs');
  assert.equal(matchResidence(['광주시'], home('광주광역시'), ['경기도']), 'differs');
  assert.equal(matchResidence(['서울특별시 중구'], home('인천광역시', '중구'), []), 'differs');
  assert.equal(matchResidence(['서울특별시'], home('경기도', '하남시'), []), 'differs');
});

test('nothing to compare is null, and an unanswered home is missing', () => {
  for (const required of [[], ['전국'], ['국내']]) {
    assert.equal(matchResidence(required, home('경기도', '하남시'), ['경기도']), null);
    assert.equal(matchResidence(required, home(null), ['경기도']), null);
  }
  assert.equal(matchResidence(['하남시'], home(null), ['경기도']), 'missing');
  // 시군구를 답하면 맞을 수 있을 때만 빠진 조건이다
  assert.equal(matchResidence(['하남시'], home('경기도'), ['경기도']), 'missing');
  assert.equal(matchResidence(['경기도 하남시'], home('경기도'), []), 'missing');
  assert.equal(matchResidence(['하남시'], home('서울특별시'), ['경기도']), 'differs');
  assert.equal(matchResidence(['서울특별시 중구'], home('경기도'), ['경기도']), 'differs');
  // 하남시는 서울에 없으니 구를 답해도 맞을 수 없다
  assert.equal(matchResidence(['하남시'], home('서울특별시'), ['서울특별시', '경기도']), 'differs');
});

test('provinces are shortened for display', () => {
  const names = ['서울특별시', '경기도', '강원특별자치도', '충청남도', '세종특별자치시'];
  assert.deepEqual(names.map(shortProvince), ['서울', '경기', '강원', '충남', '세종']);
});

test('a district found in one province alone matches without its province', () => {
  // 서울 공고(rent-21692)의 연접지역
  const near = ['서울특별시', '의정부시', '하남시', '성남시'];
  const seoul = ['서울특별시'];
  assert.equal(matchResidence(near, home('경기도', '하남시'), seoul), 'match');
  assert.equal(matchResidence(near, home('경기도', '수원시'), seoul), 'differs');
  assert.equal(matchResidence(near, home('경기도'), seoul), 'missing');
  assert.equal(matchResidence(['광주시'], home('경기도', '광주시'), seoul), 'differs');
});

test('old province names point at the part of the merged province they used to be', () => {
  const merged = '전남광주통합특별시';
  assert.equal(matchResidence(['광주광역시'], home(merged, '북구'), [merged]), 'match');
  assert.equal(matchResidence(['광주광역시'], home(merged, '순천시'), [merged]), 'differs');
  assert.equal(matchResidence(['전라남도'], home(merged, '순천시'), [merged]), 'match');
  assert.equal(matchResidence(['전라남도 순천시'], home(merged, '순천시'), []), 'match');
  assert.equal(matchResidence(['광주광역시'], home(merged), [merged]), 'missing');
  assert.equal(matchResidence([merged], home(merged, '북구'), []), 'match');
  assert.equal(matchResidence(['전라북도'], home('전북특별자치도', '전주시'), []), 'match');
});
