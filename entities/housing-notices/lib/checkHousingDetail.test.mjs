import assert from 'node:assert/strict';
import test from 'node:test';

import { checkHousingDetail } from './checkHousingDetail.ts';

const main = 'a'.repeat(64);
const sheet = 'b'.repeat(64);
const source = { documentHash: main, page: 2 };
const location = {
  name: '브릭스 방배',
  address: '서울특별시 서초구 방배동 1955',
  units: [
    {
      supplyType: '청년 특별공급',
      houseType: '20A',
      exclusiveAreaM2: 20.17,
      count: 9,
      depositKrw: 50000000,
      monthlyRentKrw: 250000,
      salePriceKrw: null,
    },
  ],
  source: { documentHash: main, page: 4 },
};
const brief = {
  lead: '방배동에 있는 청년안심주택 9세대예요.',
  points: [
    { label: '비용', text: '보증금은 5,000만원, 월세는 25만원이에요.', source },
    { label: '주의', text: '한 사람이 한 곳만 신청할 수 있어요.', source },
  ],
  questions: [],
  selfChecks: [],
  contractDepositPercent: null,
  priceTiers: [],
  supplyTracks: [],
  paymentPlans: [],
  depositOptions: [],
  homeSelection: 'listed',
  support: [],
};
const track = {
  name: '청년 특별공급',
  units: 9,
  opensAt: null,
  closesAt: null,
  requiresAny: ['미혼 청년'],
  maxMarriageYears: null,
  subscription: null,
  incomeLabels: ['100% 이하'],
  assetLabels: ['기본'],
  selfChecks: [],
  source,
};
const notice = {
  slug: 'gh-1',
  announceDate: '2026-12-04',
  documents: [
    {
      title: '공고',
      main: true,
      format: 'pdf',
      url: 'https://x',
      documentHash: main,
      pageCount: 30,
    },
    {
      title: '목록',
      main: false,
      format: 'xlsx',
      url: 'https://y',
      documentHash: sheet,
      pageCount: null,
    },
  ],
};

function validResult(change = () => {}) {
  const section = (id, blocks = [{ type: 'text', text: '내용이에요.' }]) => ({
    id,
    title: id,
    source,
    blocks,
  });
  const result = {
    slug: 'gh-1',
    documentHash: main,
    startedAt: '2026-12-12T14:00:00+09:00',
    finishedAt: '2026-12-12T14:02:00+09:00',
    summary: ['첫 문장이에요.', '둘째 문장이에요.'],
    sections: [
      section('overview', [{ type: 'list', items: ['하나'] }]),
      section('units', [
        {
          type: 'table',
          caption: '주택형',
          headers: ['형', '면적'],
          rows: [['59', '59.94㎡']],
          source: { documentHash: sheet, sheet: '목록' },
        },
      ]),
      section('eligibility'),
      section('schedule', [
        { type: 'steps', items: [{ label: '접수', when: '12. 14.', how: '온라인' }] },
      ]),
      section('howToApply'),
      section('contact'),
    ],
    facts: {
      tenure: '전세',
      regions: [{ sido: '서울특별시', sigungu: '서초구' }],
      targetGroups: ['일반'],
      application: { opensAt: '2026-12-14T10:00', closesAt: '2026-12-17', methods: ['온라인'] },
      recruitUnits: 9,
      homelessRequired: true,
      subscriptionAccount: { required: false, minPayments: null },
      income: [
        {
          label: '100% 이하',
          percent: 100,
          basis: '도시근로자 월평균소득',
          monthlyLimitKrwByHouseholdSize: { 2: 6452897, 3: 8168429 },
          source,
        },
      ],
      assets: [{ label: '기본', totalAssetsKrw: 345000000, carKrw: 45420000, source }],
      ageRange: { min: 19, max: 39 },
      marriage: { maxYears: 7, includesEngaged: true, unmarriedRequired: null },
      residency: { regions: ['남양주시'], note: '우선 공급' },
      costs: {
        depositMinKrw: 187610000,
        depositMaxKrw: 187610000,
        monthlyRentMinKrw: 0,
        monthlyRentMaxKrw: 0,
        salePriceMinKrw: null,
        salePriceMaxKrw: null,
      },
      exclusiveAreaM2: { min: 59.94, max: 59.94 },
    },
    locations: [location],
    unresolved: [],
    brief: structuredClone(brief),
  };
  change(result);
  return result;
}

test('accepts a complete result', () => {
  assert.deepEqual(checkHousingDetail(validResult(), notice), { errors: [], warnings: [] });
});

const broken = {
  'a required section is missing': (r) => r.sections.pop(),
  'sections are out of order': (r) => r.sections.reverse(),
  'a section repeats': (r) => r.sections.splice(1, 0, r.sections[0]),
  'a table row has the wrong number of cells': (r) => r.sections[1].blocks[0].rows.push(['84']),
  'a caption is not text': (r) => (r.sections[1].blocks[0].caption = { a: 1 }),
  'a source names an unknown document': (r) =>
    (r.sections[0].source = { documentHash: 'c'.repeat(64), page: 1 }),
  'a source names an inherited object key': (r) =>
    (r.sections[0].source = { documentHash: 'constructor', page: 1 }),
  'a page is outside the document': (r) => (r.sections[0].source = { ...source, page: 31 }),
  'a spreadsheet source has no sheet': (r) =>
    (r.sections[1].blocks[0].source = { documentHash: sheet, page: 1 }),
  'a step detail is not text': (r) => (r.sections[3].blocks[0].items[0].how = { a: 1 }),
  'a property limit is written as a total asset limit': (r) =>
    (r.facts.assets[0].label = '부동산(토지·건축물) 합산 기준'),
  'the application closes before the notice is announced': (r) =>
    (r.facts.application = { opensAt: null, closesAt: '2025-12-17', methods: [] }),
  'the application closes before it opens': (r) => (r.facts.application.closesAt = '2026-12-13'),
  'a date does not exist': (r) => (r.facts.application.opensAt = '2026-02-30'),
  'a larger household has a lower income limit': (r) =>
    (r.facts.income[0].monthlyLimitKrwByHouseholdSize = { 2: 6452897, 3: 5000000 }),
  'an income limit was left in thousands': (r) =>
    (r.facts.income[0].monthlyLimitKrwByHouseholdSize = { 1: 3432 }),
  'the minimum deposit exceeds the maximum': (r) => (r.facts.costs.depositMinKrw = 200000000),
  'a cost is missing instead of null': (r) => delete r.facts.costs.depositMinKrw,
  'an age is text': (r) => (r.facts.ageRange = { min: '19', max: 39 }),
  'the age range is inverted': (r) => (r.facts.ageRange = { min: 39, max: 19 }),
  'the marriage limit is text': (r) =>
    (r.facts.marriage = { maxYears: '7년', includesEngaged: true, unmarriedRequired: null }),
  'the residence note is not text': (r) => (r.facts.residency = { regions: ['구리시'], note: {} }),
  'a target group is unknown': (r) => r.facts.targetGroups.push('누구나'),
  'the result belongs to another notice': (r) => (r.slug = 'gh-2'),
};
for (const [name, change] of Object.entries(broken))
  test(`rejects a result when ${name}`, () => {
    assert.notDeepEqual(checkHousingDetail(validResult(change), notice).errors, []);
  });

test('reports malformed input as errors instead of throwing', () => {
  for (const value of [
    null,
    [],
    'x',
    { sections: [null] },
    { sections: [{ id: 'overview', blocks: [null] }] },
    validResult((r) => (r.sections[3].blocks[0].items = [null])),
    validResult((r) => (r.facts.income = [null])),
    validResult((r) => (r.facts.assets = [null])),
    validResult((r) => (r.facts.regions = [null])),
    { facts: { income: [null], assets: [null], regions: [null], targetGroups: [null] } },
  ])
    assert.ok(checkHousingDetail(value, notice).errors.length, JSON.stringify(value)?.slice(0, 80));
});

test('a PDF with an unknown page count accepts any positive page', () => {
  const unknown = {
    ...notice,
    documents: notice.documents.map((document) => ({ ...document, pageCount: null })),
  };
  const result = validResult((r) => (r.sections[0].source = { ...source, page: 99 }));
  assert.deepEqual(checkHousingDetail(result, unknown).errors, []);
  result.sections[0].source.page = 0;
  assert.equal(checkHousingDetail(result, unknown).errors.length, 1);
});

test('a likely unit mistake or an omitted marriage field is a warning', () => {
  const check = checkHousingDetail(
    validResult((r) => {
      r.facts.assets[0].totalAssetsKrw = 34_500;
      delete r.facts.marriage.unmarriedRequired;
    }),
    notice,
  );
  assert.deepEqual(check.errors, []);
  assert.equal(check.warnings.length, 2);
});

test('a requirement that could not be settled keeps its fields null', () => {
  const check = checkHousingDetail(
    validResult((r) => {
      r.facts.ageRange = { min: null, max: null };
      r.facts.marriage = { maxYears: null, includesEngaged: null, unmarriedRequired: null };
      r.facts.residency = null;
    }),
    notice,
  );
  assert.deepEqual(check.errors, []);
});

test('a supply type without an income limit has no percent or basis', () => {
  const open = (fields) =>
    checkHousingDetail(
      validResult((r) =>
        r.facts.income.push({
          label: '기준 없음(일반공급)',
          percent: null,
          basis: null,
          monthlyLimitKrwByHouseholdSize: null,
          source,
          ...fields,
        }),
      ),
      notice,
    ).errors;
  assert.deepEqual(open(), []);
  assert.equal(open({ monthlyLimitKrwByHouseholdSize: { 1: 4317797 } }).length, 2);
});

const valid = validResult();

test('locations must be an array', () => {
  const { errors } = checkHousingDetail({ ...valid, locations: undefined }, notice);
  assert.ok(errors.some((e) => e.startsWith('locations')));
});
test('location needs name and an address that starts with a sido', () => {
  const bad = { ...valid, locations: [{ ...location, address: '방배동 1955' }] };
  assert.ok(checkHousingDetail(bad, notice).errors.some((e) => e.includes('locations[0].address')));
  const noName = { ...valid, locations: [{ ...location, name: ' ' }] };
  assert.ok(checkHousingDetail(noName, notice).errors.some((e) => e.includes('locations[0].name')));
});
test('unit numbers are range checked', () => {
  const unit = { ...location.units[0], exclusiveAreaM2: 0 };
  const result = checkHousingDetail(
    { ...valid, locations: [{ ...location, units: [unit] }] },
    notice,
  );
  assert.ok(result.errors.some((e) => e.includes('exclusiveAreaM2')));
});
test('rental location cannot carry a sale price', () => {
  const unit = { ...location.units[0], salePriceKrw: 300000000 };
  const result = checkHousingDetail(
    { ...valid, locations: [{ ...location, units: [unit] }] },
    notice,
  );
  assert.ok(result.errors.some((e) => e.includes('salePriceKrw')));
});
test('warns on unit total, unknown region and duplicate address', () => {
  const other = { ...location, address: '경기도 구리시 인창동 1' };
  const { errors, warnings } = checkHousingDetail(
    {
      ...valid,
      facts: { ...valid.facts, recruitUnits: 99 },
      locations: [location, location, other],
    },
    notice,
  );
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => w.includes('recruitUnits')));
  assert.ok(warnings.some((w) => w.includes('regions')));
  assert.ok(warnings.some((w) => w.includes('중복')));
});
test('a rental with no locations must say why in unresolved', () => {
  const empty = checkHousingDetail({ ...valid, locations: [] }, notice);
  assert.ok(empty.errors.some((e) => e.startsWith('locations')));
  const explained = checkHousingDetail(
    {
      ...valid,
      locations: [],
      unresolved: ['입주자가 직접 집을 구하는 전세임대라 주택 위치가 없어요.'],
    },
    notice,
  );
  assert.deepEqual(explained.errors, []);
});
test('a sale with no locations is rejected even with a reason', () => {
  const sale = {
    ...valid,
    facts: { ...valid.facts, tenure: '분양' },
    locations: [],
    unresolved: ['주소를 찾지 못했어요.'],
  };
  assert.ok(checkHousingDetail(sale, notice).errors.some((e) => e.startsWith('locations')));
});
test('a 전세 unit with an empty monthly rent is only a warning', () => {
  const unit = { ...location.units[0], monthlyRentKrw: null };
  const { errors, warnings } = checkHousingDetail(
    { ...valid, locations: [{ ...location, units: [unit] }] },
    notice,
  );
  assert.equal(valid.facts.tenure, '전세');
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => w.includes('monthlyRentKrw')));
  const monthly = checkHousingDetail(
    {
      ...valid,
      facts: { ...valid.facts, tenure: '월세' },
      locations: [{ ...location, units: [unit] }],
    },
    notice,
  );
  assert.ok(!monthly.warnings.some((w) => w.includes('monthlyRentKrw')));
});

/** 전환 조건이 있는 월세 공고. 보증금 5천만원, 최소 1천만원, 최대 7천만원 */
const convertible = (change = () => {}) =>
  validResult((r) => {
    r.facts.tenure = '월세';
    r.facts.conversion = {
      allowed: true,
      increase: { ratePercent: 6, maxRentShare: 0.6 },
      decrease: { ratePercent: 3.5, maxDepositShare: null },
      stepKrw: 1000000,
      notes: ['전환은 연 1회만 할 수 있어요.'],
      source,
    };
    const unit = { ...location.units[0], minDepositKrw: 10000000, maxDepositKrw: 70000000 };
    r.locations = [{ ...location, units: [unit] }];
    change(r.facts.conversion, unit);
  });

test('accepts conversion terms and deposit limits', () => {
  assert.deepEqual(checkHousingDetail(convertible(), notice).errors, []);
  const noDeposit = convertible((_, unit) => (unit.depositKrw = null));
  assert.deepEqual(checkHousingDetail(noDeposit, notice).errors, []);
  const blocked = convertible((c) =>
    Object.assign(c, { allowed: false, increase: null, decrease: null }),
  );
  assert.deepEqual(checkHousingDetail(blocked, notice).errors, []);
});

test('accepts a smallest increase, or null when the notice has none', () => {
  for (const amount of [5000000, null]) {
    const result = convertible((c) => (c.increase.minAddedKrw = amount));
    assert.deepEqual(checkHousingDetail(result, notice).errors, []);
  }
});

test('accepts a result without conversion terms', () => {
  const result = validResult((r) => (r.facts.conversion = null));
  assert.deepEqual(checkHousingDetail(result, notice).errors, []);
});

const brokenConversion = {
  'the rate is zero': (c) => (c.increase.ratePercent = 0),
  'the rate is over 20': (c) => (c.decrease.ratePercent = 21),
  'the rent share is written as a percent': (c) => (c.increase.maxRentShare = 60),
  'the deposit share is zero': (c) => (c.decrease.maxDepositShare = 0),
  'the step is zero': (c) => (c.stepKrw = 0),
  'the smallest increase is zero': (c) => (c.increase.minAddedKrw = 0),
  'the smallest increase is text': (c) => (c.increase.minAddedKrw = '500만원'),
  'a note is not text': (c) => (c.notes = [1]),
  'the source is missing': (c) => delete c.source,
  'a direction is missing instead of null': (c) => delete c.decrease,
  'a blocked conversion has a rate': (c) => (c.allowed = false),
  'the maximum deposit is below the deposit': (_, unit) => (unit.maxDepositKrw = 40000000),
  'the minimum deposit is above the deposit': (_, unit) => (unit.minDepositKrw = 60000000),
};
for (const [name, change] of Object.entries(brokenConversion))
  test(`rejects conversion terms when ${name}`, () => {
    assert.equal(checkHousingDetail(convertible(change), notice).errors.length, 1);
  });

test('a new result needs a brief but an old one can still be rechecked', () => {
  const old = validResult((result) => delete result.brief);
  assert.match(checkHousingDetail(old, notice).errors.join(), /brief/);
  assert.deepEqual(checkHousingDetail(old, notice, { alreadyPublished: true }).errors, []);
  const empty = validResult((result) => (result.brief = null));
  assert.match(checkHousingDetail(empty, notice).errors.join(), /brief/);
  assert.deepEqual(checkHousingDetail(empty, notice, { alreadyPublished: true }).errors, []);
});

test('a brief that is present is checked even when already published', () => {
  const result = validResult((r) => (r.brief.lead = ''));
  const { errors } = checkHousingDetail(result, notice, { alreadyPublished: true });
  assert.equal(errors.length, 1);
  assert.ok(errors[0].startsWith('brief.lead'));
});

test('a track must point at labels that exist in facts', () => {
  const accepted = validResult((r) => (r.brief.supplyTracks = [track]));
  assert.deepEqual(checkHousingDetail(accepted, notice), { errors: [], warnings: [] });
  const { errors } = checkHousingDetail(
    validResult(({ brief }) => {
      brief.supplyTracks = [{ ...track, incomeLabels: ['100%이하'] }];
    }),
    notice,
  );
  assert.deepEqual(errors, [
    "brief.supplyTracks[0].incomeLabels: '100%이하'가 facts.income의 label에 없어요. 글자까지 그대로 옮겨 주세요.",
  ]);
});

test('a brief source must be a page of the document', () => {
  for (const page of [31, 0, null, { toString: 1 }]) {
    const { errors } = checkHousingDetail(
      validResult((r) => (r.brief.points[0].source = { ...source, page })),
      notice,
    );
    assert.equal(errors.length, 1);
    assert.ok(errors[0].startsWith('brief.points[0].source: '));
  }
});

test('a malformed brief is an error instead of an exception', () => {
  for (const value of [[], 'x', 1])
    for (const options of [undefined, { alreadyPublished: true }]) {
      const result = validResult((r) => (r.brief = value));
      const { errors } = checkHousingDetail(result, notice, options);
      assert.equal(errors.length, 1);
      assert.ok(errors[0].startsWith('brief: '));
    }
});

test('a sentence for readers cannot carry a schema name', () => {
  const text = 'locations의 count를 null로 두었어요.';
  for (const [change, where] of [
    [(r) => (r.summary[1] = text), 'summary[1]'],
    [(r) => (r.unresolved = ['공고문에 없어요.', text]), 'unresolved[1]'],
    [(r) => (r.facts.conversion.notes = [text]), 'facts.conversion.notes[0]'],
    [(r) => (r.facts.residency.note = text), 'facts.residency.note'],
    [(r) => (r.brief.lead = text), 'brief.lead'],
    [(r) => (r.brief.points[1].text = text), 'brief.points[1].text'],
  ]) {
    const result = convertible();
    change(result);
    const advice = where.startsWith('unresolved')
      ? '값을 어디에 넣었는지는 쓰지 말고 공고에서 확인하지 못한 것만 적어 주세요.'
      : '값을 어디에 넣었는지는 쓰지 마세요.';
    assert.deepEqual(checkHousingDetail(result, notice).errors, [
      `${where}: 'locations', 'count', 'null'은 규격에서 쓰는 이름이에요. 신청하려는 사람이 읽는 문장이에요. 쉬운 말로 바꿔 주세요. ${advice}`,
    ]);
    assert.deepEqual(checkHousingDetail(result, notice, { alreadyPublished: true }).errors, []);
  }
});

test('sections may carry any English word', () => {
  const result = validResult((r) => (r.sections[0].blocks[0].items = ['units null']));
  assert.deepEqual(checkHousingDetail(result, notice).errors, []);
});

/** 집마다 분양가를 적은 분양 공고 */
const priced = (salePriceMinKrw, prices) =>
  validResult((r) => {
    const units = prices.map((salePriceKrw) => ({ ...location.units[0], count: 1, salePriceKrw }));
    r.facts.tenure = '분양';
    r.facts.recruitUnits = null;
    Object.assign(r.facts.costs, { salePriceMinKrw, salePriceMaxKrw: 725159000 });
    r.locations = [{ ...location, units }];
  });

test('a minus option price cannot be the lowest sale price', () => {
  // sale-1539: 기본형 최저가 467,620천원, 마이너스옵션 434,758천원
  const result = priced(434758000, [643929000, 467620000]);
  const { errors } = checkHousingDetail(result, notice);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^facts\.costs\.salePriceMinKrw: .*467620000/);
  assert.match(errors[0], /summary나 brief에 같은 금액을 최저가로 적었으면 그 문장도/);
  assert.deepEqual(checkHousingDetail(result, notice, { alreadyPublished: true }).errors, []);
});

test('the lowest sale price is compared only when every home has a price', () => {
  for (const result of [
    priced(467620000, [643929000, 467620000]),
    priced(470000000, [643929000, 467620000]),
    priced(434758000, [467620000, null]),
    priced(null, [467620000]),
    priced(434758000, []),
  ])
    assert.deepEqual(checkHousingDetail(result, notice).errors, []);
});
