import assert from 'node:assert/strict';
import test from 'node:test';

import { areaPrices } from './areaPrices.ts';

const unit = (fields = {}) => ({
  supplyType: '일반',
  houseType: '46A',
  exclusiveAreaM2: 46.79,
  count: 30,
  depositKrw: 199_600_000,
  monthlyRentKrw: 798_400,
  maxDepositKrw: 294_600_000,
  salePriceKrw: null,
  tiers: [],
  ...fields,
});
const large = (fields = {}) =>
  unit({
    houseType: '55A',
    exclusiveAreaM2: 55.98,
    count: 312,
    depositKrw: 241_200_000,
    monthlyRentKrw: 964_800,
    maxDepositKrw: 356_200_000,
    ...fields,
  });
const place = (units, name = '과천주암') => ({ name, address: name, units });
const conversion = { allowed: true, increase: { ratePercent: 6, maxRentShare: null } };
const prices = (places, facts = {}) =>
  areaPrices(
    {
      facts: { tenure: '월세', recruitUnits: null, costs: {}, conversion, ...facts },
      locations: places,
    },
    places,
  );

test('면적별 금액과 최대 전환 막대를 만든다', () => {
  assert.deepEqual(prices([place([large(), unit()])]), {
    kind: 'areas',
    rows: [
      {
        label: '46㎡',
        units: 30,
        price: '보증금 1억 9,960만원',
        rent: '월 79만 8,400원',
        bar: {
          base: { depositKrw: 199_600_000, rentKrw: 798_400 },
          max: { depositKrw: 294_600_000, rentKrw: 323_400 },
        },
      },
      {
        label: '55㎡',
        units: 312,
        price: '보증금 2억 4,120만원',
        rent: '월 96만 4,800원',
        bar: {
          base: { depositKrw: 241_200_000, rentKrw: 964_800 },
          max: { depositKrw: 356_200_000, rentKrw: 389_800 },
        },
      },
    ],
  });
});

test('한 면적에 금액이 둘이면 범위로 쓰고 모든 막대를 뺀다', () => {
  const units = [
    unit({ depositKrw: 106_500_000, count: 10 }),
    unit({ depositKrw: 115_500_000, count: 20 }),
    large(),
  ];
  const { rows } = prices([place(units)]);
  assert.equal(rows[0].price, '보증금 1억 650만원 ~ 1억 1,550만원');
  assert.equal(rows[0].units, 30);
  assert.deepEqual(
    rows.map(({ bar }) => bar),
    [null, null],
  );
});

test('최대 전환 금액, 전환 조건, 월세 공고 중 하나라도 빠지면 막대가 없다', () => {
  const bars = (table) => table.rows.map(({ bar }) => bar);
  const both = [null, null];
  assert.deepEqual(bars(prices([place([unit(), large({ maxDepositKrw: null })])])), both);
  assert.deepEqual(bars(prices([place([unit(), large()])], { conversion: null })), both);
  assert.deepEqual(bars(prices([place([unit(), large()])], { tenure: '전세' })), both);
});

test('소득 구간이 있는 집은 최저 구간부터 최고 구간까지다', () => {
  const tiers = [
    { supplyType: '1순위', depositKrw: 199_600_000, monthlyRentKrw: 798_400 },
    { supplyType: '2순위', depositKrw: 210_000_000, monthlyRentKrw: 850_000 },
  ];
  const [row] = prices([place([unit({ tiers })])]).rows;
  assert.equal(row.price, '보증금 1억 9,960만원 ~ 2억 1,000만원');
  assert.equal(row.rent, '월 79만 8,400원 ~ 85만원');
  assert.equal(row.bar, null);
});

test('분양은 분양가만 범위로 쓴다', () => {
  const units = [unit({ salePriceKrw: 467_620_000 }), unit({ salePriceKrw: 500_000_000 })];
  assert.deepEqual(prices([place(units)], { tenure: '분양' }).rows, [
    { label: '46㎡', units: 60, price: '4억 6,762만원 ~ 5억원', rent: null, bar: null },
  ]);
});

test('분양에서 가장 비싼 집보다 공고의 최고가가 높으면 최저가만 적은 것이라 부터를 붙인다', () => {
  // sale-1539: 주택형마다 가장 싼 1층 금액만 적혀 있다.
  const units = [467_777_000, 467_620_000, 643_929_000].map((salePriceKrw, index) =>
    unit({ exclusiveAreaM2: index < 2 ? 59.98 : 84.77, salePriceKrw }),
  );
  const rowsUpTo = (salePriceMaxKrw) =>
    prices([place(units)], { tenure: '분양', costs: { salePriceMaxKrw } }).rows.map(
      ({ price }) => price,
    );
  assert.deepEqual(rowsUpTo(725_159_000), ['4억 6,762만원부터', '6억 4,392만 9,000원부터']);
  const exact = ['4억 6,762만원 ~ 4억 6,777만 7,000원', '6억 4,392만 9,000원'];
  assert.deepEqual(rowsUpTo(643_929_000), exact);
  assert.deepEqual(rowsUpTo(null), exact);
});

test('월세를 받는 전세형은 보증금과 월세로 적는다', () => {
  const costs = { monthlyRentMinKrw: 273_310 };
  const rented = unit({ depositKrw: 49_004_000, monthlyRentKrw: 273_310 });
  const [row] = prices([place([rented])], { tenure: '전세', costs }).rows;
  assert.deepEqual([row.price, row.rent], ['보증금 4,900만 4,000원', '월 27만 3,310원']);
});

test('월세 0은 없음, 전세는 월세를 적지 않고, 모르는 금액은 0으로 보지 않는다', () => {
  const [free] = prices([place([unit({ monthlyRentKrw: 0 })])]).rows;
  assert.equal(free.rent, '월세 없음');
  const [jeonse] = prices([place([unit({ monthlyRentKrw: 0 })])], { tenure: '전세' }).rows;
  assert.deepEqual([jeonse.price, jeonse.rent], ['전세금 1억 9,960만원', null]);
  const [noDeposit] = prices([place([unit({ depositKrw: null })])]).rows;
  assert.deepEqual([noDeposit.price, noDeposit.rent], ['보증금 확인 필요', '월 79만 8,400원']);
  const [noRent] = prices([place([unit({ monthlyRentKrw: null })])]).rows;
  assert.equal(noRent.rent, null);
});

test('호수를 모르거나 합계가 모집 호수보다 크면 호수를 적지 않는다', () => {
  assert.equal(prices([place([unit(), unit({ count: null })])]).rows[0].units, null);
  const table = prices([place([unit(), large()])], { recruitUnits: 153 });
  assert.deepEqual(
    table.rows.map(({ units }) => units),
    [null, null],
  );
});

test('면적을 모르는 줄은 주택형 이름으로 적는다', () => {
  const { rows } = prices([place([unit({ exclusiveAreaM2: null }), large()])]);
  assert.deepEqual(
    rows.map(({ label }) => label),
    ['55㎡', '46A'],
  );
});

test('모집이 5호 이하이고 모두 알면 집을 하나씩 보여준다', () => {
  const house = unit({
    houseType: '502호',
    exclusiveAreaM2: 52.3,
    count: 1,
    depositKrw: 31_500_000,
    monthlyRentKrw: 444_300,
    maxDepositKrw: 61_500_000,
  });
  assert.deepEqual(prices([place([house])], { recruitUnits: 1 }), {
    kind: 'homes',
    homes: [
      {
        name: '502호',
        area: '52㎡',
        price: '보증금 3,150만원, 월 44만 4,300원',
        maxPrice: '최대로 바꾸면 보증금 6,150만원, 월 29만 4,300원',
      },
    ],
  });
  const pair = unit({ count: 2, exclusiveAreaM2: null, maxDepositKrw: null });
  assert.deepEqual(prices([place([pair], '행복빌')], { recruitUnits: 2 }).homes, [
    { name: '행복빌', area: null, price: '보증금 1억 9,960만원, 월 79만 8,400원', maxPrice: null },
    { name: '행복빌', area: null, price: '보증금 1억 9,960만원, 월 79만 8,400원', maxPrice: null },
  ]);
});

test('분양 한 집은 분양가를 적는다', () => {
  const house = unit({ count: 1, salePriceKrw: 467_620_000 });
  assert.deepEqual(prices([place([house])], { tenure: '분양', recruitUnits: 1 }).homes, [
    { name: '과천주암', area: '46㎡', price: '분양가 4억 6,762만원', maxPrice: null },
  ]);
});

test('6호이거나 호수·금액을 모르거나 합계가 다르면 면적별로 보여준다', () => {
  const kind = (fields, recruitUnits) => prices([place([unit(fields)])], { recruitUnits }).kind;
  assert.equal(kind({ count: 6 }, 6), 'areas');
  assert.equal(kind({ count: null }, 1), 'areas');
  assert.equal(kind({ count: 1, monthlyRentKrw: null }, 1), 'areas');
  assert.equal(kind({ count: 1 }, 2), 'areas');
  assert.equal(kind({ count: 1 }, null), 'areas');
});

test('단지 2~4곳은 단지 이름으로 묶는다', () => {
  const table = prices([place([unit()], '가단지'), place([large()], '나단지')]);
  assert.equal(table.kind, 'places');
  assert.deepEqual(
    table.places.map(({ name, rows }) => [name, rows.map(({ label }) => label)]),
    [
      ['가단지', ['46㎡']],
      ['나단지', ['55㎡']],
    ],
  );
  assert.ok(table.places.every(({ rows }) => rows[0].bar));
});

test('집 찾기가 나오는 공고와 단지·금액이 없는 공고는 null이다', () => {
  const five = Array.from({ length: 5 }, (_, i) => place([unit()], `단지${i}`));
  assert.equal(prices(five), null);
  assert.equal(prices([]), null);
  const unknown = unit({
    exclusiveAreaM2: null,
    count: null,
    depositKrw: null,
    monthlyRentKrw: null,
  });
  assert.equal(prices([place([unknown])]), null);
});
