import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

import { checkBriefNumbers, checkFactNumbers, checkTableNumbers } from './fact-numbers.mjs';

const costs = {
  depositMinKrw: null,
  depositMaxKrw: null,
  monthlyRentMinKrw: null,
  monthlyRentMaxKrw: null,
  salePriceMinKrw: null,
  salePriceMaxKrw: null,
};
const facts = (fields) => ({
  income: [],
  assets: [],
  costs,
  exclusiveAreaM2: { min: null, max: null },
  ...fields,
});
const documents = (...texts) => [
  { documentHash: 'a', pages: texts.map((text, index) => ({ number: index + 1, text })) },
];
const deposit = (value, text) =>
  checkFactNumbers(facts({ costs: { ...costs, depositMinKrw: value } }), documents(text))[0].status;

test('finds an amount written in won, thousands, ten-thousands or mixed units', () => {
  for (const text of [
    '187,610,000원',
    '187610 (천원)',
    '18,761만원',
    '1억 8,761만원',
    '1억8761만원',
  ])
    assert.equal(deposit(187_610_000, text), 'found', text);
  assert.equal(deposit(200_000_000, '보증금 2억원'), 'found');
});

test('does not accept part of a longer number', () => {
  assert.equal(deposit(345_000_000, '134,500만원'), 'missing');
  assert.equal(deposit(345_000_000, '34,5001'), 'missing');
  assert.equal(deposit(345_000_000, '면적 1.34500'), 'missing');
  assert.equal(deposit(345_000_000, '합계 34,500.'), 'found');
});

test('reports income and asset limits found on a page other than the cited one', () => {
  const source = { documentHash: 'a', page: 1 };
  const result = checkFactNumbers(
    facts({
      income: [
        { label: '70%', monthlyLimitKrwByHouseholdSize: { 2: 4693016, 3: 9999999 }, source },
        { label: '금액표 없음', monthlyLimitKrwByHouseholdSize: null, source },
      ],
      assets: [{ label: '기본', totalAssetsKrw: 345_000_000, carKrw: null, source }],
    }),
    documents('2인 4,693,016원', '총자산 34,500만원'),
  );
  assert.deepEqual(result, [
    { where: '소득 70% 2인', value: 4693016, status: 'found', pages: [1] },
    { where: '소득 70% 3인', value: 9999999, status: 'missing', pages: [] },
    { where: '자산 기본 총자산', value: 345_000_000, status: 'other_page', pages: [2] },
  ]);
});

test('looks for costs and areas in every document and skips zero', () => {
  const result = checkFactNumbers(
    facts({
      costs: { ...costs, depositMinKrw: 33_432_000, monthlyRentMinKrw: 0 },
      exclusiveAreaM2: { min: 24.89, max: 59.9 },
    }),
    [
      { documentHash: 'a', pages: [{ number: 1, text: '전용 59.90㎡' }] },
      { documentHash: 'b', pages: [{ sheet: '목록', text: '33432000 24.89' }] },
    ],
  );
  assert.deepEqual(
    result.map(({ where, status, pages }) => [where, status, pages]),
    [
      ['최소 보증금', 'found', ['목록']],
      ['최소 면적', 'found', ['목록']],
      ['최대 면적', 'found', [1]],
    ],
  );
});

test('reports table amounts whose digits differ from the documents', () => {
  const table = (rows) => ({ type: 'table', headers: ['비율', '7인'], rows });
  const result = checkTableNumbers(
    [
      {
        title: '소득·자산 기준',
        blocks: [table([['160%', '16,766,866원']]), { type: 'text', text: '9,999,999원' }],
      },
      {
        title: '임대조건',
        blocks: [
          table([
            ['59A', '187,610 (천원)'],
            ['2026. 12. 21.', '14호'],
          ]),
        ],
      },
    ],
    documents('160% 12,054,021 16,776,866', '187,610'),
  );
  assert.deepEqual(result, [
    { where: '표 소득·자산 기준', value: 16766866, status: 'missing', pages: [] },
    { where: '표 임대조건', value: 187610, status: 'found', pages: [2] },
  ]);
});

test('a table amount in ten-thousands matches a spreadsheet in won', () => {
  const sections = [
    {
      title: '임대조건',
      blocks: [{ type: 'table', rows: [['2,020만원~10,910만원', '1,607천원']] }],
    },
  ];
  const status = (text) =>
    checkTableNumbers(sections, documents(text)).map((result) => result.status);
  assert.deepEqual(status('20200000 109100000 1607000'), ['found', 'found', 'found']);
  assert.deepEqual(status('20210000 109100000 1607000'), ['missing', 'found', 'found']);
});

const cite = (page, documentHash = 'a') => ({ documentHash, page });
const brief = (fields) => ({
  lead: '',
  points: [],
  questions: [],
  selfChecks: [],
  contractDepositPercent: null,
  priceTiers: [],
  supplyTracks: [],
  paymentPlans: [],
  depositOptions: [],
  homeSelection: null,
  support: [],
  ...fields,
});
const isCount = ({ where }) => / (비율|횟수)$/.test(where);
/** 금액만. 비율과 횟수는 따로 본다. */
const results = (fields, ...texts) =>
  checkBriefNumbers(brief(fields), documents(...texts))
    .filter((result) => !isCount(result))
    .map(({ value, status }) => [value, status]);
const counts = (fields, ...texts) =>
  checkBriefNumbers(brief(fields), documents(...texts))
    .filter(isCount)
    .map(({ value, status }) => [value, status]);
const point = (text, page = 1) => ({ points: [{ label: '비용', text, source: cite(page) }] });
const payment = (steps, source = cite(1)) => ({
  paymentPlans: [
    {
      name: '일반 분양',
      example: '59A',
      steps: steps.map(([label, amountKrw, times = 1]) => ({
        when: 'contract',
        label,
        amountKrw,
        times,
        note: null,
      })),
      source,
    },
  ],
});

test('gh-apply-01-949: a sentence amount rounded up instead of cut is missing', () => {
  const page = `전용 공용 최대 보증금 월 기본 보증금 월
39.40 29.40 10.00 32,600,000 338,000 16,000,000 434,900 3,288,000 499,000 120
38.82 28.94 9.88 31,738,000 329,100 16,000,000 420,900 3,222,000 485,400 40
38.69 28.81 9.88 31,566,000 327,300 16,000,000 418,100 3,222,000 482,600 40`;
  const text = (high) =>
    point(`기본 보증금 322만~${high}만원, 월 48만 2,600원~49만 9,000원이에요.`);
  assert.deepEqual(results(text(329), '모집 공고', page), [
    [3_220_000, 'found'],
    [3_290_000, 'missing'],
    [482_600, 'found'],
    [499_000, 'found'],
  ]);
  assert.deepEqual(results(text(328), '모집 공고', page)[1], [3_280_000, 'found']);
});

test('a sentence amount written to the won is not cut', () => {
  assert.deepEqual(results(point('월세는 41만 9,000원이에요.'), '419,500원'), [
    [419_000, 'missing'],
  ]);
});

test('reads every way a sentence writes money, and nothing else', () => {
  const values = (text) => results(point(text), '').map(([value]) => value);
  assert.deepEqual(
    values('총자산 2.45억원, 1억 400만원, 2억 원, 5천만원, 3,000원'),
    [245_000_000, 104_000_000, 200_000_000, 50_000_000, 3_000],
  );
  assert.deepEqual(
    values('300~500만원, 1억~1억 5,000만원, 8천원~2만원'),
    [3_000_000, 5_000_000, 100_000_000, 150_000_000, 8_000, 20_000],
  );
  assert.deepEqual(
    values('만 19~39세 1,582세대를 2027년 1월 4~6일에 지원해요. 10만㎡에 5만 명, 60%'),
    [],
  );
});

test('checks the lead, questions and self checks too', () => {
  const source = cite(1);
  const found = checkBriefNumbers(
    brief({
      lead: '보증금 100만원',
      questions: [{ question: '200만원인가요?', answer: '300만원이에요.', source }],
      selfChecks: [{ title: '자동차 400만원 이하', text: '800만원은 안 돼요.', source }],
    }),
    documents('1,000,000 2,000,000 3,000,000 4,000,000'),
  );
  assert.deepEqual(
    found.map(({ where, value, status }) => [where, value, status]),
    [
      ['요약 첫 문장', 1_000_000, 'found'],
      ['요약 질문 1', 2_000_000, 'found'],
      ['요약 질문 1', 3_000_000, 'found'],
      ['요약 직접 확인 1', 4_000_000, 'found'],
      ['요약 직접 확인 1', 8_000_000, 'missing'],
    ],
  );
});

test('reads tables in thousands of won and in decimals of ten thousand won', () => {
  assert.deepEqual(results(point('부동산 2억 1,550만원 이하'), '부동산 215,500천원 이하'), [
    [215_500_000, 'found'],
  ]);
  const text = point('보증금 9,000만원, 월세 41만 9,500원');
  const rows = '1604호 1 9,000 79.95\n1101호 1 18,050 41.95';
  const both = (status) => [
    [90_000_000, status],
    [419_500, status],
  ];
  assert.deepEqual(results(text, `(단위 : 만 원)\n${rows}`), both('found'));
  // 표가 다음 쪽으로 이어지면 단위는 앞쪽에만 있다.
  assert.deepEqual(results(text, '(단위 : 만 원)', rows), both('found'));
  // 단위를 적지 않은 문서의 작은 숫자는 만원으로 읽지 않는다.
  assert.deepEqual(results(text, `자동차 4,542만원\n${rows}`), both('missing'));
});

test('a value on a page other than the cited one is found', () => {
  const [result] = checkBriefNumbers(
    brief(point('보증금 793만원')),
    documents('표가 시작하는 쪽', '7,930,000'),
  );
  assert.deepEqual(result, {
    where: '요약 요점 1',
    value: 7_930_000,
    status: 'found',
    pages: [2],
  });
});

test('checks the numbers of tiers, plans, deposit choices and support', () => {
  const source = cite(1);
  const fields = {
    priceTiers: [
      {
        supplyType: '가',
        label: '저소득',
        incomeOverKrwByHouseholdSize: { 1: 2_669_354 },
        incomeUpToKrwByHouseholdSize: { 1: 3_519_763 },
        source,
      },
    ],
    ...payment([
      ['계약금', 7_750_000],
      ['관리비 예치금', null],
    ]),
    depositOptions: [
      {
        supplyType: '청년',
        houseType: '18A',
        percent: 30,
        depositKrw: 55_700_000,
        monthlyRentKrw: 560_000,
        source,
      },
    ],
    support: [{ ratePercent: 95, maxKrw: 130_000_000, note: '월 20만원까지', source }],
  };
  const text = `2,669,354 3,519,762 7,750,000 55,700,000 560,000
전세금의 95% 1억 3,000만원`;
  assert.deepEqual(
    checkBriefNumbers(brief(fields), documents(text)).map(({ where, value, status }) => [
      where,
      value,
      status,
    ]),
    [
      ['소득 구간 저소득 1인 초과', 2_669_354, 'found'],
      ['소득 구간 저소득 1인 이하', 3_519_763, 'missing'],
      ['납부 일반 분양 계약금', 7_750_000, 'found'],
      ['납부 일반 분양 계약금 횟수', 1, 'unchecked'],
      ['납부 일반 분양 관리비 예치금 횟수', 1, 'unchecked'],
      ['보증금 30% 비율', 30, 'missing'],
      ['보증금 비율 청년 18A 30% 보증금', 55_700_000, 'found'],
      ['보증금 비율 청년 18A 30% 월세', 560_000, 'found'],
      ['지원 1 비율', 95, 'found'],
      ['지원 1 한도', 130_000_000, 'found'],
      ['지원 1', 200_000, 'missing'],
    ],
  );
});

test('skips a rent of zero', () => {
  const option = { supplyType: '', houseType: 'A', percent: 80, source: cite(1) };
  assert.deepEqual(
    results(
      { depositOptions: [{ ...option, depositKrw: 90_000_000, monthlyRentKrw: 0 }] },
      '90,000,000 월세 없음',
    ),
    [[90_000_000, 'found']],
  );
});

test('an amount outside a sentence must match to the won', () => {
  assert.deepEqual(results(payment([['계약금', 3_280_000]]), '3,288,000'), [
    [3_280_000, 'missing'],
  ]);
});

test('accepts a percentage of a listed amount when the percentage is stated', () => {
  const price = '분양가 373,230,000';
  assert.deepEqual(
    results(
      payment([
        ['계약금 10%', 37_323_000],
        ['계약금 5%', 18_661_000],
        ['계약금 10%', 37_324_000],
        ['계약금', 37_323_000],
      ]),
      price,
    ).map(([, status]) => status),
    // 5%인 18,661,500원은 천원 아래를 버린 값으로 적기도 한다.
    ['found', 'found', 'missing', 'missing'],
  );
  assert.deepEqual(results(point('분양가의 10%인 3,732만원을 내요.'), price), [
    [37_320_000, 'found'],
  ]);
});

test('uses the contract percentage for the deposit and the balance', () => {
  const fields = payment([
    ['계약금', 12_550_000],
    ['잔금', 112_950_000],
    ['중도금', 12_550_000],
  ]);
  const contractDepositPercent = { value: 10, source: cite(1) };
  assert.deepEqual(
    results({ ...fields, contractDepositPercent }, '125,500,000').map(([, status]) => status),
    ['found', 'found', 'missing'],
  );
});

test('accepts a sum of amounts beside each other in one row of the cited page', () => {
  const row = '59A 10,000,000 20,000,000 30,000,000';
  assert.deepEqual(results(point('모두 6,000만원이에요.'), row), [[60_000_000, 'found']]);
  assert.deepEqual(results(point('모두 4,000만원이에요.'), row), [[40_000_000, 'missing']]);
  assert.deepEqual(results(point('모두 6,000만원이에요.'), '모집 공고', row), [
    [60_000_000, 'missing'],
  ]);
});

test('does not add the number of homes to an amount in a table in ten thousand won', () => {
  const table = '(단위 : 만원)\n1604호 1 9,000 79.95';
  assert.deepEqual(results(point('보증금 9,001만원'), table), [[90_010_000, 'missing']]);
});

test('accepts a sum of listed amounts named in the same sentence', () => {
  const text = '계약금 1,000만원과 잔금 9,000만원, 모두 1억원이에요.';
  assert.deepEqual(results({ lead: text }, '10,000,000', '90,000,000')[2], [100_000_000, 'found']);
  assert.equal(results({ lead: text }, '10,000,000')[2][1], 'missing');
  // 만원 아래를 버리고 적은 금액도 원문에 있는 금액이다.
  assert.equal(results({ lead: text }, '10,003,000 90,002,000')[2][1], 'found');
});

test('a scanned document cannot be checked', () => {
  const text = point('보증금 793만원');
  assert.deepEqual(results(text, '', ''), [[7_930_000, 'unchecked']]);
  // 근거로 적은 쪽만 그림이어도 같다.
  assert.deepEqual(results(text, '', '입주자 모집공고'), [[7_930_000, 'unchecked']]);
  // 다른 쪽이 비어 있는 것은 이유가 되지 않는다.
  assert.deepEqual(results(text, '입주자 모집공고', ''), [[7_930_000, 'missing']]);
  const annex = { documentHash: 'b', pages: [{ number: 1, text: '' }] };
  const status = (main) => checkBriefNumbers(brief(text), [...documents(main), annex])[0].status;
  assert.equal(status('입주자 모집공고'), 'unchecked');
  assert.equal(status('보증금 7,930,000'), 'found');
});

test('soco-6947: reads a table in millions of won', () => {
  const page = `• 자산기준
청 년 (예비)신혼부부 비 고
30~39세 가구 기준 적용 소득 3분위 기준 적용
251 345 단위 : 백만원`;
  assert.deepEqual(results(point('총자산 2억 5,100만원 이하'), page), [[251_000_000, 'found']]);
  assert.deepEqual(results(point('총자산 2억 5,200만원 이하'), page), [[252_000_000, 'missing']]);
  // 쪽 번호나 호수 같은 작은 숫자까지 백만원으로 읽으면 아무 금액이나 맞게 된다.
  assert.deepEqual(results(point('보증금 300만원'), page + '\n3호'), [[3_000_000, 'missing']]);
  const asset = (text) =>
    checkFactNumbers(
      facts({
        assets: [{ label: '청년', totalAssetsKrw: 251_000_000, carKrw: null, source: cite(1) }],
      }),
      documents(text),
    )[0].status;
  assert.equal(asset(page), 'found');
  assert.equal(asset('251 345'), 'missing');
});

test('reads thousands and hundreds in front of 만', () => {
  const values = (text) => results(point(text), '').map(([value]) => value);
  assert.deepEqual(
    values('3천5백만원, 1천5백만 원, 1억 2천5백만원, 3백만원, 8천5백원, 2천만원'),
    [35_000_000, 15_000_000, 125_000_000, 3_000_000, 8_500, 20_000_000],
  );
  assert.deepEqual(
    values('3천~5천만원, 3백~4천5백만원, 7천~2만원'),
    [30_000_000, 50_000_000, 3_000_000, 45_000_000, 7_000, 20_000],
  );
  assert.deepEqual(results(point('3,500만원'), '보증금 3천5백만원'), [[35_000_000, 'found']]);
});

test('checks each deposit percentage once', () => {
  const option = (percent, houseType) => ({
    supplyType: '청년',
    houseType,
    percent,
    depositKrw: 55_700_000,
    monthlyRentKrw: 0,
    source: cite(1),
  });
  assert.deepEqual(
    counts(
      { depositOptions: [option(30, 'A'), option(30, 'B'), option(45, 'A')] },
      '기준 보증금 30% 보증금 40%',
    ),
    [
      [30, 'found'],
      [45, 'missing'],
    ],
  );
});

test('checks how many times a step is paid when the cited page counts it', () => {
  // sale-1539
  const numbered = [1, 2, 3, 4, 5, 6].map((number) => `${number}차 중도금`).join('\n');
  const times = (steps, ...texts) => counts(payment(steps), ...texts).map(([, status]) => status);
  for (const text of [numbered, '중도금 6회', '중도금(총 6회)', '중도금 1회 2회 3회 4회 5회 6회']) {
    assert.deepEqual(times([['중도금', null, 6]], text), ['found'], text);
    assert.deepEqual(times([['중도금', null, 4]], text), ['missing'], text);
  }
  // 여러 줄로 나눠 적었으면 더한 횟수를 본다.
  const split = [
    ['중도금 1~5회', null, 5],
    ['중도금 6회', null, 1],
  ];
  assert.deepEqual(times(split, numbered), ['found', 'found']);
});

test('does not judge a count that the cited page leaves open', () => {
  const unclear = (steps, ...texts) => {
    const statuses = counts(payment(steps), ...texts).map(([, status]) => status);
    assert.deepEqual([...new Set(statuses)], ['unchecked'], texts.join('/'));
  };
  unclear([['계약금', null, 1]], '계약금 10,000,000');
  unclear([['관리비 예치금', null, 2]], '중도금 6회');
  unclear([['중도금', null, 4]], '중도금을 6회 이상 연체하면 해지');
  unclear([['중도금', null, 4]], '중도금 6회\n중도금 5회');
  unclear([['중도금', null, 4]], '청약저축 납입 6회');
  // 다음 쪽에 이어지는 번호
  unclear([['중도금', null, 4]], '1차 중도금 2차 중도금', '3차 중도금 4차 중도금');
  // 회차 하나만 적은 줄
  unclear([['1차 중도금', null, 1]], '중도금 6회');
  const plan = payment([['중도금', null, 4]]).paymentPlans[0];
  assert.deepEqual(counts({ paymentPlans: [plan, plan] }, '중도금 6회'), [
    [4, 'unchecked'],
    [4, 'unchecked'],
  ]);
  assert.deepEqual(counts(payment([['중도금', null, null]]), '중도금 6회'), []);
});

test('an amount written in millions in a sentence is not the unit of a table', () => {
  const asset = (totalAssetsKrw, text) =>
    checkFactNumbers(
      facts({ assets: [{ label: '세대', totalAssetsKrw, carKrw: null, source: cite(1) }] }),
      documents(text),
    )[0].status;
  // sale-1533 7쪽: 옵션 금액표와 마이너스옵션 안내
  const options = '계약자부담액 175 192 [단위 : 천원]\n제2호에서 정한 금액(1천5백만원)을 넘는 경우';
  assert.equal(asset(175_000_000, options), 'missing');
  assert.equal(asset(192_000_000, '192호\n3백만원을 넘는 경우'), 'missing');
  // 숫자에 바로 붙은 단위는 그 숫자의 금액이다. (sh-312005)
  assert.equal(asset(362_000_000, '차감한 금액이\n362백만원 이하'), 'found');
  // soco-6948
  assert.equal(asset(345_000_000, '소득 3분위 기준 적용\n251 345 단위 : 백만원'), 'found');
});

test('a long run of digits after a dash is read in linear time', () => {
  // 되짚으면 끝나지 않으므로 따로 실행하고 멈춘다.
  const script = `
    const { checkBriefNumbers } = await import(${JSON.stringify(new URL('./fact-numbers.mjs', import.meta.url).href)});
    const brief = ${JSON.stringify(brief({ lead: `계좌 1-${'1'.repeat(40)} 보증금 3~5천만원` }))};
    console.log(checkBriefNumbers(brief, []).map(({ value }) => value).join());`;
  const { stdout } = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    timeout: 5_000,
  });
  assert.equal(stdout.trim(), '30000000,50000000');
});
