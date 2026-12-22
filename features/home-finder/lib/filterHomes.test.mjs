import assert from 'node:assert/strict';
import test from 'node:test';

import { areaBands } from './areaBands.ts';
import { filterHomes, sortHomes, sortOptions } from './filterHomes.ts';

const home = (fields = {}) => ({
  key: fields.name ?? '집',
  name: '집',
  region: '강서구',
  exclusiveAreaM2: 50,
  depositKrw: 300_000_000,
  monthlyRentKrw: 0,
  station: null,
  supplies: [{ type: '일반', count: 1 }],
  ...fields,
});
const none = { maxKrw: null, area: null, regions: [], supplies: [] };
const names = (homes) => homes.map(({ name }) => name).join('');
const filtered = (homes, filters, basis = 'deposit') =>
  names(filterHomes(homes, { ...none, ...filters }, basis));

test('예산과 금액이 같은 집은 남고, 금액을 모르는 집은 예산이 없을 때만 남는다', () => {
  const homes = [
    home({ name: '가' }),
    home({ name: '나', depositKrw: 300_000_001 }),
    home({ name: '다', depositKrw: null }),
  ];
  assert.equal(filtered(homes, { maxKrw: 300_000_000 }), '가');
  assert.equal(filtered(homes, {}), '가나다');
});

test('월세 공고는 월세로 거른다', () => {
  const homes = [
    home({ name: '가', monthlyRentKrw: 200_000 }),
    home({ name: '나', monthlyRentKrw: 300_000 }),
  ];
  assert.equal(filtered(homes, { maxKrw: 250_000 }, 'rent'), '가');
});

test('면적 구간은 이상과 미만이고, 면적을 모르는 집은 전체에서만 남는다', () => {
  const homes = [
    home({ name: '가', exclusiveAreaM2: 40 }),
    home({ name: '나', exclusiveAreaM2: 60 }),
    home({ name: '다', exclusiveAreaM2: null }),
  ];
  const area = { id: '40', label: '40~60㎡', min: 40, max: 60 };
  assert.equal(filtered(homes, { area }), '가');
  assert.equal(filtered(homes, {}), '가나다');
});

test('지역끼리는 하나만, 지역과 공급 유형은 모두 맞아야 한다', () => {
  const both = [
    { type: '일반', count: 1 },
    { type: '주거약자', count: 1 },
  ];
  const homes = [
    home({ name: '가', supplies: both }),
    home({ name: '나', region: '마포구' }),
    home({ name: '다', region: '구로구', supplies: both }),
  ];
  assert.equal(filtered(homes, { regions: ['강서구', '마포구'] }), '가나');
  assert.equal(filtered(homes, { regions: ['강서구', '마포구'], supplies: ['주거약자'] }), '가');
});

test('값이 없는 집은 맨 뒤, 같으면 이름순이고 받은 배열은 그대로다', () => {
  const homes = [
    home({ name: '다', depositKrw: null, exclusiveAreaM2: null }),
    home({ name: '나', station: { name: '역', distanceM: 100 } }),
    home({ name: '가' }),
    home({ name: '라', depositKrw: 1, exclusiveAreaM2: 80, station: { name: '역', distanceM: 9 } }),
  ];
  assert.equal(names(sortHomes(homes, 'price', 'deposit')), '라가나다');
  assert.equal(names(sortHomes(homes, 'area', 'deposit')), '라가나다');
  assert.equal(names(sortHomes(homes, 'station', 'deposit')), '라나가다');
  assert.equal(names(homes), '다나가라');
});

test('월세 공고는 보증금으로도 정렬한다', () => {
  const homes = [
    home({ name: '가', monthlyRentKrw: 1, depositKrw: 2 }),
    home({ name: '나', monthlyRentKrw: 2, depositKrw: 1 }),
  ];
  assert.equal(names(sortHomes(homes, 'price', 'rent')), '가나');
  assert.equal(names(sortHomes(homes, 'deposit', 'rent')), '나가');
});

test('정렬 선택지는 공고 종류와 역 정보에 맞춘다', () => {
  const near = [home({ station: { name: '역', distanceM: 9 } })];
  const labels = (homes, basis) => sortOptions(homes, basis).map(({ label }) => label);
  assert.deepEqual(labels(near, 'deposit'), ['전세금 낮은 순', '역 가까운 순', '넓은 순']);
  assert.deepEqual(labels(near, 'rent'), [
    '월세 낮은 순',
    '보증금 낮은 순',
    '역 가까운 순',
    '넓은 순',
  ]);
  assert.deepEqual(labels([home()], 'deposit'), ['전세금 낮은 순', '넓은 순']);
});

test('면적 구간의 경계는 가장 넓은 집에 맞추고 빈 구간은 뺀다', () => {
  const labels = (...areas) =>
    areaBands(areas.map((exclusiveAreaM2) => home({ exclusiveAreaM2 }))).map(({ label }) => label);
  assert.deepEqual(labels(12, 25, 35, 59.34), ['20㎡ 미만', '20~30㎡', '30~40㎡', '40㎡ 이상']);
  assert.deepEqual(labels(29, 45, 60, 84.99), ['40㎡ 미만', '40~60㎡', '60~85㎡']);
  assert.deepEqual(labels(60, 90), ['60~85㎡', '85㎡ 이상']);
  assert.deepEqual(labels(12, 13), []);
  assert.deepEqual(labels(null), []);
});
