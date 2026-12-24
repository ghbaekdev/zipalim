import assert from 'node:assert/strict';
import test from 'node:test';

import { areaBands } from './areaBands.ts';
import { filterHomes, sortHomes, sortMineFirst, sortOptions } from './filterHomes.ts';
import { preferredRegions } from './preferredRegions.ts';

const home = (fields = {}) => ({
  key: fields.name ?? '집',
  name: '집',
  address: '서울특별시 마포구 1',
  region: '강서구',
  exclusiveAreaM2: 50,
  depositKrw: 300_000_000,
  monthlyRentKrw: 0,
  tiers: [],
  station: null,
  supplies: [{ type: '일반', count: 1 }],
  ...fields,
});
const none = { maxKrw: null, area: null, regions: [], supplies: [], moveIn: null };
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
  const labels = (homes, basis) =>
    sortOptions(homes, basis, { regions: [], area: null }).map(({ label }) => label);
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

test('소득 구간이 있는 집은 가장 낮은 금액으로 거르고 어느 구간 이름으로도 찾는다', () => {
  // 보증금은 1순위가 싸고 월세는 2순위가 싸다
  const tiers = [
    { supplyType: '청년 1순위', depositKrw: 1_000_000, monthlyRentKrw: 300_000 },
    { supplyType: '청년 2순위', depositKrw: 2_000_000, monthlyRentKrw: 200_000 },
  ];
  const homes = [
    home({
      name: '가',
      depositKrw: 1_000_000,
      monthlyRentKrw: 300_000,
      tiers,
      supplies: [{ type: '청년 1순위', count: 2 }],
    }),
  ];
  assert.equal(filtered(homes, { supplies: ['청년 2순위'] }), '가');
  assert.equal(filtered(homes, { supplies: ['청년 1순위'] }), '가');
  assert.equal(filtered(homes, { maxKrw: 250_000 }, 'rent'), '가');
  assert.equal(filtered(homes, { maxKrw: 150_000 }, 'rent'), '');
  // 구간을 고르면 그 구간의 금액으로 거르고 보여준다
  assert.equal(filtered(homes, { supplies: ['청년 1순위'], maxKrw: 250_000 }, 'rent'), '');
  const [second] = filterHomes(homes, { ...none, supplies: ['청년 2순위'] }, 'rent');
  assert.deepEqual([second.depositKrw, second.monthlyRentKrw], [2_000_000, 200_000]);
  assert.deepEqual(second.supplies, [{ type: '청년 2순위', count: 2 }]);
  // 한 구간의 금액을 몰라도 0원으로 보지 않는다
  const unknown = [{ ...tiers[0], monthlyRentKrw: null }, tiers[1]];
  assert.equal(filtered([{ ...homes[0], tiers: unknown }], { maxKrw: 0 }, 'rent'), '');
});

test('입주 시기는 공급 유형 이름으로 거른다', () => {
  const homes = [
    home({ name: '가', supplies: [{ type: '신규공급 일반', count: 1 }] }),
    home({ name: '나', supplies: [{ type: '재공급(예비) 일반', count: 1 }] }),
    home({ name: '다' }),
  ];
  assert.equal(filtered(homes, { moveIn: 'new' }), '가');
  assert.equal(filtered(homes, { moveIn: 'waitlist' }), '나');
  assert.equal(filtered(homes, {}), '가나다');
});

test('희망 지역은 거르지 않고 금액과 상관없이 앞에 둔다', () => {
  const homes = [
    home({ name: '가', region: '마포구', depositKrw: 1 }),
    home({ name: '나', address: '서울특별시 강서구 마곡동 1', depositKrw: 3 }),
    home({ name: '다', region: '마포구', depositKrw: 2 }),
    home({ name: '라', address: '서울특별시 강서구 마곡동 2', depositKrw: 2 }),
  ];
  const regions = preferredRegions(homes, ['서울특별시|강서구']);
  assert.deepEqual(regions, ['강서구']);
  assert.equal(names(sortMineFirst(homes, 'deposit', { regions, area: null })), '라나가다');
  // 정렬을 직접 고르면 그 정렬만 따른다
  assert.equal(names(sortHomes(homes, 'price', 'deposit')), '가다라나');
});

test('소득 기준에 맞는 면적은 희망 지역보다 먼저 둔다', () => {
  const homes = [
    home({ name: '가', exclusiveAreaM2: 60, depositKrw: 1 }),
    home({ name: '나', exclusiveAreaM2: 60.01, region: '마포구', depositKrw: 3 }),
    home({ name: '다', exclusiveAreaM2: 84, depositKrw: 4 }),
    home({ name: '라', exclusiveAreaM2: null, depositKrw: 1 }),
  ];
  const mine = (isUpTo) =>
    names(sortMineFirst(homes, 'deposit', { regions: ['강서구'], area: { sizeM2: 60, isUpTo } }));
  assert.equal(mine(false), '다나가라');
  assert.equal(mine(true), '가라다나');
});

test('먼저 둘 집이 나뉠 때만 내 조건 정렬을 처음 값으로 둔다', () => {
  const homes = [home(), home({ region: '마포구' })];
  const first = (preference) => sortOptions(homes, 'deposit', preference)[0];
  assert.deepEqual(first({ regions: ['강서구'], area: null }), {
    value: 'mine',
    label: '내 조건 먼저',
  });
  assert.equal(first({ regions: ['강서구', '마포구'], area: null }).value, 'price');
  assert.equal(first({ regions: [], area: null }).value, 'price');
  assert.equal(first({ regions: [], area: { sizeM2: 60, isUpTo: true } }).value, 'price');
});
