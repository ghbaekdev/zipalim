import assert from 'node:assert/strict';
import test from 'node:test';

import { checkHousingBrief } from './checkHousingBrief.ts';

const source = { documentHash: 'a'.repeat(64), page: 2 };
const unit = (supplyType, houseType) => ({ supplyType, houseType });

/** 유형별 자료까지 모두 채운 분양 공고. 직접 구하는 공고에만 있는 support는 비운다. */
const sale = () =>
  structuredClone({
    facts: {
      tenure: '분양',
      application: { opensAt: '2026-12-28T10:00', closesAt: '2026-12-30' },
      income: [{ label: '신혼부부 우선공급' }, { label: '기준 없음(추첨공급)' }],
      assets: [{ label: '기본' }],
    },
    locations: [
      { units: [unit('소득 80% 이하', '59A'), unit('소득 80% 초과', '84B')] },
      { units: [unit('소득 80% 이하', '74A')] },
    ],
    brief: {
      lead: '수원당수에 새로 짓는 공공분양 아파트 394세대예요.',
      points: [
        { label: '비용', text: '계약금은 10%예요.', source },
        { label: '주의', text: '정해진 접수일이 지나면 신청할 수 없어요.', source },
      ],
      questions: [{ question: '둘 다 신청할 수 있나요?', answer: '네.', source }],
      selfChecks: [{ title: '부동산 2억원 이하', text: '부동산 금액만 봐요.', source }],
      contractDepositPercent: { value: 10, source },
      priceTiers: [
        {
          supplyType: '소득 80% 초과',
          label: '소득 80% 초과',
          incomeOverKrwByHouseholdSize: { 2: 4693016 },
          incomeUpToKrwByHouseholdSize: null,
          source,
        },
      ],
      supplyTracks: [
        {
          name: '신혼부부 특별공급',
          units: 41,
          opensAt: '2026-12-28T10:00',
          closesAt: '2026-12-28T17:00',
          requiresAny: ['신혼부부', '6세 이하 자녀'],
          maxMarriageYears: 7,
          subscription: { months: 6, payments: null },
          incomeLabels: ['신혼부부 우선공급', '기준 없음(추첨공급)'],
          assetLabels: ['기본'],
          selfChecks: ['부동산 2억원 이하'],
          source,
        },
      ],
      paymentPlans: [
        {
          name: '일반 분양',
          example: '59A 1층',
          steps: [
            { when: 'contract', label: '계약금', amountKrw: 46762000, times: 1, note: null },
            { when: 'construction', label: '중도금', amountKrw: null, times: null, note: '6회' },
          ],
          source,
        },
      ],
      depositOptions: [
        {
          supplyType: '소득 80% 이하',
          houseType: '74A',
          percent: 50,
          depositKrw: 50000000,
          monthlyRentKrw: 0,
          source,
        },
      ],
      homeSelection: 'listed',
      support: [],
    },
  });

/** 집을 직접 구하는 전세 공고 */
const findOwn = () => {
  const result = sale();
  result.facts.tenure = '전세';
  result.locations = [];
  Object.assign(result.brief, {
    priceTiers: [],
    paymentPlans: [],
    depositOptions: [],
    homeSelection: 'findOwn',
    support: [{ ratePercent: 40, maxKrw: 70000000, note: '보증금 1억 5천만원 초과', source }],
  });
  return result;
};

function check({ brief, ...result }) {
  const errors = [];
  const warnings = [];
  const sources = [];
  const readerTexts = [];
  checkHousingBrief(brief, result, {
    fail: (where, message) => errors.push(`${where}: ${message}`),
    warn: (where, message) => warnings.push(`${where}: ${message}`),
    checkSource: (where, value) => {
      sources.push(where);
      if (!value) errors.push(`${where}: source가 없어요.`);
    },
    checkReaderText: (where) => readerTexts.push(where),
  });
  return { errors, warnings, sources, readerTexts };
}
const changed = (base, change) => {
  const result = base();
  change(result.brief, result);
  return check(result);
};
const places = (messages) => messages.map((message) => message.split(': ')[0]);

test('accepts a brief with every kind of guide', () => {
  for (const result of [sale(), findOwn()]) {
    const { errors, warnings } = check(result);
    assert.deepEqual({ errors, warnings }, { errors: [], warnings: [] });
  }
});

test('every source is checked', () => {
  assert.deepEqual(check(sale()).sources, [
    'brief.points[0].source',
    'brief.points[1].source',
    'brief.questions[0].source',
    'brief.selfChecks[0].source',
    'brief.contractDepositPercent.source',
    'brief.priceTiers[0].source',
    'brief.supplyTracks[0].source',
    'brief.paymentPlans[0].source',
    'brief.depositOptions[0].source',
  ]);
  assert.ok(check(findOwn()).sources.includes('brief.support[0].source'));
});

test('every sentence a reader sees is checked for internal terms', () => {
  assert.deepEqual(check(sale()).readerTexts, [
    'brief.lead',
    'brief.points[0].text',
    'brief.points[1].text',
    'brief.questions[0].question',
    'brief.questions[0].answer',
    'brief.selfChecks[0].title',
    'brief.selfChecks[0].text',
    'brief.priceTiers[0].label',
    'brief.supplyTracks[0].name',
    'brief.supplyTracks[0].selfChecks',
    'brief.paymentPlans[0].name',
    'brief.paymentPlans[0].example',
    'brief.paymentPlans[0].steps[0].label',
    'brief.paymentPlans[0].steps[1].label',
    'brief.paymentPlans[0].steps[1].note',
  ]);
  assert.ok(check(findOwn()).readerTexts.includes('brief.support[0].note'));
});

test('each of the 11 keys must be present', () => {
  const keys = Object.keys(sale().brief);
  assert.equal(keys.length, 11);
  for (const key of keys) {
    const { errors } = changed(sale, (brief) => delete brief[key]);
    assert.deepEqual(places(errors), [`brief.${key}`]);
    assert.match(errors[0], /키가 없어요/);
  }
});

test('values at the limits are accepted', () => {
  const { errors } = changed(sale, (brief) => {
    brief.lead = '가'.repeat(200);
    brief.points = Array(4).fill({ ...brief.points[0], text: '가'.repeat(120) });
    brief.questions = Array(3).fill(brief.questions[0]);
    brief.selfChecks = Array(3).fill(brief.selfChecks[0]);
    brief.contractDepositPercent.value = 100;
    brief.priceTiers[0].incomeOverKrwByHouseholdSize = { 1: 500000, 9: 40000000 };
    brief.homeSelection = null;
  });
  assert.deepEqual(errors, []);
});

test('a brief for everyone may leave every guide empty', () => {
  const { errors } = changed(sale, (brief) =>
    Object.assign(brief, {
      questions: [],
      selfChecks: [],
      contractDepositPercent: null,
      priceTiers: [],
      supplyTracks: [],
      paymentPlans: [],
      depositOptions: [],
      homeSelection: null,
    }),
  );
  assert.deepEqual(errors, []);
});

const track = (fields) => (brief) => Object.assign(brief.supplyTracks[0], fields);
const tier = (fields) => (brief) => Object.assign(brief.priceTiers[0], fields);
const option = (fields) => (brief) => Object.assign(brief.depositOptions[0], fields);
const plan = (fields) => (brief) => Object.assign(brief.paymentPlans[0], fields);
const step = (fields) => (brief) => Object.assign(brief.paymentPlans[0].steps[0], fields);

/** [값 하나를 바꾸는 함수, 오류가 가리킬 자리] */
const broken = [
  [(b) => (b.lead = ' '), 'lead'],
  [(b) => (b.lead = '가'.repeat(201)), 'lead'],
  [(b) => b.points.pop(), 'points'],
  [(b) => (b.points = Array(5).fill(b.points[0])), 'points'],
  [(b) => (b.points = {}), 'points'],
  [(b) => (b.points[0].label = '장점'), 'points[0].label'],
  [(b) => (b.points[0].text = ''), 'points[0].text'],
  [(b) => (b.points[1].text = '가'.repeat(121)), 'points[1].text'],
  [(b) => delete b.points[0].source, 'points[0].source'],
  [(b) => (b.questions = Array(4).fill(b.questions[0])), 'questions'],
  [(b) => (b.questions[0].question = ''), 'questions[0].question'],
  [(b) => delete b.questions[0].answer, 'questions[0].answer'],
  [(b) => delete b.questions[0].source, 'questions[0].source'],
  [(b) => (b.selfChecks = Array(4).fill(b.selfChecks[0])), 'selfChecks'],
  [(b) => (b.selfChecks[0].title = 1), 'selfChecks[0].title'],
  [(b) => (b.selfChecks[0].text = null), 'selfChecks[0].text'],
  [(b) => delete b.selfChecks[0].source, 'selfChecks[0].source'],
  [(b) => (b.contractDepositPercent = 10), 'contractDepositPercent'],
  [(b) => (b.contractDepositPercent.value = 0), 'contractDepositPercent.value'],
  [(b) => (b.contractDepositPercent.value = 101), 'contractDepositPercent.value'],
  [(b) => (b.contractDepositPercent.value = '10'), 'contractDepositPercent.value'],
  [(b) => delete b.contractDepositPercent.source, 'contractDepositPercent.source'],
  [tier({ supplyType: '80% 초과' }), 'priceTiers[0].supplyType'],
  [tier({ label: '' }), 'priceTiers[0].label'],
  [
    tier({ incomeOverKrwByHouseholdSize: { 10: 4693016 } }),
    'priceTiers[0].incomeOverKrwByHouseholdSize',
  ],
  [
    tier({ incomeOverKrwByHouseholdSize: { 2: 4693 } }),
    'priceTiers[0].incomeOverKrwByHouseholdSize',
  ],
  [
    tier({ incomeOverKrwByHouseholdSize: { 2: 40000001 } }),
    'priceTiers[0].incomeOverKrwByHouseholdSize',
  ],
  [
    tier({ incomeOverKrwByHouseholdSize: { 2: 4693016.5 } }),
    'priceTiers[0].incomeOverKrwByHouseholdSize',
  ],
  [tier({ incomeUpToKrwByHouseholdSize: undefined }), 'priceTiers[0].incomeUpToKrwByHouseholdSize'],
  [tier({ incomeUpToKrwByHouseholdSize: { 2: 4693016 } }), 'priceTiers[0]'],
  [tier({ source: null }), 'priceTiers[0].source'],
  [track({ name: '' }), 'supplyTracks[0].name'],
  [track({ units: -1 }), 'supplyTracks[0].units'],
  [track({ units: '41' }), 'supplyTracks[0].units'],
  [track({ opensAt: '12월 28일' }), 'supplyTracks[0].opensAt'],
  [track({ closesAt: '2026-02-30' }), 'supplyTracks[0].closesAt'],
  [track({ opensAt: '2026-12-29' }), 'supplyTracks[0]'],
  [track({ opensAt: '2026-12-28T18:00' }), 'supplyTracks[0]'],
  [track({ requiresAny: ['신혼'] }), 'supplyTracks[0].requiresAny'],
  [track({ requiresAny: null }), 'supplyTracks[0].requiresAny'],
  [track({ maxMarriageYears: 7.5 }), 'supplyTracks[0].maxMarriageYears'],
  [track({ subscription: 6 }), 'supplyTracks[0].subscription'],
  [track({ subscription: { months: -6, payments: 6 } }), 'supplyTracks[0].subscription.months'],
  [track({ subscription: { months: 6 } }), 'supplyTracks[0].subscription.payments'],
  [track({ incomeLabels: ['신혼부부  우선공급'] }), 'supplyTracks[0].incomeLabels'],
  [track({ incomeLabels: '신혼부부 우선공급' }), 'supplyTracks[0].incomeLabels'],
  [track({ assetLabels: ['신혼부부 우선공급'] }), 'supplyTracks[0].assetLabels'],
  [track({ selfChecks: [''] }), 'supplyTracks[0].selfChecks'],
  [track({ source: null }), 'supplyTracks[0].source'],
  [plan({ name: '' }), 'paymentPlans[0].name'],
  [plan({ example: null }), 'paymentPlans[0].example'],
  [plan({ steps: [] }), 'paymentPlans[0].steps'],
  [plan({ source: null }), 'paymentPlans[0].source'],
  [step({ when: '계약' }), 'paymentPlans[0].steps[0].when'],
  [step({ label: '' }), 'paymentPlans[0].steps[0].label'],
  [step({ amountKrw: '4,676만원' }), 'paymentPlans[0].steps[0].amountKrw'],
  [step({ times: 1.5 }), 'paymentPlans[0].steps[0].times'],
  [step({ note: 1 }), 'paymentPlans[0].steps[0].note'],
  [option({ supplyType: '청년' }), 'depositOptions[0].supplyType'],
  // 84B는 다른 공급 유형에만 있다.
  [option({ houseType: '84B' }), 'depositOptions[0].houseType'],
  [option({ percent: 0 }), 'depositOptions[0].percent'],
  [option({ depositKrw: null }), 'depositOptions[0].depositKrw'],
  [option({ monthlyRentKrw: -1 }), 'depositOptions[0].monthlyRentKrw'],
  [option({ source: null }), 'depositOptions[0].source'],
  [(b) => (b.homeSelection = '직접'), 'homeSelection'],
  [(b, result) => (result.facts.tenure = '월세'), 'paymentPlans'],
  [(b) => (b.support = findOwn().brief.support), 'support'],
];
for (const [index, [change, where]] of broken.entries())
  test(`rejects ${where} (${index}: ${change})`, () => {
    const { errors } = changed(sale, change);
    assert.deepEqual(places(errors), [`brief.${where}`], errors.join('\n'));
  });

test('a list that names units must be empty when the notice has no units', () => {
  const { priceTiers, depositOptions } = sale().brief;
  for (const locations of [[], [{ units: [] }]])
    for (const [key, value] of Object.entries({ priceTiers, depositOptions })) {
      const { errors } = changed(sale, (brief, result) => {
        result.locations = locations;
        Object.assign(brief, { priceTiers: [], depositOptions: [], homeSelection: null });
        brief[key] = value;
      });
      assert.deepEqual(places(errors), [`brief.${key}`]);
      assert.match(errors[0], /\[\]로 적어 주세요/);
    }
});

test('entries are kept when locations itself is broken', () => {
  for (const locations of [undefined, [{}]]) {
    const { errors } = changed(sale, (_, result) => (result.locations = locations));
    assert.deepEqual(places(errors), [
      'brief.priceTiers[0].supplyType',
      'brief.depositOptions[0].supplyType',
    ]);
  }
});

test('a tier with both income sides is told which one to keep', () => {
  // sh-314821의 "소득 50% 초과 70% 이하"
  const both = { incomeUpToKrwByHouseholdSize: { 2: 4693016 } };
  const { errors } = changed(sale, tier(both));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /신청 자격의 소득 상한은 빼고 금액을 가르는 쪽만/);
  assert.match(errors[0], /양쪽이 모두 금액을 가르면 둘 다 null로 두고 label에/);
});

test('an empty income table is told to be null', () => {
  for (const key of ['incomeOverKrwByHouseholdSize', 'incomeUpToKrwByHouseholdSize']) {
    const { errors } = changed(sale, tier({ [key]: {} }));
    assert.deepEqual(places(errors), [`brief.priceTiers[0].${key}`]);
    assert.match(errors[0], /null/);
  }
});

test('a count over the maximum is told the maximum', () => {
  for (const [change, max] of [
    [track({ units: 1_000_001 }), '1,000,000'],
    [track({ maxMarriageYears: 51 }), '50'],
    [track({ subscription: { months: 1_001, payments: null } }), '1,000'],
    [track({ subscription: { months: null, payments: 1_001 } }), '1,000'],
    [step({ times: 1_001 }), '1,000'],
  ]) {
    const { errors } = changed(sale, change);
    assert.equal(errors.length, 1);
    assert.ok(errors[0].includes(`0 이상 ${max} 이하의 정수`), errors[0]);
  }
});

test('a missing or invalid homeSelection does not fail a valid support', () => {
  for (const change of [(b) => delete b.homeSelection, (b) => (b.homeSelection = '직접')])
    assert.deepEqual(places(changed(findOwn, change).errors), ['brief.homeSelection']);
  for (const value of ['listed', 'assignedLater', null])
    assert.deepEqual(places(changed(findOwn, (b) => (b.homeSelection = value)).errors), [
      'brief.support',
    ]);
});

test('support terms are range checked', () => {
  for (const [fields, key] of [
    [{ ratePercent: 0 }, 'ratePercent'],
    [{ ratePercent: 101 }, 'ratePercent'],
    [{ maxKrw: -1 }, 'maxKrw'],
    [{ note: '' }, 'note'],
    [{ source: null }, 'source'],
  ]) {
    const { errors } = changed(findOwn, (brief) => Object.assign(brief.support[0], fields));
    assert.deepEqual(places(errors), [`brief.support[0].${key}`]);
  }
  const open = changed(findOwn, (brief) =>
    Object.assign(brief.support[0], { ratePercent: null, maxKrw: null }),
  );
  assert.deepEqual(open.errors, []);
});

test('what a reader may still see is only a warning', () => {
  for (const [change, where] of [
    [(b) => (b.lead = '가'.repeat(151)), 'lead'],
    [(b) => (b.points[0].text = '가'.repeat(81)), 'points[0].text'],
    [track({ opensAt: '2026-12-27' }), 'supplyTracks[0]'],
    [track({ opensAt: '2026-12-28T09:00' }), 'supplyTracks[0]'],
    [track({ closesAt: '2026-12-31' }), 'supplyTracks[0]'],
    [(b) => (b.paymentPlans = []), 'paymentPlans'],
    [
      (b, result) => {
        result.locations = [];
        b.priceTiers = [];
        b.depositOptions = [];
      },
      'homeSelection',
    ],
  ]) {
    const { errors, warnings } = changed(sale, change);
    assert.deepEqual(errors, []);
    assert.deepEqual(places(warnings), [`brief.${where}`]);
  }
});

test('a malformed application date does not break the track warning', () => {
  const { errors, warnings } = changed(sale, (brief, { facts }) => {
    facts.application.opensAt = { toString: 1 };
    brief.supplyTracks[0].closesAt = '2026-12-31';
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(places(warnings), ['brief.supplyTracks[0]']);
});

test('a date without a time covers the whole day', () => {
  const { errors, warnings } = changed(
    sale,
    track({ opensAt: '2026-12-28', closesAt: '2026-12-30T17:00' }),
  );
  assert.deepEqual({ errors, warnings }, { errors: [], warnings: [] });
});

test('malformed values are errors and never throw', () => {
  const odd = [
    undefined,
    null,
    [],
    {},
    'x',
    1,
    [null],
    [1],
    [[]],
    { toString: 1 },
    [{ toString: 1 }],
  ];
  for (const value of [undefined, null, [], 'x', 1])
    assert.deepEqual(places(check({ ...sale(), brief: value }).errors), ['brief']);
  /** 안쪽까지 모든 자리를 이상한 값으로 하나씩 바꿔 본다. */
  const visit = (path) => {
    const at = path.reduce((value, key) => value[key], sale());
    if (path.length)
      for (const value of odd) {
        const result = sale();
        const parent = path.slice(0, -1).reduce((node, key) => node[key], result);
        parent[path.at(-1)] = structuredClone(value);
        assert.doesNotThrow(() => check(result), `${path.join('.')} = ${JSON.stringify(value)}`);
      }
    if (at && typeof at === 'object') for (const key of Object.keys(at)) visit([...path, key]);
  };
  visit([]);
});
