import assert from 'node:assert/strict';
import test from 'node:test';

import { assessSupplyTracks } from './assessSupplyTracks.ts';
import { rent21681, rent21693, rent21698, sale1534, sh315316 } from './supplyTracks.fixture.mjs';

const asOf = '2026-12-25';
const now = Date.parse('2026-12-25T12:00:00+09:00');
const source = { documentHash: 'x', page: 1 };

// sale-1539(수원당수 B-3)의 값. 소득표의 첫 칸은 "3인 이하"다.
const amounts = {
  100: { 3: 7533763, 4: 8802202 },
  120: { 3: 9040516, 4: 10562642 },
  130: { 3: 9793892, 4: 11442863 },
  140: { 3: 10547268, 4: 12323083 },
  150: { 3: 11300645, 4: 13203303 },
  200: { 3: 15067526, 4: 17604404 },
};
const tier = (label, percent) => ({
  label,
  percent,
  basis: percent && '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: percent && amounts[percent],
  source,
});
const asset = (label, totalAssetsKrw, carKrw) => ({ label, totalAssetsKrw, carKrw, source });
const NONE = '기준 없음(기관추천·지역균형발전 특별공급, 전용면적 60㎡ 초과 일반공급)';
const PROPERTY =
  '부동산 기준(다자녀·신혼부부·생애최초·노부모부양·신생아 특별공급, 일반공급 전용면적 60㎡ 이하) 부동산 215,500천원 이하';
const stagesOf = (name, stages) =>
  stages.flatMap(([stage, one, dual]) => [
    tier(`${name} ${stage}`, one),
    tier(`${name} ${stage} 맞벌이`, dual),
  ]);
const twoStages = [
  ['우선공급', 120, 130],
  ['추첨공급', 120, 200],
];
const threeStages = [
  ['우선공급', 100, 120],
  ['일반공급', 130, 140],
  ['추첨공급', 130, 200],
];
const incomes = {
  multiChild: stagesOf('다자녀가구 특별공급', twoStages),
  parents: stagesOf('노부모부양 특별공급', twoStages),
  firstHome: stagesOf('생애최초 특별공급', threeStages),
  newlywed: stagesOf('신혼부부 특별공급', threeStages),
  newborn: stagesOf('신생아 특별공급', [
    ['우선공급', 100, 120],
    ['일반공급', 140, 150],
    ['추첨공급', 140, 200],
  ]),
  small: stagesOf('일반공급 전용면적 60㎡ 이하', [
    ['신생아 우선공급', 100, 140],
    ['우선공급(1순위자)', 100, 140],
    ['추첨공급', 100, 200],
  ]),
};
const facts = {
  tenure: '분양',
  regions: [{ sido: '경기도', sigungu: '수원시 권선구' }],
  targetGroups: ['일반', '다자녀', '신혼부부', '예비신혼부부', '한부모가족', '신생아가구', '기타'],
  application: { opensAt: '2026-12-28T10:00', closesAt: '2026-12-30T17:00', methods: ['온라인'] },
  recruitUnits: 394,
  homelessRequired: true,
  subscriptionAccount: { required: true, minPayments: null },
  income: [...Object.values(incomes).flat(), tier(NONE, null)],
  assets: [
    asset(PROPERTY, null, 45_420_000),
    asset('부동산 기준(2023.3.28. 이후 출생 자녀 1명) 부동산 237,050천원 이하', null, 49_960_000),
    asset(NONE, null, null),
  ],
  ageRange: { min: 19, max: null },
  marriage: null,
  residency: null,
  costs: {},
  exclusiveAreaM2: { min: 55, max: 84 },
};
const track = (name, fields = {}) => ({
  name,
  units: 41,
  opensAt: '2026-12-28T10:00',
  closesAt: '2026-12-28T17:00',
  requiresAny: [],
  maxMarriageYears: null,
  subscription: { months: 6, payments: 6 },
  incomeLabels: [NONE],
  assetLabels: [NONE],
  selfChecks: [],
  source,
  ...fields,
});
const special = (name, income, fields) =>
  track(name, {
    incomeLabels: income.map(({ label }) => label),
    assetLabels: [PROPERTY],
    ...fields,
  });
const general = {
  opensAt: '2026-12-29T10:00',
  closesAt: '2026-12-30T17:00',
  subscription: { months: null, payments: null },
  selfChecks: ['신생아 우선공급 단계는 2세 미만 자녀가 있어야 해요'],
};
const newlywedTrack = special('신혼부부 특별공급', incomes.newlywed, {
  requiresAny: ['신혼부부', '예비신혼부부', '6세 이하 자녀', '한부모가족'],
  maxMarriageYears: 7,
  selfChecks: ['한부모가족은 6세 이하 자녀가 있어야 해요'],
});
const newbornTrack = special('신생아 특별공급', incomes.newborn, {
  requiresAny: ['2세 미만 자녀'],
});
const smallTrack = special('일반공급 · 60㎡ 이하', incomes.small, general);
const largeTrack = track('일반공급 · 60㎡ 초과', general);
const tracks = [
  track('기관추천 특별공급', { requiresAny: ['기관 추천'] }),
  track('국가유공자 특별공급', { requiresAny: ['기관 추천'], subscription: null }),
  track('지역균형발전 특별공급', { requiresAny: ['기관 추천'], subscription: null }),
  special('다자녀가구 특별공급', incomes.multiChild, { requiresAny: ['미성년 자녀 2명 이상'] }),
  special('노부모부양 특별공급', incomes.parents, { requiresAny: ['부모 부양'] }),
  special('생애최초 특별공급', incomes.firstHome, {
    subscription: { months: 12, payments: 12 },
    selfChecks: ['세대원 전원이 과거 주택 소유 사실이 없어야 해요', '1인 가구는 신청할 수 없어요'],
  }),
  newlywedTrack,
  newbornTrack,
  smallTrack,
  largeTrack,
];

const couple = (conditions = {}, fields = {}) => ({
  desired_regions: ['경기도|하남시'],
  applicant_residence_province: '경기도',
  applicant_residence_district: '하남시',
  marriage_status: 'married',
  marriage_registered_on: '2023-12-01',
  household_size: 2,
  housing_conditions: {
    applicantBirthYear: 1994,
    partnerBirthYear: 1995,
    householdHomeOwnership: 'not_owned',
    assessedHouseholdIncomeKrw: 6_200_000,
    dualIncome: true,
    totalAssetsKrw: 200_000_000,
    hasVehicle: false,
    children: [],
    pregnant: false,
    lowIncomeEligible: false,
    hasHousingSubscription: true,
    subscriptionPayments: 24,
    ...conditions,
  },
  ...fields,
});
const youth = (conditions = {}) =>
  couple(
    {
      applicantBirthYear: 1997,
      partnerBirthYear: null,
      assessedHouseholdIncomeKrw: 3_200_000,
      dualIncome: null,
      employmentStatus: 'employed',
      ...conditions,
    },
    { marriage_status: 'other', marriage_registered_on: null, household_size: 1 },
  );
const assess = (profile, list = tracks, at = now, notice = facts) =>
  assessSupplyTracks(notice, list, profile, asOf, at);
const one = (item, profile, notice = facts) => assess(profile, [item], now, notice)[0];
const itemOf = ({ items }, key) => items.find((item) => item.key === key);
const verdicts = (results) =>
  Object.fromEntries(results.map(({ track: { name }, verdict }) => [name, verdict]));

test('each track is judged on its own rules and sorted by verdict', () => {
  const results = assess(couple());
  assert.deepEqual(
    results.map(({ track: { name }, verdict }) => [name, verdict]),
    [
      ['신혼부부 특별공급', 'fits'],
      ['일반공급 · 60㎡ 이하', 'fits'],
      ['일반공급 · 60㎡ 초과', 'fits'],
      ['생애최초 특별공급', 'check'],
      ['기관추천 특별공급', 'other'],
      ['국가유공자 특별공급', 'other'],
      ['지역균형발전 특별공급', 'other'],
      ['다자녀가구 특별공급', 'other'],
      ['노부모부양 특별공급', 'other'],
      ['신생아 특별공급', 'other'],
    ],
  );
  const [newlywed, , large] = results;
  assert.deepEqual(itemOf(newlywed, 'income').comparison, { value: 6_200_000, limit: 9_040_516 });
  assert.deepEqual(newlywed.stages, [
    { label: '우선공급', limitKrw: 9_040_516, mine: true },
    { label: '일반공급', limitKrw: 10_547_268, mine: false },
    { label: '추첨공급', limitKrw: 15_067_526, mine: false },
  ]);
  assert.equal(itemOf(newlywed, 'subscription').requirement, '6개월 · 6회 이상');
  // 희망 지역과 달라도, 부동산 기준이 있어도 이 유형의 결과는 달라지지 않는다.
  assert.equal(itemOf(newlywed, 'region'), undefined);
  assert.equal(itemOf(newlywed, 'totalAssets'), undefined);
  assert.equal(itemOf(newlywed, 'car').status, '적합');
  assert.equal(itemOf(newlywed, 'target').status, '적합');
  assert.equal(itemOf(large, 'income'), undefined);
  assert.equal(itemOf(large, 'totalAssets'), undefined);
  assert.deepEqual(large.stages, []);
});

test('income over the first stage falls to the next one', () => {
  const second = one(newlywedTrack, couple({ assessedHouseholdIncomeKrw: 10_000_000 }));
  assert.equal(second.verdict, 'fits');
  assert.deepEqual(
    second.stages.map(({ mine }) => mine),
    [false, true, false],
  );
  assert.equal(itemOf(second, 'income').comparison.limit, 10_547_268);

  const over = one(newlywedTrack, couple({ assessedHouseholdIncomeKrw: 16_000_000 }));
  assert.equal(over.verdict, 'blocked');
  assert.equal(
    over.stages.some(({ mine }) => mine),
    false,
  );
});

test('stages follow the order of the track, not of the income table', () => {
  const reversed = { ...facts, income: facts.income.toReversed() };
  const { stages } = one(newlywedTrack, couple(), reversed);
  assert.deepEqual(
    stages.map(({ label, mine }) => [label, mine]),
    [
      ['우선공급', true],
      ['일반공급', false],
      ['추첨공급', false],
    ],
  );
});

test('percentages in the labels do not change the stages', () => {
  // sale-1534는 이름에 비율까지 적는다.
  const named = incomes.newlywed.map((entry) => ({
    ...entry,
    label: `${entry.label} ${entry.percent}% 이하`,
  }));
  const result = one(
    { ...newlywedTrack, incomeLabels: named.map(({ label }) => label) },
    couple(),
    { ...facts, income: named },
  );
  assert.equal(result.verdict, 'fits');
  assert.deepEqual(result.stages[0], { label: '우선공급', limitKrw: 9_040_516, mine: true });
  assert.equal(itemOf(result, 'income').comparison.limit, 9_040_516);
});

test('a couple whose dual income is unknown gets no invented stage', () => {
  const between = one(
    newlywedTrack,
    couple({ dualIncome: null, assessedHouseholdIncomeKrw: 8_000_000 }),
  );
  assert.deepEqual(
    between.stages.map(({ limitKrw, mine }) => [limitKrw, mine]),
    [
      [null, false],
      [null, false],
      [null, false],
    ],
  );
  // 외벌이여도 일반공급 단계에는 들어 자격은 있다.
  assert.equal(between.verdict, 'fits');
  // 어느 단계인지 모르면 막대도 그리지 않는다.
  const { comparison, requirement, reason } = itemOf(between, 'income');
  assert.deepEqual([comparison, requirement, reason], [undefined, undefined, '소득 기준에 맞아요']);
  const high = one(
    newlywedTrack,
    couple({ dualIncome: null, assessedHouseholdIncomeKrw: 12_000_000 }),
  );
  assert.equal(high.verdict, 'check');
  assert.equal(itemOf(high, 'income').missing, 'dualIncome');
});

test('a stage for newborns or the first rank is never called mine', () => {
  const { verdict, stages } = one(smallTrack, couple());
  assert.equal(verdict, 'fits');
  assert.deepEqual(stages, [
    { label: '신생아 우선공급', limitKrw: null, mine: false },
    { label: '우선공급(1순위자)', limitKrw: 10_547_268, mine: false },
    { label: '추첨공급', limitKrw: 15_067_526, mine: false },
  ]);
});

test('a saved income is not needed to show the limits', () => {
  const result = one(newlywedTrack, couple({ assessedHouseholdIncomeKrw: null }));
  assert.equal(result.verdict, 'check');
  assert.deepEqual(result.stages[0], { label: '우선공급', limitKrw: 9_040_516, mine: false });
});

test('a closed track that was never mine stays with the other tracks', () => {
  const results = assess(couple(), tracks, Date.parse('2026-12-28T18:00:00+09:00'));
  const closed = results.filter(({ verdict }) => verdict === 'closed');
  assert.deepEqual(
    closed.map(({ track: { name } }) => name),
    ['생애최초 특별공급', '신혼부부 특별공급'],
  );
  for (const {
    track: { name },
    isClosed,
  } of results)
    assert.equal(isClosed, name.includes('특별공급'), name);
  assert.equal(results.filter(({ verdict }) => verdict === 'other').length, 6);
});

test('no track is called closed when the dates cannot be trusted', () => {
  const results = assess(couple(), tracks, null);
  assert.equal(
    results.some(({ isClosed }) => isClosed),
    false,
  );
  assert.deepEqual(verdicts(results), verdicts(assess(couple())));
});

test('an unmarried-only notice keeps that rule in every track', () => {
  const singles = {
    ...facts,
    marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: true },
  };
  const single = youth();
  assert.equal(one(largeTrack, single, singles).verdict, 'fits');
  for (const item of [largeTrack, { ...largeTrack, maxMarriageYears: 7 }]) {
    const prospective = one(item, { ...single, marriage_status: 'prospective' }, singles);
    assert.equal(prospective.verdict, 'check');
    assert.equal(itemOf(prospective, 'marriage').status, '확인 필요');
    const married = one(item, couple(), singles);
    assert.equal(married.verdict, 'blocked');
    assert.equal(itemOf(married, 'marriage').reason, '미혼만 신청할 수 있어요');
  }
});

test('children decide the newborn track', () => {
  const baby = (bornOn) => couple({ children: [{ bornOn }] }, { household_size: 3 });
  assert.equal(one(newbornTrack, baby('2025-11')).verdict, 'fits');
  const undated = one(newbornTrack, baby(null));
  assert.equal(undated.verdict, 'check');
  assert.equal(itemOf(undated, 'target').missing, 'children');
  // 혼인 7년이 지나도 6세 이하 자녀가 있으면 신혼부부 유형에 든다.
  const longMarried = { ...baby('2022-01'), marriage_registered_on: '2015-01-01' };
  const result = one(newlywedTrack, longMarried);
  assert.equal(result.verdict, 'fits');
  assert.equal(itemOf(result, 'marriage'), undefined);
});

test('the savings account is judged by payments', () => {
  const few = one(newlywedTrack, couple({ subscriptionPayments: 5 }));
  assert.equal(few.verdict, 'blocked');
  assert.equal(itemOf(few, 'subscription').status, '부적합');
  // 가입 기간만 적은 유형은 납입 횟수로 확인할 수 없다.
  const months = one({ ...newlywedTrack, subscription: { months: 6, payments: null } }, couple());
  assert.equal(months.verdict, 'check');
  assert.equal(itemOf(months, 'subscription').requirement, '6개월 이상');
  assert.equal(
    itemOf(one({ ...newlywedTrack, subscription: null }, couple()), 'subscription'),
    undefined,
  );
});

test('a higher car limit for families with children is not ruled out', () => {
  const car = { hasVehicle: true, vehicleValueKrw: 47_000_000 };
  assert.equal(one(newlywedTrack, couple(car)).verdict, 'blocked');
  const family = couple({ ...car, children: [{ bornOn: '2025-11' }] }, { household_size: 3 });
  assert.equal(one(newlywedTrack, family).verdict, 'check');
});

// soco-6948, soco-6947: 유형 이름에만 청년이라고 적혀 있다.
const socoFacts = {
  ...facts,
  tenure: '월세',
  ageRange: { min: 19, max: 39 },
  income: [
    { ...tier('특별공급 1순위 100% 이하', 100), monthlyLimitKrwByHouseholdSize: { 1: 3813363 } },
    { ...tier('특별공급 2순위 110% 이하', 110), monthlyLimitKrwByHouseholdSize: { 1: 4194699 } },
    { ...tier('특별공급 3순위 120% 이하', 120), monthlyLimitKrwByHouseholdSize: { 1: 4576036 } },
    tier('기준 없음(일반공급)', null),
  ],
  assets: [
    asset('청년', 251_000_000, 45_420_000),
    asset('기준 없음(일반공급)', null, null),
    asset('일반공급 자동차', null, 45_420_000),
  ],
};
const youthSpecial = track('청년 특별공급', {
  subscription: null,
  incomeLabels: socoFacts.income.slice(0, 3).map(({ label }) => label),
  assetLabels: ['청년'],
});
const youthGeneral = track('청년 일반공급', {
  subscription: null,
  incomeLabels: ['기준 없음(일반공급)'],
  assetLabels: ['기준 없음(일반공급)', '일반공급 자동차'],
});

test('a youth track rules out married couples only where it says unmarried', () => {
  for (const item of [youthSpecial, youthGeneral]) {
    assert.equal(one(item, youth(), socoFacts).verdict, 'fits');
    const result = one(item, couple(), socoFacts);
    assert.equal(result.verdict, 'check');
    assert.equal(
      itemOf(result, 'target').reason,
      '기혼자도 신청할 수 있는지 공고문에서 확인해 주세요',
    );
    for (const stated of [
      { requiresAny: ['미혼 청년'] },
      { selfChecks: ['혼인 중이 아니어야 해요'] },
      { selfChecks: ['만 19세 이상 39세 이하 미혼이어야 해요'] },
    ])
      assert.equal(one({ ...item, ...stated }, couple(), socoFacts).verdict, 'other');
    const child = { selfChecks: ['미혼 자녀가 있어야 해요'] };
    assert.equal(one({ ...item, ...child }, couple(), socoFacts).verdict, 'check');
    const older = couple({ applicantBirthYear: 1970, partnerBirthYear: 1971 });
    assert.equal(one(item, older, socoFacts).verdict, 'blocked');
  }
  const second = one(youthSpecial, youth({ assessedHouseholdIncomeKrw: 4_000_000 }), socoFacts);
  assert.deepEqual(second.stages, [
    { label: '1순위', limitKrw: 3_813_363, mine: false },
    { label: '2순위', limitKrw: 4_194_699, mine: true },
    { label: '3순위', limitKrw: 4_576_036, mine: false },
  ]);
});

test('general youth supply only compares the car', () => {
  const car = (vehicleValueKrw) =>
    youth({ hasVehicle: true, vehicleValueKrw, totalAssetsKrw: null });
  const result = one(youthGeneral, car(30_000_000), socoFacts);
  assert.equal(itemOf(result, 'totalAssets'), undefined);
  assert.equal(result.verdict, 'fits');
  // '기준 없음' 구간이 함께 있으면 자동차 기준을 넘어도 부적합이라고 하지 않는다.
  assert.equal(one(youthGeneral, car(50_000_000), socoFacts).verdict, 'check');
});

test('a group named only in the track is never taken as mine', () => {
  const plain = { subscription: null };
  assert.equal(one(track('대학생 계층', plain), couple()).verdict, 'check');
  assert.equal(one(track('대학생 계층', plain), youth()).verdict, 'check');
  assert.equal(
    one(track('대학생 계층', plain), youth({ employmentStatus: 'student' })).verdict,
    'fits',
  );
  assert.equal(one(track('사전청약 당첨자', plain), couple()).verdict, 'other');
  assert.equal(one(track('우선공급(주거약자용)', plain), couple()).verdict, 'check');
  assert.equal(one(track('다자녀가구 특별공급', plain), couple()).verdict, 'check');
  assert.equal(one(track('주거급여수급자 계층', plain), couple()).verdict, 'other');
  const eligible = couple({ lowIncomeEligible: true });
  assert.equal(one(track('주거급여수급자 계층', plain), eligible).verdict, 'check');
});

test('missing labels and missing conditions are left to check', () => {
  assert.equal(
    one(track('일반공급', { incomeLabels: [], assetLabels: [] }), couple()).verdict,
    'check',
  );
  assert.equal(one(largeTrack, couple({ householdHomeOwnership: undefined })).verdict, 'check');
  assert.equal(
    one({ ...largeTrack, selfChecks: ['과천시에 거주해야 해요'] }, couple()).verdict,
    'check',
  );
});

// 게시된 자료 그대로의 값으로 확인한다.
const real = ({ facts: notice, tracks: list }, profile) =>
  verdicts(assess(profile, list, now, notice));
const oneOf = ({ facts: notice, tracks: list }, name, profile) =>
  assess(profile, list, now, notice).find(({ track: { name: other } }) => other === name);
const seoul = {
  applicant_residence_province: '서울특별시',
  applicant_residence_district: '강남구',
};
const suwon = { applicant_residence_province: '경기도', applicant_residence_district: '수원시' };
const gwacheon = { applicant_residence_province: '경기도', applicant_residence_district: '과천시' };
const busan = {
  applicant_residence_province: '부산광역시',
  applicant_residence_district: '해운대구',
};

test('published tracks keep their verdicts for a childless couple', () => {
  assert.deepEqual(real(sale1534, couple()), {
    '신혼부부 특별공급': 'fits',
    일반공급: 'fits',
    '생애최초 특별공급': 'check',
    '사전청약 당첨자': 'other',
    '신생아 특별공급': 'other',
  });
  assert.deepEqual(real(rent21693, couple({}, seoul)), {
    '신혼부부·한부모가족 계층': 'fits',
    '대학생 계층': 'other',
    '청년 계층': 'other',
    '고령자 계층': 'other',
    '주거급여수급자 계층': 'other',
  });
  assert.deepEqual(real(sh315316, couple({}, seoul)), {
    '신혼부부·예비신혼부부·한부모가족': 'fits',
    대학생: 'other',
    청년: 'other',
    고령자: 'other',
    주거급여수급자: 'other',
  });
  assert.deepEqual(real(rent21681, couple({}, gwacheon)), {
    일반공급: 'fits',
    우선공급: 'check',
    '우선공급(주거약자용)': 'check',
    '일반공급(주거약자용)': 'check',
  });
  assert.deepEqual(real(rent21698, couple({}, suwon)), {
    '신혼부부·한부모가족': 'fits',
    '신혼부부·한부모가족(주거약자용)': 'check',
  });
});

test('three people without the birth bonus do not fit the limit for two', () => {
  const three = (conditions) =>
    oneOf(
      rent21698,
      '신혼부부·한부모가족',
      couple({ children: [{ bornOn: '2021-05' }], ...conditions }, { ...suwon, household_size: 3 }),
    ).verdict;
  assert.equal(three({ assessedHouseholdIncomeKrw: 10_400_000 }), 'check');
  assert.equal(three({ assessedHouseholdIncomeKrw: 8_800_000, dualIncome: false }), 'check');
  assert.equal(three({ assessedHouseholdIncomeKrw: 9_800_000 }), 'fits');
});

test('living outside the listed regions is left to check, never blocked', () => {
  for (const [notice, name] of [
    [sale1534, '신혼부부 특별공급'],
    [sale1534, '일반공급'],
    [rent21693, '신혼부부·한부모가족 계층'],
    [rent21681, '일반공급'],
    [rent21698, '신혼부부·한부모가족'],
    [sh315316, '신혼부부·예비신혼부부·한부모가족'],
  ]) {
    const result = oneOf(notice, name, couple({}, busan));
    assert.equal(result.verdict, 'check', name);
    assert.equal(itemOf(result, 'residence').status, '확인 필요');
  }
});

const newlywedTracks = [
  [rent21693, '신혼부부·한부모가족 계층', seoul],
  [rent21681, '일반공급', gwacheon],
  [sale1534, '신혼부부 특별공급', {}],
  [rent21698, '신혼부부·한부모가족', suwon],
  [sh315316, '신혼부부·예비신혼부부·한부모가족', seoul],
];
const marriedLong = (children, home, conditions = {}) =>
  couple(
    { children, ...conditions },
    { ...home, marriage_registered_on: '2017-12-01', household_size: 2 + (children?.length ?? 0) },
  );

test('a young child may open a newlywed track after seven years of marriage', () => {
  const verdictsOf = (...args) =>
    newlywedTracks.map(
      ([notice, name, home]) => oneOf(notice, name, marriedLong(args[0], home, args[1])).verdict,
    );
  // rent-21698과 sh-315316만 신혼부부도 6세 이하 자녀가 있으면 된다고 적었다.
  assert.deepEqual(verdictsOf([{ bornOn: '2020-03' }]), [
    'check',
    'check',
    'check',
    'fits',
    'fits',
  ]);
  assert.deepEqual(verdictsOf([{ bornOn: null }]), Array(5).fill('check'));
  assert.deepEqual(verdictsOf(null), Array(5).fill('check'));
  assert.deepEqual(verdictsOf([{ bornOn: '2018-03' }]), Array(5).fill('other'));
  assert.deepEqual(verdictsOf([]), Array(5).fill('other'));
  assert.equal(verdictsOf([], { pregnant: true }).includes('other'), false);
});

test('a home in the household blocks everyone but youth', () => {
  const owned = { householdHomeOwnership: 'owned' };
  const single = youth(owned);
  const homeless = (name, profile) => itemOf(oneOf(rent21693, name, profile), 'homeless').status;
  assert.equal(oneOf(rent21693, '청년 계층', single).verdict, 'check');
  assert.equal(homeless('청년 계층', single), '확인 필요');
  assert.equal(homeless('대학생 계층', single), '확인 필요');
  // 같은 공고라도 세대 전체를 보는 계층은 그대로 거른다.
  assert.equal(homeless('고령자 계층', single), '부적합');
  assert.equal(oneOf(rent21693, '신혼부부·한부모가족 계층', couple(owned)).verdict, 'blocked');
});

test('a supply type reads whose home it is', () => {
  const owned = (applicantHomeOwnership) => ({
    householdHomeOwnership: 'owned',
    applicantHomeOwnership,
  });
  const verdict = (name, profile) => oneOf(rent21693, name, profile).verdict;
  assert.equal(verdict('청년 계층', youth(owned('owned'))), 'blocked');
  assert.equal(verdict('청년 계층', youth(owned('not_owned'))), 'check');
  assert.equal(
    itemOf(oneOf(rent21693, '고령자 계층', youth(owned('not_owned'))), 'homeless').status,
    '부적합',
  );
  const newlyweds = '신혼부부·한부모가족 계층';
  const engaged = { marriage_status: 'prospective', marriage_registered_on: null };
  assert.equal(verdict(newlyweds, couple(owned('not_owned'), engaged)), 'check');
  assert.equal(verdict(newlyweds, couple(owned('owned'), engaged)), 'blocked');
  assert.equal(verdict(newlyweds, couple(owned('not_owned'))), 'blocked');
});

test('a child does not make a single person a newlywed', () => {
  const parent = { ...youth({ children: [{ bornOn: '2022-03' }] }), ...suwon, household_size: 2 };
  assert.equal(oneOf(rent21698, '신혼부부·한부모가족', parent).verdict, 'check');
});

test('a marriage over the limit is not blocked while a child may count', () => {
  // sh-315160처럼 신혼부부만 받는 공고
  const only = { ...facts, targetGroups: ['신혼부부', '예비신혼부부'] };
  const item = { ...newlywedTrack, requiresAny: ['신혼부부', '예비신혼부부'] };
  const result = one(item, marriedLong([{ bornOn: '2020-03' }]), only);
  assert.equal(result.verdict, 'check');
  assert.equal(itemOf(result, 'marriage').status, '확인 필요');
});

test('a missing account only blocks a sale', () => {
  const none = { hasHousingSubscription: false, subscriptionPayments: null };
  for (const [notice, name, home] of newlywedTracks) {
    const isSale = notice === sale1534;
    const result = oneOf(notice, name, couple(none, home));
    assert.equal(result.verdict, isSale ? 'blocked' : 'check', name);
    assert.equal(itemOf(result, 'subscription').status, isSale ? '부적합' : '확인 필요');
  }
  assert.equal(oneOf(sale1534, '일반공급', couple(none)).verdict, 'blocked');
  assert.equal(oneOf(rent21693, '청년 계층', youth(none)).verdict, 'check');
  // 납입 횟수를 적은 임대는 지금 통장이 있어야 한다.
  const counted = { ...rent21693.tracks[2], subscription: { months: 6, payments: 6 } };
  assert.equal(one(counted, couple(none), rent21693.facts).verdict, 'blocked');
});

const relieved = (profile, list, notice = facts) =>
  verdicts(assessSupplyTracks(notice, list, profile, asOf, now, true));
const baby = (income, dualIncome, children = [{ bornOn: '2026-02' }], fields = {}) =>
  couple(
    { assessedHouseholdIncomeKrw: income, dualIncome, children },
    { household_size: 3, ...fields },
  );
const compared = [newlywedTrack, newbornTrack, smallTrack];

test('sale-1539: 출생 자녀로 올린 한도 안이면 소득만으로 신청할 수 없다고 하지 않는다', () => {
  const names = compared.map(({ name }) => name);
  const expect = (profile, ...expected) =>
    assert.deepEqual(
      names.map((name) => relieved(profile, compared)[name]),
      expected,
    );
  // 외벌이 한도는 신혼부부 130%, 신생아 140%, 일반공급 100%이고 10%p가 오른다.
  expect(baby(8_000_000, false), 'fits', 'fits', 'check');
  expect(baby(10_000_000, false), 'check', 'fits', 'blocked');
  expect(baby(11_000_000, false), 'blocked', 'check', 'blocked');
  // 맞벌이는 200%에서 210%(15,820,902원)로 오른다.
  expect(baby(15_500_000, true), 'check', 'check', 'check');
  expect(baby(15_900_000, true), 'blocked', 'blocked', 'blocked');
  // 2023년 3월 27일 이전에 태어난 자녀가 더 있으면 20%p가 오른다. 4인 120%는 10,562,642원
  const two = [{ bornOn: '2026-02' }, { bornOn: '2020-05' }];
  const family = (income) => baby(income, false, two, { household_size: 4 });
  assert.equal(relieved(family(10_500_000), [smallTrack])[smallTrack.name], 'check');
  assert.equal(relieved(family(10_600_000), [smallTrack])[smallTrack.name], 'blocked');
});

test('자녀가 없는 부부는 그대로이고, 임신 중이면 확인하게 한다', () => {
  const single = { assessedHouseholdIncomeKrw: 10_000_000, dualIncome: false };
  assert.equal(relieved(couple(single), [newlywedTrack])[newlywedTrack.name], 'blocked');
  const pregnant = couple({ ...single, pregnant: true });
  assert.equal(relieved(pregnant, [newlywedTrack])[newlywedTrack.name], 'check');
});

test('바뀐 소득 항목은 이유를 알리고, 완화를 넘기지 않으면 예전 결과 그대로다', () => {
  const profile = baby(10_000_000, false);
  const [result] = assessSupplyTracks(facts, [newlywedTrack], profile, asOf, now, true);
  assert.equal(itemOf(result, 'income').status, '확인 필요');
  assert.equal(
    itemOf(result, 'income').reason,
    '출산 가구는 소득 기준이 올라가요. 공고에서 확인해 주세요',
  );
  assert.equal(one(newlywedTrack, profile).verdict, 'blocked');
  // 다른 조건이 맞지 않으면 소득을 확인해도 신청할 수 없다.
  const owner = baby(10_000_000, false);
  owner.housing_conditions.householdHomeOwnership = 'owned';
  assert.equal(relieved(owner, [newlywedTrack])[newlywedTrack.name], 'blocked');
});

test('sale-1534: 외벌이 800만원과 1,000만원', () => {
  const at = (income) => relieved(baby(income, false), sale1534.tracks, sale1534.facts);
  const pick = (result) => ['신혼부부 특별공급', '일반공급'].map((name) => result[name]);
  assert.deepEqual(pick(at(8_000_000)), ['fits', 'check']);
  assert.deepEqual(pick(at(10_000_000)), ['check', 'blocked']);
});

test('rent-21698: 외벌이 출산 가구는 올린 한도 안이면 확인하고, 맞벌이는 적힌 구간을 쓴다', () => {
  const [track] = rent21698.tracks;
  const at = (...input) => relieved(baby(...input), [track], rent21698.facts)[track.name];
  assert.equal(at(9_000_000, false), 'check');
  assert.equal(at(9_500_000, false), 'check');
  assert.equal(at(9_900_000, false), 'blocked');
  const two = [{ bornOn: '2026-02' }, { bornOn: '2024-06' }];
  assert.equal(at(10_500_000, false, two, { household_size: 4 }), 'check');
  assert.equal(at(9_000_000, false, []), 'blocked');
  assert.equal(at(11_400_000, true), 'check');
  assert.equal(at(11_500_000, true), 'blocked');
});
