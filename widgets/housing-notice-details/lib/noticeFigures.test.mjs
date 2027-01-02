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

test('전세형과 월세형을 함께 모집하면 월세를 내는 집끼리 가장 낮은 금액을 적는다', () => {
  // 군산시 국민임대(rent-20935): 전세형이 섞여 '666만 4,000원부터, 0원부터'로 나왔다.
  const units = [
    unit({ depositKrw: 25_856_000, monthlyRentKrw: 0 }),
    unit({ depositKrw: 6_664_000, monthlyRentKrw: 55_970 }),
    unit({ depositKrw: 9_330_000, monthlyRentKrw: 82_630 }),
  ];
  assert.deepEqual(texts(facts(), [place(units)]).slice(0, 2), [
    '보증금 666만 4,000원부터',
    '월세 5만 5,970원부터',
  ]);
  // 전세형의 보증금이 더 싸도 섞지 않는다.
  const cheapJeonse = [
    unit({ depositKrw: 1_000_000, monthlyRentKrw: 0 }),
    unit({ depositKrw: 5_000_000, monthlyRentKrw: 100_000 }),
  ];
  assert.deepEqual(texts(facts(), [place(cheapJeonse)]).slice(0, 2), [
    '보증금 500만원',
    '월세 10만원',
  ]);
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
    '보증금 1억 42만원부터',
    '월세 11만 2,190원부터',
    '면적 46㎡',
    '모집 2호',
  ]);
  // lh-2015122300021157에 실제로 저장된 가장 낮은 초과 금액
  assert.equal(mine(100_419_000, 317_081_000)[0], '보증금 1억 41만 9,000원부터');
  assert.equal(mine(null, null)[0], '월세 11만 2,190원부터');
});

const supply = (name, units) => ({ name, units });
const saleHome = [place([unit({ depositKrw: null, monthlyRentKrw: null })])];
const recruit = (recruitUnits, tracks, tenure = '분양', homes = saleHome) =>
  noticeFigures(facts({ tenure, recruitUnits }), homes, undefined, tracks)
    .slice(1)
    .map(({ label, value }) => `${label} ${value}`);

test('특별공급과 일반공급의 합이 전체와 맞으면 모집을 나눠 적는다', () => {
  // sale-1539: 일반공급은 면적별 항목이 같은 합계 99를 되풀이한다.
  const tracks = [
    supply('기관추천 특별공급', 41),
    supply('신생아 특별공급', 254),
    supply('일반공급 · 60㎡ 이하', 99),
    supply('일반공급 · 60㎡ 초과', 99),
  ];
  assert.deepEqual(recruit(394, tracks), ['모집 특별 295세대 · 일반 99세대']);
  const areas = [...tracks.slice(0, 2), supply('일반공급 · A', 40), supply('일반공급 · B', 59)];
  assert.deepEqual(recruit(394, areas), ['모집 특별 295세대 · 일반 99세대']);
  assert.deepEqual(recruit(5, [supply('청년 특별공급', 2), supply('청년 일반공급', 3)], '월세'), [
    '모집 특별 2호 · 일반 3호',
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
  const repeated = [supply('대학생 계층', 184), supply('청년 계층', 184)];
  const homes = [place([unit({ count: 228, depositKrw: null, monthlyRentKrw: null })])];
  assert.deepEqual(recruit(228, repeated, '월세', homes), ['모집 228호']);
});

const terms = (brief, detail = { recruitUnits: 7000, tenure: '전세' }, homes = []) =>
  noticeFigures(facts(detail), homes, undefined, [], brief).map(
    ({ label, value }) => `${label} ${value}`,
  );
const support = (ratePercent, maxKrw) => ({ ratePercent, maxKrw, note: '조건' });

test('집을 직접 구하는 공고는 지원 비율, 지원금, 모집을 보여준다', () => {
  // sh-313843
  const many = [support(50, 60_000_000), support(40, 70_000_000)];
  assert.deepEqual(terms({ homeSelection: 'findOwn', support: many }), [
    '지원 비율 40%부터',
    '지원금 최대 7,000만원',
    '모집 7,000호',
  ]);
  assert.deepEqual(terms({ homeSelection: 'findOwn', support: [support(50, 60_000_000)] }), [
    '지원 비율 50%',
    '지원금 최대 6,000만원',
    '모집 7,000호',
  ]);
  // 모집을 유형으로 나누지 않는다.
  const tracks = [supply('특별공급', 5250), supply('일반공급', 1750)];
  assert.deepEqual(
    noticeFigures(facts({ recruitUnits: 7000 }), [], undefined, tracks, {
      homeSelection: 'findOwn',
      support: many,
    }).map(({ label }) => label),
    ['지원 비율', '지원금', '모집'],
  );
});

test('모르는 지원 비율과 금액은 칸을 뺀다', () => {
  const found = (...items) => terms({ homeSelection: 'findOwn', support: items });
  assert.deepEqual(found(support(null, null)), ['모집 7,000호']);
  assert.deepEqual(found(), ['모집 7,000호']);
  assert.deepEqual(found(support(null, 60_000_000)), ['지원금 최대 6,000만원', '모집 7,000호']);
  // 모르는 조건이 하나라도 섞이면 가장 낮은 비율이나 가장 큰 금액을 말할 수 없다.
  assert.deepEqual(found(support(50, 60_000_000), support(null, null)), ['모집 7,000호']);
  assert.deepEqual(found(support(50, 60_000_000), support(40, null)), [
    '지원 비율 40%부터',
    '모집 7,000호',
  ]);
});

test('보증금 비율을 고르는 공고는 머리 금액이 어느 비율인지 적는다', () => {
  const option = (percent, depositKrw, monthlyRentKrw) => ({
    supplyType: '일반',
    houseType: '46A',
    percent,
    depositKrw,
    monthlyRentKrw,
  });
  const depositOptions = [option(30, 199_600_000, 798_400), option(50, 300_000_000, 500_000)];
  const labels = (homes, options = depositOptions) =>
    terms({ depositOptions: options }, {}, [place(homes)]).slice(0, 2);
  assert.deepEqual(labels([unit()]), [
    '보증금(30% 기준) 1억 9,960만원',
    '월세(보증금 30%) 79만 8,400원',
  ]);
  // 어느 비율인지 모르면 기본 조건이라고만 한다.
  assert.deepEqual(labels([unit({ monthlyRentKrw: 700_000 })]), [
    '기본 보증금 1억 9,960만원',
    '기본 월세 70만원',
  ]);
  // 고를 비율이 없으면 그대로 둔다.
  assert.deepEqual(labels([unit()], [depositOptions[0]]), [
    '보증금 1억 9,960만원',
    '월세 79만 8,400원',
  ]);
});

test('임대의 모집 수가 집 수보다 많으면 예비 포함이라고 밝힌다', () => {
  // lh-2015122300021213: 2호를 공급하고 3배수를 모집한다.
  const homes = [place([unit({ count: 1 }), unit({ count: 1, houseType: 'B' })])];
  const recruit = (fields, places = homes) => texts(facts(fields), places).at(-1);
  assert.equal(recruit({ recruitUnits: 6 }), '모집 6호(예비 포함)');
  assert.equal(recruit({ recruitUnits: 2 }), '모집 2호');
  assert.equal(recruit({ recruitUnits: 6 }, [place([unit({ count: null })])]), '모집 6호');
  assert.equal(recruit({ recruitUnits: 6, tenure: '분양' }), '모집 6세대');
});
