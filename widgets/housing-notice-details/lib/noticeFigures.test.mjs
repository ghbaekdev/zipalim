import assert from 'node:assert/strict';
import test from 'node:test';

import { placesInTier } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { homeUnit, noticeFigures } from './noticeFigures.ts';

const unit = (fields = {}) => ({
  supplyType: '일반',
  houseType: '46A',
  exclusiveAreaM2: 46.79,
  count: 30,
  depositKrw: 199_600_000,
  monthlyRentKrw: 798_400,
  salePriceKrw: null,
  tiers: [],
  ...fields,
});
const place = (units, name = '과천주암') => ({ name, address: name, units });
const facts = (fields = {}) => ({
  tenure: '월세',
  recruitUnits: null,
  exclusiveAreaM2: { min: null, max: null },
  costs: {
    depositMinKrw: null,
    depositMaxKrw: null,
    monthlyRentMinKrw: null,
    monthlyRentMaxKrw: null,
    salePriceMinKrw: null,
    salePriceMaxKrw: null,
  },
  ...fields,
});
const costs = (fields) => ({ ...facts().costs, ...fields });
const texts = (...args) => noticeFigures(...args).map(({ label, value }) => `${label} ${value}`);

const unknown = unit({
  exclusiveAreaM2: null,
  count: null,
  depositKrw: null,
  monthlyRentKrw: null,
});

test('임대는 보증금, 월세, 면적, 모집을 가장 낮은 금액부터 보여준다', () => {
  const units = [
    unit(),
    unit({
      exclusiveAreaM2: 55.98,
      count: 312,
      depositKrw: 241_200_000,
      monthlyRentKrw: 964_800,
    }),
  ];
  assert.deepEqual(texts(facts({ recruitUnits: 342 }), [place(units)]), [
    '보증금 1억 9,960만원부터',
    '월세 79만 8,400원부터',
    '면적 46~55㎡',
    '모집 342호',
  ]);
});

test('최저와 최고가 같으면 부터를 붙이지 않는다', () => {
  assert.deepEqual(texts(facts(), [place([unit({ count: 1 })])]), [
    '보증금 1억 9,960만원',
    '월세 79만 8,400원',
    '면적 46㎡',
    '모집 1호',
  ]);
});

test('모르는 금액이 섞이면 아는 값에 부터를 붙인다', () => {
  const units = [unit(), unit({ depositKrw: null })];
  assert.equal(texts(facts(), [place(units)])[0], '보증금 1억 9,960만원부터');
});

test('소득 구간이 있는 집은 더 비싼 구간이 있으면 부터를 붙인다', () => {
  const tiers = [
    { supplyType: '1순위', depositKrw: 199_600_000, monthlyRentKrw: 798_400 },
    { supplyType: '2순위', depositKrw: 210_000_000, monthlyRentKrw: 798_400 },
  ];
  assert.deepEqual(texts(facts(), [place([unit({ tiers })])]).slice(0, 2), [
    '보증금 1억 9,960만원부터',
    '월세 79만 8,400원',
  ]);
});

test('월세가 0이면 없음이고 모르면 칸을 뺀다', () => {
  const free = facts({ tenure: '전세' });
  assert.equal(texts(free, [place([unit({ monthlyRentKrw: 0 })])])[1], '월세 없음');
  assert.deepEqual(texts(free, [place([unit({ monthlyRentKrw: null })])]), [
    '전세금 1억 9,960만원',
    '면적 46㎡',
    '모집 30호',
  ]);
  // 아는 줄이 모두 0원이어도 모르는 줄이 있으면 없음이라고 하지 않는다.
  const mixed = [unit({ monthlyRentKrw: 0 }), unit({ monthlyRentKrw: null })];
  assert.deepEqual(
    noticeFigures(facts(), [place(mixed)]).map(({ label }) => label),
    ['보증금', '면적', '모집'],
  );
});

test('분양은 분양가, 면적, 모집이고 costs보다 주택형 줄의 최저가를 먼저 쓴다', () => {
  const sale = facts({
    tenure: '분양',
    recruitUnits: 394,
    costs: costs({ salePriceMinKrw: 8_000_000, salePriceMaxKrw: 725_160_000 }),
  });
  const units = [
    unit({ exclusiveAreaM2: 59.9, salePriceKrw: 467_620_000 }),
    unit({ exclusiveAreaM2: 84.5, salePriceKrw: 725_160_000 }),
  ];
  assert.deepEqual(texts(sale, [place(units)]), [
    '분양가 4억 6,762만원부터',
    '면적 59~84㎡',
    '모집 394세대',
  ]);
});

test('금액을 아는 집이 없으면 금액 칸을 빼고 면적과 모집만 facts의 값을 쓴다', () => {
  const notice = facts({
    recruitUnits: 193,
    exclusiveAreaM2: { min: 16.2, max: 16.9 },
    costs: costs({
      depositMinKrw: 1_000_000,
      depositMaxKrw: 2_000_000,
      monthlyRentMinKrw: 300_000,
      monthlyRentMaxKrw: 300_000,
    }),
  });
  assert.deepEqual(texts(notice, []), ['면적 16㎡', '모집 193호']);
  assert.deepEqual(texts(notice, [place([unknown])]), ['면적 16㎡', '모집 193호']);
});

test('집마다 토지임대료만 적은 분양은 facts의 분양가를 쓴다', () => {
  const sale = facts({
    tenure: '분양',
    costs: costs({ salePriceMinKrw: 283_361_000, salePriceMaxKrw: 390_500_000 }),
  });
  const land = unit({ depositKrw: null, monthlyRentKrw: 426_000 });
  assert.equal(texts(sale, [place([land])])[0], '분양가 2억 8,336만 1,000원부터');
});

test('면적을 모르는 줄이 있으면 공고 전체 면적을 쓴다', () => {
  const units = [unit(), unit({ exclusiveAreaM2: null })];
  const notice = facts({ exclusiveAreaM2: { min: 39.5, max: null } });
  assert.ok(texts(notice, [place(units)]).includes('면적 39㎡부터'));
});

test('단지가 5곳 이상이면 단지 수를 함께 적고, 호수를 모르면 단지 수만 적는다', () => {
  const places = (count) =>
    Array.from({ length: 87 }, (_, i) => place([unit({ count })], `단지${i}`));
  assert.ok(texts(facts({ recruitUnits: 823 }), places(null)).includes('모집 87개 단지 · 823호'));
  assert.ok(texts(facts(), places(null)).includes('모집 87개 단지'));
});

test('모르는 값뿐이면 칸이 없다', () => {
  assert.deepEqual(noticeFigures(facts(), [place([unknown])]), []);
  assert.deepEqual(noticeFigures(facts(), []), []);
});

test('모집 칸과 면적별 줄은 집을 같은 단위로 센다', () => {
  // sale-1434: 머리는 55세대인데 면적별 줄은 55호였다.
  const sold = place([unit({ salePriceKrw: 400_000_000, count: 55 })]);
  const recruit = (tenure) => texts(facts({ tenure }), [sold]).at(-1);
  assert.equal(recruit('분양'), `모집 55${homeUnit('분양')}`);
  assert.equal(recruit('월세'), `모집 55${homeUnit('월세')}`);
  assert.deepEqual([homeUnit('분양'), homeUnit('전세'), homeUnit('월세')], ['세대', '호', '호']);
});

test('내 구간이 정해지면 그 구간의 금액만 쓰고, 모르면 공고 전체의 금액으로 채우지 않는다', () => {
  const low = '소득 80% 이하 · 시중시세 70%';
  const high = '소득 80% 초과 · 시중시세 80%';
  const row = (supplyType, depositKrw, monthlyRentKrw) =>
    unit({ supplyType, depositKrw, monthlyRentKrw, count: 1 });
  const notice = facts({
    tenure: '전세',
    recruitUnits: 2,
    costs: costs({ depositMinKrw: 87_867_000, monthlyRentMinKrw: 100_420 }),
  });
  const mine = (...deposits) =>
    texts(
      notice,
      placesInTier(
        [
          place([
            row(low, 87_867_000, 100_420),
            row(low, 277_446_000, 309_950),
            row(high, deposits[0], 112_190),
            row(high, deposits[1], 347_110),
          ]),
        ],
        high,
      ),
      null,
    );
  assert.deepEqual(mine(100_420_000, 317_081_000), [
    '전세금 1억 42만원부터',
    '월세 11만 2,190원부터',
    '면적 46㎡',
    '모집 2호',
  ]);
  // lh-2015122300021157에 실제로 저장된 가장 낮은 초과 금액
  assert.equal(mine(100_419_000, 317_081_000)[0], '전세금 1억 41만 9,000원부터');
  assert.equal(mine(null, null)[0], '월세 11만 2,190원부터');
});

const supply = (name, units) => ({ name, units });
const saleHome = [place([unit({ depositKrw: null, monthlyRentKrw: null })])];
const recruit = (recruitUnits, tracks, tenure = '분양') =>
  noticeFigures(facts({ tenure, recruitUnits }), saleHome, undefined, tracks)
    .slice(1)
    .map(({ label, value }) => `${label} ${value}`);

test('특별공급과 일반공급의 합이 전체와 맞으면 모집을 둘로 나눈다', () => {
  // sale-1539: 일반공급은 면적별 항목이 같은 합계 99를 되풀이한다.
  const tracks = [
    supply('기관추천 특별공급', 41),
    supply('신생아 특별공급', 254),
    supply('일반공급 · 60㎡ 이하', 99),
    supply('일반공급 · 60㎡ 초과', 99),
  ];
  assert.deepEqual(recruit(394, tracks), ['특별공급 295세대', '일반공급 99세대']);
  const areas = [...tracks.slice(0, 2), supply('일반공급 · A', 40), supply('일반공급 · B', 59)];
  assert.deepEqual(recruit(394, areas), ['특별공급 295세대', '일반공급 99세대']);
  assert.deepEqual(recruit(5, [supply('청년 특별공급', 2), supply('청년 일반공급', 3)], '월세'), [
    '특별공급 2호',
    '일반공급 3호',
  ]);
});

test('합이 맞지 않거나 모르는 세대수가 있으면 모집은 합계만 적는다', () => {
  // sale-1534: 사전청약 당첨자 191세대가 두 공급에 들지 않는다.
  const tracks = [
    supply('사전청약 당첨자', 191),
    supply('신혼부부 특별공급', 83),
    supply('일반공급', 27),
  ];
  assert.deepEqual(recruit(301, tracks), ['모집 301세대']);
  assert.deepEqual(recruit(110, [supply('특별공급', 83), supply('일반공급', null)]), [
    '모집 110세대',
  ]);
  assert.deepEqual(recruit(83, [supply('특별공급', 83)]), ['모집 83세대']);
  // 유형마다 같은 합계를 되풀이한 임대(rent-21693)
  assert.deepEqual(recruit(228, [supply('대학생 계층', 184), supply('청년 계층', 184)], '월세'), [
    '모집 228호',
  ]);
});
