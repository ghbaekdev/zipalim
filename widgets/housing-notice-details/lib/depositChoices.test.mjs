import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { basicDepositPercent, depositChoices, noticeDepositChoices } from './depositChoices.ts';

const MANWON = 10_000;
const source = { documentHash: 'notice', page: 3 };
const unit = (supplyType, houseType, deposit, rent, fields = {}) => ({
  supplyType,
  houseType,
  exclusiveAreaM2: 19.18,
  count: 1,
  depositKrw: deposit === null ? null : deposit * MANWON,
  monthlyRentKrw: rent === null ? null : rent * MANWON,
  salePriceKrw: null,
  ...fields,
});
const places = (...units) => mergeTieredUnits([{ name: '도무스서초', address: '서초구', units }]);
/** 주택형 하나의 비율별 [비율, 보증금, 월세] (만원) */
const options = (supplyType, houseType, ...prices) =>
  prices.map(([percent, deposit, rent]) => ({
    supplyType,
    houseType,
    percent,
    depositKrw: deposit * MANWON,
    monthlyRentKrw: rent * MANWON,
    source,
  }));
const table = (choices) =>
  choices.map(({ percent, rows }) => [
    percent,
    ...rows.map(({ supplyType, houseType, depositKrw, monthlyRentKrw, basic }) =>
      [
        supplyType,
        houseType,
        depositKrw === null ? null : depositKrw / MANWON,
        monthlyRentKrw === null ? null : monthlyRentKrw / MANWON,
        ...(basic ? ['기본'] : []),
      ].join(' '),
    ),
  ]);

// soco-6930: 같은 19B가 공급 유형마다 금액이 다르다.
const seochoHomes = places(
  unit('청년 특별공급', '19B', 11_200, 53, { count: 9 }),
  unit('청년 일반공급', '19B', 13_600, 65, { count: 5 }),
  unit('신혼부부 일반공급', '39A', 21_200, 90),
);
const seochoOptions = [
  ...options('신혼부부 일반공급', '39A', [70, 29_600, 56], [50, 21_200, 90], [60, 25_400, 73]),
  ...options('청년 특별공급', '19B', [50, 11_200, 53], [60, 13_400, 43], [70, 15_700, 33]),
  ...options('청년 일반공급', '19B', [50, 13_600, 65], [60, 16_300, 53], [70, 19_000, 40]),
];

test('비율이 낮은 순서로, 비율마다 모든 집의 보증금과 월세를 함께 바꾼다', () => {
  assert.deepEqual(table(depositChoices(seochoOptions, seochoHomes)), [
    [
      50,
      '청년 특별공급 19B 11200 53',
      '청년 일반공급 19B 13600 65',
      '신혼부부 일반공급 39A 21200 90',
    ],
    [
      60,
      '청년 특별공급 19B 13400 43',
      '청년 일반공급 19B 16300 53',
      '신혼부부 일반공급 39A 25400 73',
    ],
    [
      70,
      '청년 특별공급 19B 15700 33',
      '청년 일반공급 19B 19000 40',
      '신혼부부 일반공급 39A 29600 56',
    ],
  ]);
});

test('그 비율이 없는 주택형은 기본 금액을 적고 표시한다', () => {
  const without60 = seochoOptions.filter(
    ({ percent, houseType }) => percent !== 60 || houseType !== '39A',
  );
  const [, sixty] = depositChoices(without60, seochoHomes);
  assert.deepEqual(
    sixty.rows.map(({ depositKrw, monthlyRentKrw, basic }) => [depositKrw, monthlyRentKrw, basic]),
    [
      [134_000_000, 430_000, false],
      [163_000_000, 530_000, false],
      [212_000_000, 900_000, true],
    ],
  );
});

test('공급 유형이 다르면 주택형 이름이 같아도 그 금액을 쓰지 않는다', () => {
  const onlySpecial = seochoOptions.filter(({ supplyType }) => supplyType === '청년 특별공급');
  assert.deepEqual(
    depositChoices(onlySpecial, seochoHomes).map(({ rows }) => rows.map(({ basic }) => basic)),
    [
      [false, true, true],
      [false, true, true],
      [false, true, true],
    ],
  );
});

test('어느 금액인지 하나로 정할 수 없으면 기본 금액을 쓴다', () => {
  // 같은 비율에 금액이 둘이다.
  const twice = [...seochoOptions, ...options('청년 특별공급', '19B', [60, 14_000, 41])];
  assert.equal(depositChoices(twice, seochoHomes)[1].rows[0]?.basic, true);
  // 이름이 같은 집이 둘인데 기본 금액이 다르면 어느 집의 비율인지 모른다.
  const homes = places(unit('일반', '19B', 5_000, 30), unit('일반', '19B', 6_000, 35));
  const same = options('일반', '19B', [30, 5_000, 30], [50, 7_000, 20]);
  assert.deepEqual(table(depositChoices(same, homes))[1], [
    50,
    '일반 19B 5000 30 기본',
    '일반 19B 6000 35 기본',
  ]);
  // 기본 금액까지 같으면 같은 금액의 집이다.
  const twins = places(unit('일반', '19B', 5_000, 30), unit('일반', '19B', 5_000, 30));
  assert.deepEqual(table(depositChoices(same, twins))[1], [
    50,
    '일반 19B 7000 20',
    '일반 19B 7000 20',
  ]);
});

test('소득 구간으로 합친 집은 구간마다 비율의 금액을 적는다', () => {
  const homes = places(unit('1순위', '19B', 5_000, 30), unit('2순위', '19B', 6_000, 35));
  assert.equal(homes[0].units.length, 1);
  const both = [
    ...options('1순위', '19B', [30, 5_000, 30], [50, 7_000, 20]),
    ...options('2순위', '19B', [30, 6_000, 35], [50, 8_000, 25]),
  ];
  assert.deepEqual(table(depositChoices(both, homes))[1], [
    50,
    '1순위 19B 7000 20',
    '2순위 19B 8000 25',
  ]);
});

test('고를 비율이 하나뿐이거나 집이 없으면 고르게 하지 않는다', () => {
  const only50 = seochoOptions.filter(({ percent }) => percent === 50);
  assert.deepEqual(depositChoices(only50, seochoHomes), []);
  assert.deepEqual(depositChoices([], seochoHomes), []);
  assert.deepEqual(depositChoices(seochoOptions, []), []);
});

test('줄에 면적과 믿을 수 있는 호수를 함께 적는다', () => {
  const [{ rows }] = depositChoices(seochoOptions, seochoHomes, 15);
  assert.deepEqual(
    rows.map(({ exclusiveAreaM2, count }) => [exclusiveAreaM2, count]),
    [
      [19.18, 9],
      [19.18, 5],
      [19.18, 1],
    ],
  );
  // 합계가 모집 호수를 넘으면 호수를 믿지 않는다.
  const [over] = depositChoices(seochoOptions, seochoHomes, 14);
  assert.deepEqual(
    over.rows.map(({ count }) => count),
    [null, null, null],
  );
});

test('소득 구간마다 푼 줄에는 같은 호수를 되풀이하지 않는다', () => {
  const three = { count: 3 };
  const homes = places(
    unit('1순위', '19B', 5_000, 30, three),
    unit('2순위', '19B', 6_000, 35, three),
  );
  const both = [
    ...options('1순위', '19B', [30, 5_000, 30], [50, 7_000, 20]),
    ...options('2순위', '19B', [30, 6_000, 35], [50, 8_000, 25]),
  ];
  assert.deepEqual(
    depositChoices(both, homes, 3)[0].rows.map(({ count }) => count),
    [null, null],
  );
});

test('화면이 단지마다 나눠 그리게 줄을 단지로 묶어 준다', () => {
  const [first] = seochoHomes;
  const two = [
    { ...first, name: '가', units: first.units.slice(0, 2) },
    { ...first, name: '나', units: first.units.slice(2) },
    { ...first, name: '집 없는 단지', units: [] },
  ];
  const [, sixty] = depositChoices(seochoOptions, two);
  assert.deepEqual(
    sixty.places?.map(({ name, rows }) => [name, rows.map(({ houseType }) => houseType)]),
    [
      ['가', ['19B', '19B']],
      ['나', ['39A']],
    ],
  );
  assert.deepEqual(
    sixty.places?.flatMap(({ rows }) => rows),
    sixty.rows,
  );
});

test('적을 금액이 하나도 없는 줄은 기본 금액을 적었다고 하지 않는다', () => {
  const homes = places(unit('청년 특별공급', '19B', 11_200, 53), unit('일반', '39A', null, null));
  const [, sixty] = depositChoices(seochoOptions, homes);
  assert.deepEqual(
    sixty.rows.map(({ depositKrw, basic }) => [depositKrw, basic]),
    [
      [134_000_000, false],
      [null, false],
    ],
  );
});

test('기본 금액이 어느 비율인지는 모든 집이 같은 비율일 때만 정한다', () => {
  assert.equal(basicDepositPercent(seochoOptions, seochoHomes), 50);
  // 39A의 기본 금액만 60%다.
  const mixed = places(
    unit('청년 특별공급', '19B', 11_200, 53),
    unit('신혼부부 일반공급', '39A', 25_400, 73),
  );
  assert.equal(basicDepositPercent(seochoOptions, mixed), null);
  // 보증금만 같고 월세가 다르면 그 비율이라고 하지 않는다.
  const otherRent = places(unit('청년 특별공급', '19B', 11_200, 54));
  assert.equal(basicDepositPercent(seochoOptions, otherRent), null);
  assert.equal(basicDepositPercent(seochoOptions, []), null);
});

test('공고 상세에서 바로 고를 비율을 만들고, 요약이 없으면 비운다', () => {
  const detail = (brief) => ({
    brief,
    locations: [{ name: '도무스서초', address: '서초구', units: seochoHomes[0].units }],
    facts: { recruitUnits: 15 },
  });
  const brief = {
    lead: '서초의 집이에요.',
    points: [{ label: '비용', text: '비용', source }],
    depositOptions: seochoOptions,
  };
  assert.deepEqual(
    noticeDepositChoices(detail(brief)).map(({ percent }) => percent),
    [50, 60, 70],
  );
  assert.deepEqual(noticeDepositChoices(detail(undefined)), []);
  assert.deepEqual(noticeDepositChoices({ facts: { recruitUnits: null } }), []);
});
