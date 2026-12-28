import assert from 'node:assert/strict';
import test from 'node:test';

import {
  singleOlder,
  singleYouth,
  asOf as youthAsOf,
} from '../../household-profiles/lib/testProfiles.fixture.mjs';
import { assessHousingNotice } from './assessHousingNotice.ts';

const asOf = '2026-12-04';
const tier = (label, limits, percent = 100) => ({
  label,
  percent,
  basis: '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: limits,
  source: {},
});
const asset = (label, totalAssetsKrw, carKrw) => ({ label, totalAssetsKrw, carKrw, source: {} });

// LH 2015122300021156, GH apply-01-864 공고문의 값
const lh = {
  tenure: '월세',
  regions: [{ sido: '서울특별시', sigungu: '강동구' }],
  targetGroups: ['신혼부부', '예비신혼부부', '신생아가구', '한부모가족', '기타'],
  application: { opensAt: null, closesAt: null, methods: [] },
  recruitUnits: 83,
  homelessRequired: true,
  subscriptionAccount: { required: false, minPayments: null },
  income: [
    tier('1·2·3·4순위 70% 이하', { 2: 4693016, 3: 5717900, 4: 6161541 }, 70),
    tier(
      '본인과 배우자 모두 소득이 있는 경우 90% 이하',
      { 2: 5866270, 3: 7351586, 4: 7921982 },
      90,
    ),
  ],
  assets: [
    asset('2023. 3. 28. 이후 출산 자녀 없음', 345_000_000, 45_420_000),
    asset('2023. 3. 28. 이후 출산 자녀 2인 이상', 413_000_000, 54_510_000),
  ],
  ageRange: null,
  marriage: { maxYears: 7, includesEngaged: true },
  residency: null,
  costs: {
    depositMinKrw: 3_430_000,
    depositMaxKrw: 33_432_000,
    monthlyRentMinKrw: 239_570,
    monthlyRentMaxKrw: 849_760,
    salePriceMinKrw: null,
    salePriceMaxKrw: null,
  },
  exclusiveAreaM2: { min: 24.89, max: 72.31 },
};
const ghIncome = [
  tier('2023년 3월 28일 이후 출생한 자녀가 없는 가구 70% 이하', { 3: 5717900 }, 70),
  tier('2023년 3월 28일 이후 출생한 자녀가 없는 가구 100% 이하', { 3: 8168429 }),
  tier('2023년 3월 28일 이후 자녀 1명 있는 가구(+10%) 100% 이하', { 3: 8985272 }),
  tier('2023년 3월 28일 이후 자녀 2명 있는 가구(+20%) 100% 이하', { 3: 9802115 }),
];

const empty = {
  desired_regions: [],
  marriage_status: null,
  marriage_registered_on: null,
  household_size: null,
  housing_conditions: null,
};
const couple = (fields, conditions) => ({
  ...empty,
  desired_regions: ['서울특별시|강동구'],
  marriage_status: 'married',
  marriage_registered_on: '2024-05-01',
  household_size: 3,
  ...fields,
  housing_conditions: {
    householdHomeOwnership: 'not_owned',
    assessedHouseholdIncomeKrw: 5_000_000,
    dualIncome: false,
    totalAssetsKrw: 100_000_000,
    hasVehicle: false,
    pregnant: false,
    ...conditions,
  },
});
const item = (key, facts, profile) =>
  assessHousingNotice({ ...lh, ...facts }, profile, asOf).items.find((entry) => entry.key === key);
const status = (...args) => item(...args)?.status;
const overall = (facts, profile) => assessHousingNotice({ ...lh, ...facts }, profile, asOf).status;

test('a notice without details or a household without answers is never ineligible', () => {
  assert.deepEqual(assessHousingNotice(null, couple(), asOf), { status: '확인 필요', items: [] });
  const strict = {
    ...lh,
    ageRange: { min: 19, max: 39 },
    marriage: { maxYears: 7, includesEngaged: false, unmarriedRequired: true },
    targetGroups: ['신혼부부', '다자녀', '고령자', '청년', '수급자·차상위', '신생아가구'],
    subscriptionAccount: { required: true, minPayments: 6 },
  };
  for (const facts of [lh, strict, { ...strict, tenure: '분양' }]) {
    const result = assessHousingNotice(facts, empty, asOf);
    assert.equal(result.status, '확인 필요');
    assert.ok(result.items.every((entry) => entry.status !== '부적합'));
  }
});

test('unsettled facts are never a reason to reject', () => {
  const unsettled = {
    ...lh,
    regions: [{ sido: '서울특별시', sigungu: null }],
    targetGroups: [],
    homelessRequired: null,
    subscriptionAccount: { required: null, minPayments: null },
    income: [tier('기준', null)],
    assets: [asset('기준', null, null)],
    ageRange: { min: null, max: null },
    marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: null },
    costs: Object.fromEntries(Object.keys(lh.costs).map((key) => [key, null])),
  };
  const profile = couple({}, { applicantBirthYear: 1950, totalAssetsKrw: 9e9 });
  const { items } = assessHousingNotice(unsettled, profile, asOf);
  // 집이 없으면 무주택 기준이 어떻든 맞는다.
  const open = items.filter(({ key }) => key !== 'homeless');
  assert.deepEqual([...new Set(open.map((entry) => entry.status))], ['확인 필요']);
  assert.equal(status('income', { income: [] }, profile), '확인 필요');
});

test('the overall status is the worst item', () => {
  assert.equal(assessHousingNotice(lh, couple(), asOf).status, '적합');
  assert.equal(
    assessHousingNotice(lh, couple({}, { totalAssetsKrw: null }), asOf).status,
    '확인 필요',
  );
  assert.equal(
    assessHousingNotice(
      lh,
      couple({}, { totalAssetsKrw: null, householdHomeOwnership: 'owned' }),
      asOf,
    ).status,
    '부적합',
  );
});

test('region compares districts and leaves an unknown district open', () => {
  assert.equal(status('region', {}, couple()), '적합');
  assert.equal(
    status('region', { regions: [{ sido: '서울특별시', sigungu: null }] }, couple()),
    '확인 필요',
  );
  assert.equal(status('region', {}, couple({ desired_regions: ['경기도'] })), '부적합');
});

test('home ownership is judged on the whole household', () => {
  const owner = (householdHomeOwnership) =>
    status('homeless', {}, couple({}, { householdHomeOwnership }));
  assert.equal(owner('owned'), '부적합');
  assert.equal(owner('not_owned'), '적합');
  assert.equal(owner('unknown'), '확인 필요');
  assert.equal(owner(undefined), '확인 필요');
  assert.equal(status('homeless', { homelessRequired: false }, couple()), undefined);
});

test('LH income depends on whether both spouses earn', () => {
  const income = (dualIncome) =>
    status('income', {}, couple({}, { assessedHouseholdIncomeKrw: 6_500_000, dualIncome }));
  assert.equal(income(true), '적합');
  assert.equal(income(false), '부적합');
  assert.equal(income(undefined), '확인 필요');
});

test('GH income above the tier without children stays open until every tier is exceeded', () => {
  const income = (value, conditions) =>
    status(
      'income',
      { income: ghIncome },
      couple({}, { assessedHouseholdIncomeKrw: value, ...conditions }),
    );
  assert.equal(income(5_000_000), '적합');
  assert.equal(income(9_000_000), '확인 필요');
  assert.equal(income(10_000_000), '부적합');
});

test('income needs a saved amount and a listed household size', () => {
  const income = { assessedHouseholdIncomeKrw: 1e7, dualIncome: true };
  assert.equal(status('income', {}, couple({}, income)), '부적합');
  assert.equal(
    status('income', {}, couple({}, { ...income, assessedHouseholdIncomeKrw: undefined })),
    '확인 필요',
  );
  assert.equal(status('income', {}, couple({ household_size: 9 }, income)), '확인 필요');
});

test('a pregnancy or a welfare status keeps an exceeded limit open', () => {
  const over = { assessedHouseholdIncomeKrw: 6_000_000 };
  assert.equal(status('income', {}, couple({}, over)), '부적합');
  assert.equal(status('income', {}, couple({}, { ...over, pregnant: true })), '확인 필요');
  assert.equal(status('income', {}, couple({}, { ...over, lowIncomeEligible: true })), '확인 필요');
  const exempt = couple({}, { totalAssetsKrw: 9e8, lowIncomeEligible: true });
  assert.equal(status('totalAssets', {}, exempt), '확인 필요');
  assert.equal(overall({}, exempt), '확인 필요');
  for (const key of ['totalAssets', 'car'])
    assert.equal(item(key, {}, exempt).comparison, undefined);
});

test('assets are judged on both total and car across the tiers', () => {
  const assets = (conditions) => {
    const profile = couple({}, conditions);
    return [status('totalAssets', {}, profile), status('car', {}, profile), overall({}, profile)];
  };
  assert.deepEqual(assets({}), ['적합', '적합', '적합']);
  assert.deepEqual(assets({ totalAssetsKrw: 400_000_000 }), ['확인 필요', '적합', '확인 필요']);
  assert.deepEqual(assets({ totalAssetsKrw: 420_000_000 }), ['부적합', '적합', '부적합']);
  assert.deepEqual(assets({ hasVehicle: true, vehicleValueKrw: 60_000_000 }), [
    '적합',
    '부적합',
    '부적합',
  ]);
  assert.deepEqual(assets({ hasVehicle: true }), ['적합', '확인 필요', '확인 필요']);
});

test('age from a birth year stays open when the birthday decides', () => {
  const age = (applicantBirthYear, partnerBirthYear, fields) =>
    status(
      'age',
      { ageRange: { min: 19, max: 39 } },
      couple(fields, { applicantBirthYear, partnerBirthYear }),
    );
  assert.equal(age(1987, 1970), '적합');
  assert.equal(age(1986, 1970), '확인 필요');
  assert.equal(age(1970, 1970), '부적합');
  assert.equal(age(1970, undefined), '확인 필요');
  assert.equal(age(1970, undefined, { marriage_status: 'other' }), '부적합');
  assert.equal(status('age', {}, couple()), undefined);
});

test('an exceeded marriage period rejects only notices for newlyweds alone', () => {
  const old = couple({ marriage_registered_on: '2018-12-03' }, { children: [] });
  const only = { targetGroups: ['신혼부부', '예비신혼부부'] };
  assert.equal(assessHousingNotice({ ...lh, ...only }, old, asOf).status, '부적합');
  assert.equal(status('marriage', only, old), '부적합');
  assert.equal(status('marriage', {}, old), '확인 필요');
  assert.notEqual(assessHousingNotice(lh, old, asOf).status, '부적합');
  assert.equal(status('marriage', only, couple({ marriage_registered_on: '2019-12-04' })), '적합');
});

test('marriage requirements for engaged couples and unmarried applicants', () => {
  const engaged = couple({ marriage_status: 'prospective', marriage_registered_on: null });
  assert.equal(status('marriage', {}, engaged), '적합');
  assert.equal(
    status('marriage', { marriage: { maxYears: 7, includesEngaged: false } }, engaged),
    '확인 필요',
  );
  const unmarried = {
    marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: true },
  };
  assert.equal(status('marriage', unmarried, couple()), '부적합');
  assert.equal(status('marriage', unmarried, engaged), '확인 필요');
  assert.equal(status('marriage', unmarried, couple({ marriage_status: 'other' })), '적합');
  assert.equal(status('marriage', { marriage: null }, couple()), undefined);
});

test('targets match any group the household can be recognized in', () => {
  const target = (targetGroups, fields, conditions, facts) =>
    status('target', { targetGroups, ...facts }, couple(fields, conditions));
  const nineYears = { marriage_registered_on: '2017-12-01' };
  assert.equal(target(['일반'], nineYears), '적합');
  assert.equal(target(['신혼부부']), '적합');
  assert.equal(target(['대학생', '자립준비청년']), '확인 필요');
  assert.equal(
    target(
      ['청년', '신혼부부'],
      nineYears,
      { applicantBirthYear: 1981, partnerBirthYear: 1981, children: [] },
      { ageRange: { min: 19, max: 39 } },
    ),
    '부적합',
  );
  assert.equal(target(['청년'], {}, { applicantBirthYear: 1995 }), '확인 필요');
  assert.equal(
    target(['청년'], { marriage_status: 'other' }, { applicantBirthYear: 1995 }),
    '적합',
  );
  assert.equal(target(['예비신혼부부'], { marriage_status: 'prospective' }), '적합');
  assert.equal(target(['신혼부부', '기타'], nineYears), '확인 필요');
  assert.equal(
    target(['고령자'], { marriage_status: 'other' }, { applicantBirthYear: 1960 }),
    '적합',
  );
  assert.equal(target(['한부모가족']), '확인 필요');
  assert.equal(target(['수급자·차상위'], {}, { lowIncomeEligible: true }), '적합');
  assert.equal(target(['수급자·차상위'], {}, { lowIncomeEligible: false }), '부적합');
  assert.equal(target(['수급자·차상위'], {}, { lowIncomeEligible: null }), '확인 필요');
});

test('a target is never rejected by a standard the notice does not state', () => {
  const target = (targetGroups, facts, fields, conditions) =>
    status('target', { targetGroups, ...facts }, couple(fields, conditions));
  const nineYears = { marriage_registered_on: '2017-12-01' };
  const born = (year) => ({ applicantBirthYear: year, partnerBirthYear: year });
  const openYears = { maxYears: null, includesEngaged: null, unmarriedRequired: null };
  assert.equal(target(['신혼부부'], { marriage: openYears }, nineYears), '확인 필요');
  assert.equal(target(['신혼부부'], { marriage: null }, nineYears), '확인 필요');
  assert.equal(target(['신혼부부'], {}, nineYears, { children: [] }), '부적합');
  assert.equal(target(['청년'], { ageRange: null }, {}, born(1980)), '확인 필요');
  assert.equal(target(['고령자'], { ageRange: null }, {}, born(1965)), '확인 필요');
  const single = { marriage_status: 'other' };
  const until45 = { ageRange: { min: 19, max: 45 } };
  assert.equal(target(['청년'], until45, single, { applicantBirthYear: 1984 }), '적합');
  assert.equal(target(['청년'], until45, single, { applicantBirthYear: 1970 }), '부적합');
});

test('a supply type without an income or asset limit keeps the notice open', () => {
  const rich = couple({}, { assessedHouseholdIncomeKrw: 12_000_000, totalAssetsKrw: 9e8 });
  const income = [tier('신혼부부 특별공급 130% 이하', { 3: 7_000_000 }, 130)];
  const open = { ...tier('기준 없음(일반공급)', null, null), basis: null };
  assert.equal(status('income', { income }, rich), '부적합');
  const partly = { ...open, label: '기준 없음(전용 60㎡ 초과 일반공급)' };
  assert.equal(status('income', { income: [...income, partly] }, rich), '확인 필요');
  assert.equal(status('income', { income: [...income, open] }, rich), '적합');
  const assets = [...lh.assets, asset('기준 없음(일반공급)', null, null)];
  assert.equal(status('totalAssets', { assets }, rich), '확인 필요');
  assert.equal(status('car', { assets }, rich), '확인 필요');
  assert.equal(overall({ assets }, couple({}, { totalAssetsKrw: 9e8 })), '확인 필요');
});

test('targets read children', () => {
  const child = (bornOn) => ({ bornOn });
  const target = (group, children, pregnant = false) =>
    status('target', { targetGroups: [group] }, couple({}, { children, pregnant }));
  assert.equal(target('신생아가구', [child('2025-02-01')]), '적합');
  assert.equal(target('신생아가구', [child('2024-12')]), '확인 필요');
  assert.equal(target('신생아가구', [child('2020-01-01')]), '부적합');
  assert.equal(target('신생아가구', [], true), '적합');
  assert.equal(target('신생아가구', undefined), '확인 필요');
  const three = [child('2015-01-01'), child('2017-01-01'), child('2020-01-01')];
  assert.equal(target('다자녀', three), '적합');
  assert.equal(target('다자녀', three.slice(1)), '확인 필요');
  assert.equal(target('다자녀', three.slice(2)), '부적합');
});

test('a required subscription account checks the number of payments', () => {
  const subscription = (conditions, required = true, minPayments = 6) =>
    status(
      'subscription',
      { subscriptionAccount: { required, minPayments } },
      couple({}, conditions),
    );
  const joined = (subscriptionPayments) => ({ hasHousingSubscription: true, subscriptionPayments });
  assert.equal(subscription(joined(6)), '적합');
  assert.equal(subscription(joined(5)), '부적합');
  assert.equal(subscription(joined(undefined)), '확인 필요');
  assert.equal(subscription({ hasHousingSubscription: false }), '부적합');
  assert.equal(subscription(joined(5), null), '확인 필요');
  assert.equal(subscription(joined(5), false), undefined);
});

test('reasons name the value that was compared', () => {
  assert.equal(item('income', {}, couple()).reason, '3인 기준 월 571만 7,900원 이하');
  const reason = (years) =>
    item('age', { ageRange: { min: 19, max: 39 } }, couple({}, years)).reason;
  assert.match(reason({ applicantBirthYear: 1970 }), /^태어난 해를 모두 저장하지 않았어요/);
  assert.match(reason({ applicantBirthYear: 1986, partnerBirthYear: 1986 }), /^생일에 따라/);
});

test('an exemption for welfare households is not a tier for everyone', () => {
  const label = '기준 없음(수급자·지원대상 한부모가족·차상위계층, 예비신혼부부 제외)';
  const facts = {
    income: [...lh.income, { ...tier(label, null, null), basis: null }],
    assets: [...lh.assets, asset(label, null, null)],
  };
  const over = { assessedHouseholdIncomeKrw: 6_000_000, totalAssetsKrw: 9e8 };
  assert.equal(status('income', facts, couple()), '적합');
  assert.equal(status('totalAssets', facts, couple()), '적합');
  assert.equal(overall(facts, couple()), '적합');
  assert.equal(status('income', facts, couple({}, over)), '부적합');
  assert.equal(status('totalAssets', facts, couple({}, over)), '부적합');
  assert.equal(overall(facts, couple({}, over)), '부적합');
  const recipient = couple({}, { ...over, lowIncomeEligible: true });
  assert.equal(status('income', facts, recipient), '확인 필요');
  assert.equal(status('totalAssets', facts, recipient), '확인 필요');
  assert.equal(overall(facts, recipient), '확인 필요');
});

test('saved youth answers decide student and youth targets without guessing', () => {
  const target = (targetGroups, profile, facts = {}) =>
    assessHousingNotice(
      { ...lh, targetGroups, ...facts },
      { ...empty, ...profile },
      youthAsOf,
    ).items.find((entry) => entry.key === 'target')?.status;
  const student = {
    ...singleYouth,
    housing_conditions: { ...singleYouth.housing_conditions, employmentStatus: 'student' },
  };
  assert.equal(target(['대학생'], student), '적합');
  assert.equal(target(['대학생'], singleYouth), '확인 필요');
  assert.equal(target(['청년'], singleYouth, { ageRange: { min: 19, max: 39 } }), '적합');
  assert.equal(target(['청년'], singleOlder, { ageRange: { min: 19, max: 39 } }), '부적합');
  assert.equal(target(['신혼부부'], singleYouth), '부적합');
});

test('a stale partner birth year never counts for a single user', () => {
  const stale = {
    ...singleOlder,
    housing_conditions: { ...singleOlder.housing_conditions, partnerBirthYear: 1998 },
  };
  const { items } = assessHousingNotice(
    { ...lh, targetGroups: ['청년'], ageRange: { min: 19, max: 39 } },
    { ...empty, ...stale },
    youthAsOf,
  );
  assert.equal(items.find((entry) => entry.key === 'target')?.status, '부적합');
});

test('a notice without details is judged on its catalog region', () => {
  const dobong = { ...empty, desired_regions: ['서울특별시|도봉구'] };
  const gimpo = assessHousingNotice(null, dobong, asOf, ['경기도 김포시']);
  assert.equal(gimpo.status, '부적합');
  assert.deepEqual(
    gimpo.items.map(({ key, status }) => [key, status]),
    [['region', '부적합']],
  );
  // 지역이 맞거나 세부 지역을 모르면 상세가 정리될 때까지 확인 필요로 둔다
  for (const regions of [['서울특별시 도봉구'], ['서울특별시'], []]) {
    assert.deepEqual(assessHousingNotice(null, dobong, asOf, regions), {
      status: '확인 필요',
      items: [],
    });
  }
  assert.deepEqual(assessHousingNotice(null, empty, asOf, ['경기도 김포시']), {
    status: '확인 필요',
    items: [],
  });
});

test('assets split into two rows but are judged together', () => {
  const rows = (conditions) =>
    assessHousingNotice(lh, couple({}, conditions), asOf).items.filter(({ key }) =>
      ['totalAssets', 'car'].includes(key),
    );
  const [total, car] = rows({ totalAssetsKrw: 210_000_000, hasVehicle: null });
  assert.equal(total.status, '적합');
  assert.deepEqual(total.comparison, { value: 210_000_000, limit: 345_000_000 });
  assert.equal(car.status, '확인 필요');
  assert.equal(car.missing, 'hasVehicle');
  assert.equal(car.comparison, undefined);
  assert.equal(rows({ totalAssetsKrw: 400_000_000 })[0].comparison, undefined);
});

test('asset rows show the requirement, my value and what is missing', () => {
  const pick = (key, conditions) => {
    const { requirement, mine, comparison, missing } = item(key, {}, couple({}, conditions));
    return { requirement, mine, comparison, missing };
  };
  assert.deepEqual(pick('totalAssets', { totalAssetsKrw: 210_000_000 }), {
    requirement: '3억 4,500만원 이하',
    mine: '2억 1,000만원',
    comparison: { value: 210_000_000, limit: 345_000_000 },
    missing: undefined,
  });
  assert.deepEqual(pick('totalAssets', { totalAssetsKrw: 420_000_000 }), {
    requirement: '4억 1,300만원 이하',
    mine: '4억 2,000만원',
    comparison: { value: 420_000_000, limit: 413_000_000 },
    missing: undefined,
  });
  assert.deepEqual(pick('totalAssets', { totalAssetsKrw: null }), {
    requirement: '최대 4억 1,300만원',
    mine: undefined,
    comparison: undefined,
    missing: 'totalAssetsKrw',
  });
  assert.deepEqual(pick('car', {}), {
    requirement: '4,542만원 이하',
    mine: '차 없음',
    comparison: { value: 0, limit: 45_420_000 },
    missing: undefined,
  });
  assert.equal(pick('car', { hasVehicle: true }).missing, 'vehicleValueKrw');
});

test('exceeding a different limit in every tier is still a rejection', () => {
  const assets = [
    asset('자녀 없음', 300_000_000, 50_000_000),
    asset('자녀 있음', 400_000_000, 30_000_000),
  ];
  const conditions = { totalAssetsKrw: 350_000_000, hasVehicle: true, vehicleValueKrw: 40_000_000 };
  const { status: result, items } = assessHousingNotice(
    { ...lh, assets },
    couple({}, conditions),
    asOf,
  );
  const total = items.find(({ key }) => key === 'totalAssets');
  assert.equal(result, '부적합');
  assert.equal(total.status, '부적합');
  assert.equal(total.comparison, undefined);
  const recipient = couple({}, { ...conditions, lowIncomeEligible: true });
  assert.equal(overall({ assets }, recipient), '확인 필요');
});

test('an exemption keeps the row that fits but removes both comparisons', () => {
  const recipient = couple(
    {},
    { hasVehicle: true, vehicleValueKrw: 60_000_000, lowIncomeEligible: true },
  );
  const [total, car] = ['totalAssets', 'car'].map((key) => item(key, {}, recipient));
  assert.deepEqual([total.status, total.comparison], ['적합', undefined]);
  assert.deepEqual([car.status, car.comparison], ['확인 필요', undefined]);
});

test('the asset tiers of other groups are left out once the group is certain', () => {
  // sh-315316
  const assets = [
    asset('대학생', 108_000_000, null),
    asset('청년', 251_000_000, 45_420_000),
    asset('신혼부부·고령자', 345_000_000, 45_420_000),
  ];
  const mine = { totalAssetsKrw: 300_000_000, hasVehicle: false };
  const total = (profile) => item('totalAssets', { assets }, profile).status;
  assert.equal(total(couple({}, mine)), '적합');
  assert.equal(total(couple({ marriage_registered_on: null }, mine)), '확인 필요');
  const engaged = { marriage_status: 'prospective', marriage_registered_on: null };
  assert.equal(total(couple(engaged, mine)), '적합');
  assert.equal(
    item('totalAssets', { assets }, couple(engaged, mine)).comparison.limit,
    345_000_000,
  );
  // 배우자가 65세 이상이거나 올해 65세가 되면 고령자일 수도 있다
  assert.equal(total(couple({}, { ...mine, partnerBirthYear: 1990 })), '적합');
  assert.equal(total(couple({}, { ...mine, partnerBirthYear: 1961 })), '확인 필요');
  assert.equal(total(couple({}, { ...mine, partnerBirthYear: 1950 })), '확인 필요');

  const single = (conditions) =>
    couple({ marriage_status: 'other' }, { ...mine, children: [], ...conditions });
  const worker = { applicantBirthYear: 1996, employmentStatus: 'employed' };
  const youth = { ...worker, totalAssetsKrw: 200_000_000 };
  assert.equal(total(single(youth)), '적합');
  assert.equal(total(single({ ...youth, employmentStatus: null })), '확인 필요');
  assert.equal(total(single({ ...youth, children: null })), '확인 필요');
  assert.equal(total(single({ ...youth, pregnant: true })), '확인 필요');
  assert.equal(total(single({ applicantBirthYear: 1950 })), '적합');

  // 대학생 구간에는 자동차 기준이 적혀 있지 않다. 다른 구간에 있으면 기준이 없다고 보지 않는다
  const student = single({
    applicantBirthYear: 1980,
    employmentStatus: 'student',
    totalAssetsKrw: 100_000_000,
  });
  const car = item('car', { assets }, student);
  assert.deepEqual(item('totalAssets', { assets }, student).comparison, {
    value: 100_000_000,
    limit: 108_000_000,
  });
  assert.deepEqual([car.status, car.missing], ['확인 필요', undefined]);
});

test('a student who may also apply as a young adult keeps every asset tier', () => {
  // sh-315316
  const assets = [
    asset('대학생', 108_000_000, null),
    asset('청년', 251_000_000, 45_420_000),
    asset('신혼부부·고령자', 345_000_000, 45_420_000),
  ];
  const total = (applicantBirthYear) =>
    item(
      'totalAssets',
      { assets },
      couple(
        { marriage_status: 'other', household_size: 1 },
        {
          applicantBirthYear,
          employmentStatus: 'student',
          children: [],
          totalAssetsKrw: 200_000_000,
        },
      ),
    );
  assert.equal(total(2001).status, '확인 필요');
  assert.equal(total(2001).comparison, undefined);
  // 생일에 따라 19세나 39세를 넘거나, 태어난 해를 모르면 청년일 수도 있다
  for (const year of [2007, 1986, null]) assert.equal(total(year).status, '확인 필요');
  for (const year of [2008, 1985]) {
    assert.equal(total(year).status, '부적합');
    assert.deepEqual(total(year).comparison, { value: 200_000_000, limit: 108_000_000 });
  }
});

test('the age range of a notice does not make a young person a senior', () => {
  const assets = [asset('청년', 251_000_000, null), asset('고령자', 345_000_000, null)];
  const youth = couple(
    { marriage_status: 'other' },
    {
      applicantBirthYear: 1996,
      employmentStatus: 'employed',
      children: [],
      totalAssetsKrw: 251_000_000,
    },
  );
  const { comparison } = item('totalAssets', { assets, ageRange: { min: 19, max: 39 } }, youth);
  assert.equal(comparison.limit, 251_000_000);
  const senior = couple({ marriage_status: 'other' }, { applicantBirthYear: 1950 });
  const old = item('totalAssets', { assets, ageRange: { min: 65, max: null } }, senior);
  assert.equal(old.comparison.limit, 345_000_000);
});

test('no tier for my group leaves every tier in place', () => {
  const assets = [asset('대학생', 108_000_000, null), asset('청년', 251_000_000, null)];
  const mine = couple({}, { totalAssetsKrw: 200_000_000 });
  assert.equal(status('totalAssets', { assets }, mine), '확인 필요');
});

test('a notice without income and asset requirements has no such rows', () => {
  const label = '기준 없음(일반공급)';
  const open = { ...tier(label, null, null), basis: null };
  const none = { income: [open], assets: [asset(label, null, null)] };
  const { status: result, items } = assessHousingNotice({ ...lh, ...none }, couple(), asOf);
  assert.equal(result, '적합');
  assert.ok(items.every(({ key }) => !['income', 'totalAssets', 'car'].includes(key)));
  // 수급자만 면제되는 이름이면 모두에게 요건이 없는 것이 아니다
  const welfare = '기준 없음(수급자·차상위계층)';
  const exempt = {
    income: [open, { ...open, label: welfare }],
    assets: [asset(label, null, null), asset(welfare, null, null)],
  };
  assert.equal(status('income', exempt, couple()), '확인 필요');
  assert.equal(status('totalAssets', exempt, couple()), '확인 필요');
  assert.equal(status('totalAssets', { assets: [] }, couple()), '확인 필요');
});

test('a missing car limit drops the row, a missing total limit does not', () => {
  const noCar = { assets: [asset('일반', 345_000_000, null)] };
  assert.equal(item('car', noCar, couple({}, { hasVehicle: null })), undefined);
  assert.equal(overall(noCar, couple({}, { hasVehicle: null })), '적합');
  const noTotal = { assets: [asset('부동산 기준', null, 45_420_000)] };
  const total = item('totalAssets', noTotal, couple({}, { totalAssetsKrw: null }));
  assert.deepEqual([total.status, total.missing], ['확인 필요', undefined]);
  assert.equal(status('car', noTotal, couple()), '적합');
  // 한도가 일부 구간에만 있으면 넘어도 단정하지 않는다
  const partial = { assets: [asset('가', 100_000_000, 1), asset('나', null, 1)] };
  const unsettled = item('totalAssets', partial, couple({}, { totalAssetsKrw: 9e8 }));
  assert.deepEqual([unsettled.status, unsettled.requirement], ['확인 필요', undefined]);
});

test('income is compared with the tier that applies to the household', () => {
  const income = [
    tier('신혼부부 우선공급', { 2: 5_866_270 }),
    tier('신혼부부 우선공급 맞벌이', { 2: 7_039_524 }, 120),
    tier('신혼부부 일반공급', { 2: 7_626_151 }, 130),
    tier('신혼부부 일반공급 맞벌이', { 2: 12_319_167 }, 210),
  ];
  const row = (value, conditions, tiers = income) =>
    item(
      'income',
      { income: tiers },
      couple({ household_size: 2 }, { assessedHouseholdIncomeKrw: value, ...conditions }),
    );
  const single = row(6_200_000, { dualIncome: false });
  assert.equal(single.status, '적합');
  assert.deepEqual(single.comparison, { value: 6_200_000, limit: 7_626_151 });
  assert.deepEqual([single.requirement, single.mine], ['월 762만원 이하', '월 620만원']);
  const dual = row(8_000_000, { dualIncome: true });
  assert.deepEqual(dual.comparison, { value: 8_000_000, limit: 12_319_167 });
  assert.equal(dual.requirement, '맞벌이 2인 월 1,231만원 이하');
  // 맞벌이 구간만 맞벌이에 적용한다
  assert.equal(row(6_200_000, { dualIncome: true }).comparison.limit, 7_039_524);

  const over = row(13_000_000, { dualIncome: true });
  assert.equal(over.status, '부적합');
  assert.deepEqual(over.comparison, { value: 13_000_000, limit: 12_319_167 });

  const open = row(8_000_000, { dualIncome: null });
  assert.equal(open.status, '확인 필요');
  assert.equal(open.comparison, undefined);
  assert.equal(open.requirement, '최대 월 1,231만원');
});

test('income met only because every tier is met has no comparison', () => {
  const row = item('income', { income: ghIncome }, couple());
  assert.equal(row.status, '적합');
  assert.equal(row.comparison, undefined);
  assert.equal(row.requirement, '최대 월 980만원');
  // 맞벌이여도 자녀 구간이 내 구간인지는 모른다
  const children = [tier('맞벌이 자녀 2명 이상', { 3: 9_000_000 })];
  const dual = item('income', { income: children }, couple({}, { dualIncome: true }));
  assert.equal(dual.comparison, undefined);
});

test('income names the answer that is missing', () => {
  const missing = (fields, conditions) => item('income', {}, couple(fields, conditions)).missing;
  assert.equal(missing({}, { assessedHouseholdIncomeKrw: null }), 'assessedHouseholdIncomeKrw');
  assert.equal(missing({ household_size: null }), 'household_size');
  assert.equal(missing({ household_size: 9 }), undefined);
  // 소득을 보지 않는 유형이 섞여 있으면 최대 금액을 말할 수 없다
  const open = { ...tier('기준 없음(일반공급)', null, null), basis: null };
  const row = item(
    'income',
    { income: [...lh.income, open] },
    couple({}, { assessedHouseholdIncomeKrw: null }),
  );
  assert.equal(row.requirement, undefined);
});

test('income by floor area is judged for each area', () => {
  // 미리내집. 2인 100%는 5,866,270원
  const at = (percent) => ({ 2: Math.floor((5_866_270 * percent) / 100) });
  const income = [
    tier('전용 60㎡ 이하 120% 이하', at(120), 120),
    tier('전용 60㎡ 이하 맞벌이 180% 이하', at(180), 180),
    tier('전용 60㎡ 초과 150% 이하', at(150), 150),
    tier('전용 60㎡ 초과 맞벌이 200% 이하', at(200), 200),
  ];
  const row = (value, conditions, tiers = income) =>
    item(
      'income',
      { income: tiers },
      couple(
        { household_size: 2 },
        { assessedHouseholdIncomeKrw: value, dualIncome: true, ...conditions },
      ),
    );
  const both = row(6_200_000);
  assert.equal(both.status, '적합');
  assert.equal(both.reason, '모든 면적의 소득 기준에 맞아요');
  assert.deepEqual(both.comparison, { value: 6_200_000, limit: 10_559_286 });
  assert.equal(both.requirement, '60㎡ 이하 · 월 1,055만원 이하');

  const larger = row(11_000_000);
  assert.equal(larger.status, '적합');
  assert.equal(larger.reason, '전용 60㎡ 초과의 소득 기준에 맞아요');
  assert.deepEqual(larger.onlyArea, { sizeM2: 60, isUpTo: false });
  assert.equal(both.onlyArea, undefined);
  assert.deepEqual(larger.comparison, { value: 11_000_000, limit: 11_732_540 });

  const none = row(12_000_000);
  assert.equal(none.status, '부적합');
  assert.deepEqual(none.comparison, { value: 12_000_000, limit: 11_732_540 });
  assert.equal(none.requirement, '60㎡ 초과 · 월 1,173만원 이하');

  // 맞벌이인지 모르면 60㎡ 초과의 외벌이 기준까지만 맞다고 본다
  assert.equal(row(8_000_000, { dualIncome: null }).reason, '전용 60㎡ 초과의 소득 기준에 맞아요');
  const open = row(10_000_000, { dualIncome: null });
  assert.deepEqual([open.status, open.comparison], ['확인 필요', undefined]);

  // 면적이 두 가지로 갈리지 않으면 나누지 않는다
  const three = [...income, tier('전용 85㎡ 초과', at(200), 200)];
  assert.match(row(6_200_000, {}, three).reason, /^2인 기준/);
  assert.match(row(6_200_000, {}, income.slice(0, 2)).reason, /^2인 기준/);
});

const pick = (key, facts, profile) => {
  const { requirement, mine, missing } = item(key, facts, profile);
  return [requirement, mine, missing];
};

test('region and home ownership name the answer that is missing', () => {
  assert.equal(item('region', {}, couple({ desired_regions: [] })).missing, 'desired_regions');
  const homeless = (householdHomeOwnership, facts = {}) =>
    pick('homeless', facts, couple({}, { householdHomeOwnership }));
  const requirement = '세대원 모두 무주택';
  assert.deepEqual(homeless('not_owned'), [requirement, '무주택', undefined]);
  assert.deepEqual(homeless('owned'), [requirement, '주택 있음', undefined]);
  for (const value of [null, 'unknown'])
    assert.deepEqual(homeless(value), [requirement, undefined, 'householdHomeOwnership']);
  assert.equal(homeless(null, { homelessRequired: null })[2], 'householdHomeOwnership');
  assert.equal(homeless('owned', { homelessRequired: null })[2], undefined);
});

test('a home in the household is not enough to turn youth away', () => {
  const owner = (profile) => ({
    ...profile,
    desired_regions: [],
    housing_conditions: { ...profile.housing_conditions, householdHomeOwnership: 'owned' },
  });
  const status = (facts, profile) => item('homeless', facts, owner(profile)).status;
  const ageRange = { min: 19, max: 39 };
  for (const target of ['청년', '대학생', '자립준비청년'])
    assert.equal(status({ targetGroups: [target], ageRange }, singleYouth), '확인 필요', target);
  const answered = item('homeless', { targetGroups: ['청년'], ageRange }, owner(singleYouth));
  assert.equal(answered.missing, 'applicantHomeOwnership');
  assert.equal(answered.requirement, '무주택');

  assert.equal(status({ targetGroups: ['청년'], ageRange }, singleOlder), '부적합');
  assert.equal(status({ targetGroups: ['청년', '신혼부부'], ageRange }, couple()), '부적합');
  assert.equal(status({ targetGroups: ['일반'], ageRange }, singleYouth), '부적합');
});

test('youth are turned away for their own home, not for a family home', () => {
  const homeless = (applicantHomeOwnership, facts, profile = singleYouth) =>
    item('homeless', facts, {
      ...profile,
      desired_regions: [],
      housing_conditions: {
        ...profile.housing_conditions,
        householdHomeOwnership: 'owned',
        applicantHomeOwnership,
      },
    });
  const young = { targetGroups: ['청년'], ageRange: { min: 19, max: 39 } };
  const mine = homeless('owned', young);
  assert.deepEqual([mine.status, mine.mine], ['부적합', '내 집 있음']);
  const family = homeless('not_owned', young);
  assert.deepEqual([family.status, family.mine], ['확인 필요', '가족 집 있음']);
  assert.equal(homeless('unknown', young).status, '확인 필요');
  assert.equal(homeless('owned', { ...young, homelessRequired: null }).status, '확인 필요');
  assert.equal(homeless('owned', { ...young, homelessRequired: false }), undefined);
  assert.equal(homeless('not_owned', { targetGroups: ['일반'] }).status, '부적합');
});

test('a family home does not turn an engaged couple away', () => {
  const homeless = (marriage_status, applicantHomeOwnership) =>
    item(
      'homeless',
      { targetGroups: ['신혼부부', '예비신혼부부'] },
      couple(
        { marriage_status, marriage_registered_on: null },
        { householdHomeOwnership: 'owned', applicantHomeOwnership },
      ),
    ).status;
  assert.equal(homeless('prospective', 'not_owned'), '확인 필요');
  assert.equal(homeless('prospective', 'owned'), '부적합');
  assert.equal(homeless('prospective', undefined), '부적합');
  assert.equal(homeless('married', 'not_owned'), '부적합');
});

test('an unsettled home rule fits people without a home and blocks nobody', () => {
  const status = (householdHomeOwnership) =>
    item('homeless', { homelessRequired: null }, couple({}, { householdHomeOwnership })).status;
  assert.deepEqual(['not_owned', 'owned', null].map(status), ['적합', '확인 필요', '확인 필요']);
});

test('the age row names the birth year that is missing', () => {
  const ageRange = { min: 19, max: 39 };
  const age = (applicantBirthYear, partnerBirthYear) =>
    pick('age', { ageRange }, couple({}, { applicantBirthYear, partnerBirthYear }));
  const requirement = '만 19세 이상 만 39세 이하';
  assert.deepEqual(age(1993, 1994), [requirement, '1993년생 · 1994년생', undefined]);
  assert.deepEqual(age(null, 1970), [requirement, '1970년생', 'applicantBirthYear']);
  assert.deepEqual(age(1970, null), [requirement, '1970년생', 'partnerBirthYear']);
  // 생일에 따라 달라지면 더 입력할 것이 없다
  assert.deepEqual(age(1986, 1986), [requirement, '1986년생 · 1986년생', undefined]);
});

test('the marriage row counts the year of marriage', () => {
  const married = (marriage_registered_on, marriage = lh.marriage) =>
    pick('marriage', { marriage }, couple({ marriage_registered_on }, { children: [] }));
  assert.deepEqual(married('2023-12-01'), ['7년 이내', '4년째', undefined]);
  // 7년이 되는 날까지는 7년 이내다
  assert.deepEqual(married('2019-12-04'), ['7년 이내', '7년째', undefined]);
  assert.deepEqual(married('2019-12-03'), ['7년 이내', '8년째', undefined]);
  assert.deepEqual(married('2026-12-04'), ['7년 이내', '1년째', undefined]);
  assert.deepEqual(married(null), ['7년 이내', undefined, 'marriage_registered_on']);
  const open = { maxYears: null, includesEngaged: null, unmarriedRequired: null };
  assert.equal(married(null, open)[2], undefined);
  const engaged = couple({ marriage_status: 'prospective', marriage_registered_on: null });
  assert.deepEqual(pick('marriage', {}, engaged), ['예비신혼부부 가능', '예비부부', undefined]);
  const unmarried = { marriage: { ...open, unmarriedRequired: true } };
  assert.deepEqual(pick('marriage', unmarried, couple({ marriage_status: 'other' })), [
    '미혼',
    '미혼',
    undefined,
  ]);
  const unanswered = couple({ marriage_status: null });
  assert.equal(pick('marriage', {}, unanswered)[2], 'marriage_status');
  assert.equal(pick('marriage', { marriage: open }, unanswered)[2], undefined);
});

test('the target row names my group or the answer that decides it', () => {
  const target = (targetGroups, fields, conditions, facts) =>
    pick('target', { targetGroups, ...facts }, couple(fields, conditions));
  assert.deepEqual(pick('target', {}, couple()), [
    '신혼부부·예비신혼부부 외 3개',
    '신혼부부',
    undefined,
  ]);
  const missing = (...args) => target(...args)[2];
  const single = { marriage_status: 'other' };
  assert.equal(missing(['신혼부부'], { marriage_status: null }), 'marriage_status');
  assert.equal(missing(['신혼부부'], { marriage_registered_on: null }), 'marriage_registered_on');
  assert.equal(missing(['예비신혼부부'], { marriage_status: null }), 'marriage_status');
  assert.equal(missing(['신생아가구']), 'children');
  assert.equal(missing(['신생아가구'], {}, { children: [{ bornOn: null }] }), 'children');
  assert.equal(missing(['신생아가구'], {}, { children: [], pregnant: null }), 'pregnant');
  assert.equal(
    missing(['신생아가구'], {}, { children: [{ bornOn: '2024-12' }], pregnant: false }),
    undefined,
  );
  assert.equal(missing(['다자녀']), 'children');
  const two = [{ bornOn: '2017-01-01' }, { bornOn: '2020-01-01' }];
  assert.equal(missing(['다자녀'], {}, { children: two, pregnant: null }), 'pregnant');
  assert.equal(missing(['다자녀'], {}, { children: two, pregnant: false }), undefined);
  assert.equal(missing(['청년'], single), 'applicantBirthYear');
  assert.equal(
    missing(['청년'], { marriage_status: null }, { applicantBirthYear: 1996 }),
    'marriage_status',
  );
  assert.equal(missing(['고령자'], {}, { applicantBirthYear: 1990 }), 'partnerBirthYear');
  assert.equal(missing(['고령자'], single, { applicantBirthYear: 1990 }), undefined);
  assert.equal(missing(['대학생'], single), 'employmentStatus');
  assert.equal(missing(['대학생'], single, { employmentStatus: 'employed' }), undefined);
  assert.equal(missing(['수급자·차상위']), 'lowIncomeEligible');
  assert.equal(missing(['한부모가족', '기타']), undefined);
  // 앞의 계층은 더 답할 것이 없어도 뒤의 계층은 답하면 정해진다
  assert.equal(missing(['기타', '수급자·차상위']), 'lowIncomeEligible');
});

test('an answer that can only rule a target out is asked only when it settles the row', () => {
  // 부부는 청년 나이여도 확인 필요라서 태어난 해는 부적합만 정할 수 있다
  const missing = (targetGroups, facts, conditions) =>
    item('target', { targetGroups, ...facts }, couple({}, conditions)).missing;
  const ageRange = { min: 19, max: 39 };
  assert.equal(missing(['청년'], { ageRange }), 'applicantBirthYear');
  assert.equal(missing(['청년'], {}), undefined);
  assert.equal(missing(['청년', '기타'], { ageRange }), undefined);
  assert.equal(missing(['청년'], { ageRange }, { applicantBirthYear: 1986 }), undefined);
});

test('the subscription row shows payments and what is missing', () => {
  const subscription = (conditions, minPayments = 6, required = true) =>
    pick(
      'subscription',
      { subscriptionAccount: { required, minPayments } },
      couple({}, conditions),
    );
  const joined = { hasHousingSubscription: true };
  assert.deepEqual(subscription({ ...joined, subscriptionPayments: 24 }), [
    '6회 이상 납입',
    '24회',
    undefined,
  ]);
  assert.deepEqual(subscription(joined), ['6회 이상 납입', '가입함', 'subscriptionPayments']);
  assert.deepEqual(subscription(joined, 0), ['가입', '가입함', undefined]);
  assert.deepEqual(subscription(joined, null), ['가입', '가입함', undefined]);
  assert.deepEqual(subscription({ hasHousingSubscription: false }), [
    '6회 이상 납입',
    '없음',
    undefined,
  ]);
  assert.equal(subscription({})[2], 'hasHousingSubscription');
  assert.equal(subscription({}, null, null)[2], undefined);
});

test('residence is shown but never counted in the overall status', () => {
  const residency = { regions: ['하남시'], note: null };
  const regions = [{ sido: '경기도', sigungu: '하남시' }];
  const living = (province, district) =>
    couple({
      desired_regions: ['경기도'],
      applicant_residence_province: province,
      applicant_residence_district: district,
    });
  const away = living('서울특별시', '강동구');
  const row = item('residence', { regions, residency }, away);
  assert.deepEqual(row, {
    key: 'residence',
    label: '거주지',
    status: '확인 필요',
    reason: '우선 조건일 수 있어요. 공고문에서 확인해 주세요',
    requirement: '하남시',
    mine: '서울 강동구',
  });
  assert.equal(overall({ regions, residency }, away), '적합');
  assert.equal(overall({ regions, residency }, away), overall({ regions, residency: null }, away));
  assert.equal(status('residence', { regions, residency }, living('경기도', '하남시')), '적합');
  const missing = (...home) => item('residence', { regions, residency }, living(...home)).missing;
  assert.equal(missing(null, null), 'applicant_residence_province');
  assert.equal(missing('경기도', null), 'applicant_residence_district');
  assert.equal(status('residence', { residency: { regions: [], note: '우선' } }, away), undefined);
  assert.equal(status('residence', { residency: null }, away), undefined);
  const many = { regions: ['하남시', '성남시', '광주시', '구리시'], note: null };
  assert.equal(item('residence', { residency: many }, away).requirement, '하남시·성남시 외 2곳');
  const keys = assessHousingNotice({ ...lh, residency }, away, asOf).items.map(({ key }) => key);
  assert.equal(keys.indexOf('residence') + 1, keys.indexOf('target'));
});

test('income asks about two incomes only when the answer settles the row', () => {
  const missing = (value, conditions, fields, facts = {}) =>
    item(
      'income',
      facts,
      couple(fields, { assessedHouseholdIncomeKrw: value, dualIncome: null, ...conditions }),
    ).missing;
  assert.equal(missing(6_500_000), 'dualIncome');
  assert.equal(missing(6_500_000, {}, { marriage_status: 'other' }), undefined);
  assert.equal(missing(6_500_000, {}, { marriage_status: null }), 'marriage_status');
  // 자녀 구간이 갈리는 것은 맞벌이를 답해도 정해지지 않는다
  assert.equal(missing(9_000_000, {}, {}, { income: ghIncome }), undefined);
  assert.equal(missing(9_000_000, { dualIncome: false }, {}, { income: ghIncome }), undefined);
});

test('income is not asked for when the notice lists no amount to compare', () => {
  const unsaved = { assessedHouseholdIncomeKrw: null };
  const none = item('income', { income: [tier('기준', null)] }, couple({}, unsaved));
  assert.deepEqual([none.status, none.missing], ['확인 필요', undefined]);
  assert.equal(none.reason, '소득 기준을 공고에서 확인해 주세요');
  const size = item('income', {}, couple({ household_size: 9 }, unsaved));
  assert.deepEqual([size.status, size.missing], ['확인 필요', undefined]);
});

test('assets ask for the answer that decides my group', () => {
  // sh-315316
  const assets = [
    asset('대학생', 108_000_000, null),
    asset('청년', 251_000_000, 45_420_000),
    asset('신혼부부·고령자', 345_000_000, 45_420_000),
  ];
  const missing = (fields, conditions, listed = assets) =>
    item(
      'totalAssets',
      { assets: listed },
      couple(fields, { totalAssetsKrw: 200_000_000, ...conditions }),
    ).missing;
  const single = { marriage_status: 'other' };
  assert.equal(missing({ marriage_status: null }), 'marriage_status');
  assert.equal(missing({ marriage_registered_on: null }), 'marriage_registered_on');
  assert.equal(missing(single), 'applicantBirthYear');
  assert.equal(missing(single, { applicantBirthYear: 1996 }), 'children');
  assert.equal(missing(single, { applicantBirthYear: 1996, children: [] }), 'employmentStatus');
  // 청년도 대학생도 될 수 없으면 더 답해도 정해지지 않는다
  assert.equal(
    missing(single, { applicantBirthYear: 1996, children: [{ bornOn: null }] }),
    undefined,
  );
  assert.equal(missing({ marriage_registered_on: null }, { partnerBirthYear: 1950 }), undefined);
  // 계층으로 나뉘지 않은 구간은 계층을 알아도 정해지지 않는다
  assert.equal(
    missing({ marriage_status: null }, { totalAssetsKrw: 400_000_000 }, lh.assets),
    undefined,
  );
  // 한도가 없는 구간이 섞이면 금액을 답해도 정해지지 않는다
  const partial = [asset('가', 100_000_000, null), asset('나', null, 1)];
  const row = item('totalAssets', { assets: partial }, couple({}, { totalAssetsKrw: null }));
  assert.deepEqual([row.status, row.missing], ['확인 필요', undefined]);
  assert.equal(row.reason, '총자산 기준을 공고에서 확인해 주세요');
});

test('every open row names a missing answer or stays open once everything is answered', () => {
  const unsettled = {
    ...lh,
    regions: [{ sido: '서울특별시', sigungu: null }],
    targetGroups: [],
    homelessRequired: null,
    subscriptionAccount: { required: null, minPayments: null },
    income: [tier('기준', null)],
    assets: [asset('기준', null, null)],
    ageRange: { min: null, max: null },
    marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: null },
    residency: { regions: ['중구'], note: null },
  };
  const full = couple(
    { applicant_residence_province: '경기도', applicant_residence_district: '하남시' },
    {
      applicantBirthYear: 1993,
      partnerBirthYear: 1994,
      children: [],
      pregnant: false,
      lowIncomeEligible: false,
      hasHousingSubscription: true,
      subscriptionPayments: 24,
      employmentStatus: 'employed',
    },
  );
  for (const facts of [unsettled, lh]) {
    const rows = (profile) => assessHousingNotice(facts, profile, asOf).items;
    const answered = rows(full);
    for (const row of rows(empty).filter((entry) => entry.status === '확인 필요'))
      assert.ok(
        row.missing || answered.find(({ key }) => key === row.key).status === '확인 필요',
        row.key,
      );
    assert.ok(answered.every((row) => !row.missing));
  }
  // 공고가 기준을 밝히지 않은 항목은 답을 묻지 않는다. 무주택은 집이 없으면 정해져 묻는다.
  const asked = assessHousingNotice(unsettled, empty, asOf).items.filter((row) => row.missing);
  assert.deepEqual(
    asked.map(({ key }) => key),
    ['region', 'homeless', 'residence'],
  );
});

test('a limit of zero is written as none', () => {
  const zero = { assets: [asset('일반', 0, 0)] };
  assert.equal(item('totalAssets', zero, couple()).requirement, '0원 이하');
  assert.equal(item('car', zero, couple()).requirement, '차 없음');
  const owner = couple({}, { hasVehicle: true, vehicleValueKrw: 5_000_000 });
  assert.equal(item('car', zero, owner).requirement, '차 없음');
  // 이유에도 같은 말을 쓴다
  assert.equal(item('car', zero, couple()).reason, '차 없음');
  assert.equal(item('car', zero, owner).reason, '자동차 기준을 넘어요 (기준 차 없음)');
  assert.equal(
    item('car', zero, couple({}, { hasVehicle: null })).reason,
    '자동차 보유 여부를 저장하지 않았어요 (기준 차 없음)',
  );
});

test('income is not split by area when an unpriced tier names another area', () => {
  for (const label of ['전용 85㎡ 초과', '전용 85㎡ 초과 102㎡ 이하']) {
    const income = [
      tier('전용 60㎡ 이하', { 3: 7_000_000 }),
      tier('전용 60㎡ 초과', { 3: 8_000_000 }),
      tier(label, null),
    ];
    const row = item('income', { income }, couple());
    assert.equal(row.status, '적합');
    assert.match(row.reason, /^3인 기준/, label);
  }
});

test('a rejection by both limits together shows no single requirement', () => {
  const assets = [
    asset('자녀 없음', 300_000_000, 50_000_000),
    asset('자녀 있음', 400_000_000, 30_000_000),
  ];
  const profile = couple(
    {},
    { totalAssetsKrw: 350_000_000, hasVehicle: true, vehicleValueKrw: 40_000_000 },
  );
  const total = item('totalAssets', { assets }, profile);
  assert.deepEqual([total.status, total.requirement], ['부적합', undefined]);
});

test('the income reason names the same amount as the requirement', () => {
  const income = [tier('일반공급', { 3: 8_000_000 }), tier('우선공급', { 3: 6_000_000 })];
  const row = item('income', { income }, couple());
  assert.equal(row.comparison.limit, 6_000_000);
  assert.equal(row.reason, '3인 기준 월 600만원 이하');
});

// rent-21681
const nonDualIncome = [
  tier('일반(맞벌이 아님) 100% 이하', { 3: 8168429, 4: 8802202, 5: 9326985, 6: 9906263 }),
  tier(
    '일반 2인 가구·출산자녀 가산 110% 이하',
    { 2: 6452897, 3: 8985272, 4: 9682422, 5: 10259684, 6: 10896889 },
    110,
  ),
  tier(
    '맞벌이 120% 이하·출산자녀 가산 120% 이하',
    { 2: 7039524, 3: 9802115, 4: 10562642, 5: 11192382, 6: 11887516 },
    120,
  ),
  tier(
    '맞벌이 2인 가구·출산자녀 가산 130% 이하',
    { 2: 7626151, 3: 10618958, 4: 11442863, 5: 12125081, 6: 12878142 },
    130,
  ),
  tier(
    '맞벌이 출산자녀 2인 이상 가산 140% 이하',
    { 2: 8212778, 3: 11435801, 4: 12323083, 5: 13057779, 6: 13868768 },
    140,
  ),
];
const nonDualRow = (size, value, dualIncome, income = nonDualIncome, conditions = {}) =>
  item(
    'income',
    { income },
    couple(
      { household_size: size, marriage_status: size === 1 ? 'other' : 'married' },
      { assessedHouseholdIncomeKrw: value, dualIncome, ...conditions },
    ),
  );

test('a tier for households without two incomes is not a dual-earner tier', () => {
  const single = nonDualRow(3, 8_000_000, false);
  assert.equal(single.status, '적합');
  assert.equal(single.comparison.limit, 8168429);
  assert.equal(single.requirement, '월 816만원 이하');
  // 출산자녀 가산에 해당하는지는 모른다
  assert.equal(nonDualRow(3, 8_500_000, false).status, '확인 필요');
  // 출산자녀 가산 120%는 외벌이에게도 해당할 수 있고, 자녀가 없으면 해당하지 않는다
  assert.equal(nonDualRow(3, 9_000_000, false).status, '확인 필요');
  const childless = { children: [], pregnant: false };
  const over = nonDualRow(3, 9_000_000, false, nonDualIncome, childless);
  assert.deepEqual([over.status, over.comparison.limit], ['부적합', 8985272]);

  // 맞벌이의 기준은 맞벌이가 아닌 구간에서 나오지 않는다
  const only = [nonDualIncome[0], tier('맞벌이 120% 이하', { 3: 9802115 }, 120)];
  const dual = nonDualRow(3, 8_000_000, true, only);
  assert.deepEqual([dual.status, dual.comparison.limit], ['적합', 9802115]);
  assert.equal(dual.requirement, '맞벌이 3인 월 980만원 이하');
  assert.equal(nonDualRow(3, 8_000_000, true, [nonDualIncome[0]]).status, '확인 필요');

  // 답하지 않았으면 두 구간 모두 열어 두고, 답하면 정해질 때만 묻는다
  const open = nonDualRow(3, 8_500_000, null, only);
  assert.deepEqual([open.status, open.missing], ['확인 필요', 'dualIncome']);
  assert.equal(nonDualRow(3, 8_000_000, null, only).status, '적합');
  assert.equal(nonDualRow(3, 10_000_000, null, only).status, '부적합');
});

test('labels for one income are recognized, labels naming both kinds are not', () => {
  const limit = (label, dualIncome) =>
    nonDualRow(3, 5_000_000, dualIncome, [
      tier(label, { 3: 6_000_000 }),
      tier('맞벌이', { 3: 7_000_000 }),
    ]).comparison?.limit;
  for (const label of ['맞벌이 아님', '맞벌이가 아닌 가구', '맞벌이 제외', '외벌이', '홑벌이']) {
    assert.equal(limit(label, false), 6_000_000, label);
    assert.equal(limit(label, true), 7_000_000, label);
  }
  // 두 가지를 함께 적은 구간은 지금처럼 맞벌이 구간으로 다룬다
  const both = '외벌이 100%·맞벌이 120%';
  assert.equal(limit(both, true), 6_000_000);
  assert.equal(nonDualRow(3, 5_000_000, false, [tier(both, { 3: 6e6 })]).status, '확인 필요');
});

test('a tier named for my household size settles the comparison', () => {
  const dual = nonDualRow(2, 6_200_000, true);
  assert.equal(dual.status, '적합');
  assert.deepEqual(dual.comparison, { value: 6_200_000, limit: 7626151 });
  assert.equal(dual.requirement, '맞벌이 2인 월 762만원 이하');
  assert.equal(dual.reason, '2인 기준 월 762만 6,151원 이하');
  // 출산자녀가 2인 이상인지는 모른다
  const open = nonDualRow(2, 8_000_000, true);
  assert.deepEqual([open.status, open.comparison], ['확인 필요', undefined]);
  const over = nonDualRow(2, 12_000_000, true);
  assert.deepEqual([over.status, over.comparison.limit], ['부적합', 8212778]);

  const single = nonDualRow(2, 6_200_000, false);
  assert.deepEqual([single.status, single.comparison.limit], ['적합', 6452897]);
  assert.equal(single.requirement, '월 645만원 이하');
  const singleOver = nonDualRow(2, 12_000_000, false);
  assert.deepEqual([singleOver.status, singleOver.comparison.limit], ['부적합', 6452897]);

  assert.equal(nonDualRow(2, 12_000_000, null).status, '부적합');
  const unanswered = nonDualRow(2, 7_000_000, null);
  assert.deepEqual([unanswered.status, unanswered.missing], ['확인 필요', 'dualIncome']);
  assert.equal(nonDualRow(2, 6_200_000, null).comparison, undefined);

  // 같은 종류의 더 낮은 일반 구간보다 내 가구원 수를 적은 구간을 쓴다
  const general = tier('맞벌이 120% 이하', { 2: 7039524 });
  assert.equal(
    nonDualRow(2, 6_200_000, true, [general, nonDualIncome[3]]).comparison.limit,
    7626151,
  );
});

test('a child condition added to a household size is still uncertain', () => {
  const higher = tier('맞벌이 자녀 3명 이상', { 2: 9_000_000 });
  const lower = tier('맞벌이', { 2: 5_000_000 });
  for (const label of ['맞벌이 2인 가구이면서 자녀 1명', '맞벌이 출산자녀 2인 이상 가산']) {
    const row = nonDualRow(2, 6_200_000, true, [lower, tier(label, { 2: 7_000_000 }), higher]);
    assert.deepEqual([row.status, row.comparison], ['확인 필요', undefined], label);
  }
});

test('only a same-kind tier with an amount table is replaced', () => {
  const status2 = (income, conditions) =>
    nonDualRow(2, 12_000_000, false, income, conditions).status;
  const [general, two] = nonDualIncome;
  assert.equal(status2([general, two]), '부적합');
  // 금액표가 없으면 그대로 확인이 필요하다
  assert.equal(status2([general, two, tier('일반공급', null)]), '확인 필요');
  // 내 가구원 수가 적혀 있지 않은 구간은 다른 구간을 대신하지 않는다
  for (const label of ['일반 110% 이하', '일반 12인 가구', '일반 3인 가구'])
    assert.equal(status2([general, tier(label, { 2: 6452897 })]), '확인 필요', label);
  // 맞벌이 구간은 맞벌이가 아닌 구간을 대신하지 않는다
  const dual = [tier('일반공급', { 3: 8168429 }), tier('맞벌이 2인 가구', { 2: 7626151 })];
  assert.equal(nonDualRow(2, 12_000_000, true, dual).status, '확인 필요');
  const areas = [tier('60㎡ 초과', { 3: 9e6 }), tier('60㎡ 이하 2인 가구', { 2: 6e6 })];
  assert.equal(status2(areas), '확인 필요');
  // 태아를 세면 3인이라 빠진 구간의 3인 한도도 본다
  const higher = [tier('일반', { 3: 13_000_000 }), tier('일반 2인 가구', { 2: 6e6, 3: 7e6 })];
  assert.equal(status2(higher), '부적합');
  assert.equal(status2(higher, { pregnant: true }), '확인 필요');
});

test('a segment complete by itself settles the row for its kind', () => {
  const fits = nonDualRow(3, 9_000_000, true);
  assert.equal(fits.status, '적합');
  assert.deepEqual(fits.comparison, { value: 9_000_000, limit: 9802115 });
  assert.equal(fits.requirement, '맞벌이 3인 월 980만원 이하');
  const open = nonDualRow(3, 10_000_000, true);
  assert.deepEqual([open.status, open.comparison], ['확인 필요', undefined]);
  // 2인이면 가구원 수를 적은 구간이 먼저다
  assert.equal(nonDualRow(2, 6_200_000, true).comparison.limit, 7626151);
  assert.equal(nonDualRow(2, 8_000_000, true).status, '확인 필요');
  assert.equal(nonDualRow(2, 12_000_000, true).status, '부적합');

  // 낮은 구간이 함께 있어 혼자 정하지 못하면 확인 필요로 남는다
  const limit = (label, dualIncome, percent) => {
    const lower = tier('자녀 1명', { 3: 5_000_000 });
    const tiers = [lower, tier(label, { 3: 7_000_000 }, percent)];
    return nonDualRow(3, 6_000_000, dualIncome, tiers).comparison?.limit;
  };
  assert.equal(limit('외벌이 100% 이하·출산자녀 가산 100% 이하', false, 100), 7_000_000);
  assert.equal(limit('맞벌이 120% 이하·출산자녀 가산 120% 이하', null, 120), undefined);
  // 비율이 갈리거나 모르면 금액이 어느 조각의 것인지 알 수 없다
  for (const percent of [100, 110, null])
    assert.equal(limit('외벌이 100% 이하·출산자녀 가산 110% 이하', false, percent), undefined);
  assert.equal(limit('맞벌이 120% 이하·출산자녀 가산 120% 이하', true, null), undefined);
  for (const label of [
    '맞벌이 출산자녀 2인 이상 가산 120% 이하',
    '맞벌이 자녀 1명 120% 이하·태아 포함',
    '맞벌이·출산자녀 가산 120% 이하',
    '맞벌이 120% 이하·출산자녀 2인 이상',
    '일반 120% 이하·맞벌이 출산자녀 가산 120% 이하',
    '맞벌이 2인 가구 120% 이하·출산자녀 가산 120% 이하',
    '외벌이 100% 이하·맞벌이 120% 이하·출산자녀 가산 120% 이하',
  ])
    assert.equal(limit(label, true, 120), undefined, label);
});

test('a size-named tier replaces only a comparable tier that is no higher', () => {
  const over = (label, percent, named = '우선공급 2인 가구 110% 이하', fields = {}) =>
    nonDualRow(2, 7_000_000, false, [
      { ...tier(label, { 3: 10_000_000 }, percent), ...fields },
      tier(named, { 2: 6_400_000 }, 110),
    ]).status;
  assert.equal(over('우선공급 100% 이하', 100), '부적합');
  assert.equal(over('우선공급 130% 이하', 130), '확인 필요');
  assert.equal(over('우선공급', null), '확인 필요');
  assert.equal(over('우선공급 100% 이하', 100, undefined, { basis: '기준 중위소득' }), '확인 필요');
  // 공급 유형이나 순위가 다르면 따로 신청할 수 있다
  assert.equal(over('일반공급 100% 이하', 100), '확인 필요');
  assert.equal(over('추첨공급 100% 이하', 100), '확인 필요');
  assert.equal(over('2순위 100% 이하', 100, '1순위 2인 가구 110% 이하'), '확인 필요');
  assert.equal(over('1순위 100% 이하', 100, '1순위 2인 가구 110% 이하'), '부적합');
});

test('a household size is read only where it is the subject of the tier', () => {
  // 이름이 내 가구원 수를 가리키면 금액이 없는 구간을 대신해 부적합이 정해진다
  const names = (label, size = 2) =>
    nonDualRow(size, 12_000_000, false, [
      tier('70% 이하', { 5: 6_000_000 }, 70),
      tier(label, { [size]: 6_400_000 }, 110),
    ]).status === '부적합';
  assert.ok(names('2인가구 110% 이하'));
  assert.ok(names('2인 가구 80% 이하(70%에 10% 가산)'));
  assert.ok(names('1인가구 120% 이하', 1));
  for (const label of [
    '2인 가구 제외 110% 이하',
    '2인 가구가 아닌 가구 110% 이하',
    '100% 이하(1인가구 20%p·2인가구 10%p 가산 포함)',
    '하남미사 26BL 일반공급 100% 이하(1인가구 120%, 2인가구 110%)',
    '하남미사 26단지(51형) 일반공급 100% 이하(2인가구 130%)',
    '1인 가구·2인 가구 110% 이하',
    '3인 이상 가구 100% 이하',
  ])
    assert.ok(!names(label), label);
});

test('production labels that also cover one income stay open for a single earner', () => {
  const status3 = (label, percent, value, dualIncome, conditions) =>
    nonDualRow(
      3,
      value,
      dualIncome,
      [tier('100% 이하', { 3: 8168429 }), tier(label, { 3: 9802115 }, percent)],
      conditions,
    );
  // rent-21628, sale-1536, sh-315316, rent-21681
  const child = ['맞벌이 신혼부부 또는 출생자녀 가산 20%p 120% 이하', nonDualIncome[2].label];
  const group = [
    '대학생·청년·맞벌이 신혼부부 120% 이하',
    '신생아 일반·추첨 및 맞벌이 구간 140% 이하',
  ];
  for (const label of [...child, ...group]) {
    assert.equal(status3(label, 120, 9_000_000, false).status, '확인 필요', label);
    const over = status3(label, 120, 10_000_000, false);
    assert.deepEqual([over.status, over.requirement], ['부적합', '월 980만원 이하'], label);
  }
  // 자녀가 없으면 자녀 가산은 해당하지 않는다
  const childless = { children: [], pregnant: false };
  for (const label of child)
    assert.equal(status3(label, 120, 9_000_000, false, childless).status, '부적합', label);
  assert.equal(status3(group[0], 120, 9_000_000, false, childless).status, '확인 필요');
  // 맞벌이에게만 해당하는 구간은 그대로 뺀다
  for (const label of [
    '신혼부부·생애최초·신생아 맞벌이 추첨공급 200% 이하(3인 이하는 3으로 표기)',
    '맞벌이이면서 출생자녀 가산 20%p 140% 이하',
    '맞벌이 신혼부부 120% 이하',
  ])
    assert.equal(status3(label, 120, 9_000_000, false).status, '부적합', label);
});

test('newborn and add-on tiers are not certain for every dual earner', () => {
  const lower = tier('100% 이하', { 3: 8168429 });
  // sale 공고의 신생아 유형, rent-21628
  for (const label of ['신생아 추첨공급 맞벌이 200% 이하', '예비신혼부부 맞벌이 가산 140% 이하']) {
    const row = nonDualRow(3, 9_000_000, true, [lower, tier(label, { 3: 9802115 }, 140)]);
    assert.deepEqual([row.status, row.comparison], ['확인 필요', undefined], label);
  }
  const plain = tier('신생아 우선공급 100% 이하', { 3: 9802115 });
  assert.equal(nonDualRow(3, 9_000_000, false, [lower, plain]).status, '확인 필요');
});

test('a tier named for another household size does not apply to mine', () => {
  // rent-21665
  const bySize = [
    tier('1인 가구 90% 이하(70%에 20% 가산)', { 1: 3432027 }, 90),
    tier('2인 가구 80% 이하(70%에 10% 가산)', { 2: 4693016 }, 80),
    tier('3인 이상 가구 70% 이하', { 3: 5717900, 4: 6161541 }, 70),
  ];
  const result = (size, value, income = bySize, conditions = {}) => {
    const row = nonDualRow(size, value, false, income, conditions);
    return [row.status, row.comparison?.limit];
  };
  assert.deepEqual(result(2, 4_500_000), ['적합', 4693016]);
  assert.deepEqual(result(2, 6_200_000), ['부적합', 4693016]);
  assert.deepEqual(result(3, 6_200_000), ['부적합', 5717900]);
  // 태아를 세면 3인 구간이 내 구간이 된다
  assert.equal(result(2, 5_000_000, bySize, { pregnant: true })[0], '확인 필요');
  assert.equal(result(2, 6_200_000, bySize, { pregnant: true })[0], '부적합');

  const other = (label, limits = { 1: 9_000_000 }) =>
    result(2, 6_200_000, [bySize[1], tier(label, limits, 200)])[0];
  assert.equal(other('대학생·청년·고령자 1인 가구 120% 이하'), '부적합');
  // rent-21657: 본인 소득만 1인 기준으로 보는 순위라 여럿이 살아도 해당할 수 있다
  for (const label of ['3순위 본인 1인가구 100% 이하', '3순위 본인 1인 가구 100% 이하'])
    assert.equal(other(label), '확인 필요', label);
  // 다른 가구원 수가 이 구간의 대상이 아니면 내 구간일 수 있다
  for (const label of [
    '일반공급 200% 이하(1인가구 220%, 3인가구 210%)',
    '1인 가구·3인 이상 가구 200% 이하',
    '3인 가구·출산자녀 가산 200% 이하',
    '3인 가구 제외 200% 이하',
    '3인 이하 가구 200% 이하',
  ])
    assert.equal(other(label), '확인 필요', label);
  // 이름이 달라도 내 가구원 수의 금액이 있으면 그대로 비교한다
  assert.equal(other('1인 가구 200% 이하', { 1: 9_000_000, 2: 9_000_000 }), '적합');
});

test('alternatives joined by 또는 share the percentage', () => {
  // sh-315316
  const income = [
    tier('공통 100% 이하', { 2: 6452897, 3: 8168429 }),
    tier('2023. 3. 28. 이후 출생 자녀 1명 110% 이하', { 2: 7039524, 3: 8985272 }, 110),
    tier('맞벌이 신혼부부 또는 출생자녀 가산 20%p 120% 이하', { 2: 7626151, 3: 9802115 }, 120),
    tier('맞벌이이면서 2023. 3. 28. 이후 출생 자녀 1명 130% 이하', { 3: 10618958 }, 130),
  ];
  for (const value of [6_200_000, 7_000_000]) {
    const row = nonDualRow(2, value, true, income);
    assert.deepEqual([row.status, row.comparison?.limit], ['적합', 7626151]);
  }
  assert.equal(nonDualRow(3, 10_000_000, true, income).status, '확인 필요');
  assert.equal(nonDualRow(2, 7_000_000, null, income).missing, 'dualIncome');
  // sh-312005: 신혼부부에게는 함께 적힌 신생아가 조건이 되지 않지만, 혼인 7년이 지나면 모른다
  const newborn = '신혼부부·생애최초·신생아 맞벌이 추첨공급 200% 이하(3인 이하는 3으로 표기)';
  const both = [income[0], tier(newborn, { 3: 15067526 }, 200)];
  const row = nonDualRow(3, 9_000_000, true, both);
  assert.deepEqual([row.status, row.comparison?.limit], ['적합', 15067526]);
  const older = couple(
    { marriage_registered_on: '2012-05-01' },
    { assessedHouseholdIncomeKrw: 9_000_000, dualIncome: true },
  );
  assert.equal(status('income', { marriage: null, income: both }, older), '확인 필요');
});

test('a couple saved as one person is asked for the household size again', () => {
  // rent-21693
  const income = [
    tier('대학생·청년·고령자 1인 가구 120% 이하', { 1: 4576036 }, 120),
    tier('대학생·청년·고령자 2인 가구 110% 이하', { 2: 6452897 }, 110),
    tier('대학생·청년·고령자 3인 이상 가구 100% 이하', { 3: 8168429 }, 100),
    tier('신혼부부·한부모가족 2인 가구 110% 이하', { 2: 6452897 }, 110),
    tier('신혼부부·한부모가족 3인 이상 가구 100% 이하', { 3: 8168429 }, 100),
    tier('맞벌이 신혼부부 2인 가구 130% 이하', { 2: 7626151 }, 130),
    tier('맞벌이 신혼부부 3인 이상 가구 120% 이하', { 3: 9802115 }, 120),
  ];
  const row = (marriage_status, value, dualIncome, tiers = income, household_size = 1) =>
    item(
      'income',
      { income: tiers },
      couple(
        { marriage_status, household_size },
        { assessedHouseholdIncomeKrw: value, dualIncome },
      ),
    );
  const again = '가구원 수를 다시 확인해 주세요';
  // sh-312339
  const shared = [tier('2·3순위 100% 이하', { 1: 4576036, 2: 6452897, 3: 8168429 })];
  for (const status of ['prospective', 'married']) {
    for (const dualIncome of [true, false, null]) {
      for (const [tiers, value] of [
        [income, 5_000_000],
        [income, 6_000_000],
        [income, 7_000_000],
        [shared, 6_000_000],
        // 1인 금액에 맞아도 적합이라고 하지 않는다
        [shared, 3_000_000],
      ]) {
        const {
          status: verdict,
          reason,
          missing,
          mine,
          ...rest
        } = row(status, value, dualIncome, tiers);
        assert.deepEqual(
          [verdict, reason, missing, mine],
          ['확인 필요', again, 'household_size', `월 ${value / 10_000}만원`],
        );
        assert.deepEqual([rest.requirement, rest.comparison], [undefined, undefined]);
      }
      const two = row(status, 6_000_000, dualIncome, shared, 2);
      assert.deepEqual([two.status, two.comparison.limit], ['적합', 6452897]);
    }
    // 소득도 비었으면 소득부터 묻는다
    const blank = row(status, null, null, shared);
    assert.deepEqual(
      [blank.reason, blank.missing],
      ['세대 소득을 저장하지 않았어요', 'assessedHouseholdIncomeKrw'],
    );
    // 다시 답해도 정해지지 않으면 묻지 않는다. 부부에게 1인은 답이 아니다.
    for (const size of [1, null])
      for (const tiers of [
        [tier('100% 이하', null)],
        [tier('1인 가구 120% 이하', { 1: 4576036 }, 120)],
      ]) {
        const open = row(status, 5_000_000, false, tiers, size);
        assert.deepEqual(
          [open.status, open.reason, open.missing],
          ['확인 필요', '소득 기준을 공고에서 확인해 주세요', undefined],
        );
      }
    const none = [
      { label: '기준 없음', percent: null, basis: null, monthlyLimitKrwByHouseholdSize: null },
    ];
    assert.equal(row(status, 5_000_000, false, none), undefined);
  }
  // rent-21693의 1인 구간은 대학생·청년·고령자의 것이다
  const rowAlone = (value, tiers) =>
    item(
      'income',
      { income: tiers },
      couple(
        { marriage_status: 'other', household_size: 1 },
        { assessedHouseholdIncomeKrw: value, dualIncome: null, applicantBirthYear: 1996 },
      ),
    );
  const alone = (value, tiers) => {
    const { status, comparison } = rowAlone(value, tiers);
    return [status, comparison.limit];
  };
  for (const tiers of [income, shared]) {
    assert.deepEqual(alone(4_000_000, tiers), ['적합', 4576036]);
    assert.deepEqual(alone(5_000_000, tiers), ['부적합', 4576036]);
  }
  const replaced = [tier('1인 가구 120% 이하', { 1: 4576036 }, 120), tier('100% 이하', { 2: 6e6 })];
  assert.equal(row('prospective', 5_000_000, false, replaced).missing, 'household_size');
  assert.equal(row('other', 5_000_000, false, replaced).status, '부적합');
});

const singleYouthWith = (totalAssetsKrw, conditions) =>
  couple(
    { marriage_status: 'other', household_size: 1 },
    {
      applicantBirthYear: 1996,
      children: [],
      employmentStatus: 'employed',
      totalAssetsKrw,
      ...conditions,
    },
  );

test('the assets of parents are never compared with my own', () => {
  // sh-312005
  const assets = [
    asset('신혼부부·생애최초·신생아·일반공급 세대 총자산', 362_000_000, null),
    asset('청년 특별공급 신청자 본인 총자산', 276_000_000, null),
    asset('청년 특별공급 부모 총자산', 1_035_000_000, null),
  ];
  const total = (profile, listed = assets) => item('totalAssets', { assets: listed }, profile);
  const parents = '부모님 총자산 기준도 있어요. 공고에서 확인해 주세요';
  for (const value of [270_000_000, 300_000_000]) {
    const row = total(singleYouthWith(value));
    assert.deepEqual(
      [row.status, row.reason, row.comparison, row.missing],
      ['확인 필요', parents, undefined, undefined],
    );
    assert.equal(row.requirement, '최대 3억 6,200만원');
  }
  const over = total(singleYouthWith(400_000_000));
  assert.deepEqual([over.status, over.comparison.limit], ['부적합', 362_000_000]);
  // 계층을 모르면 부모 기준이 적용되는지도 모른다
  const unsure = total(singleYouthWith(270_000_000, { employmentStatus: 'student' }));
  assert.deepEqual([unsure.status, unsure.missing], ['확인 필요', undefined]);
  assert.match(unsure.reason, /^적용되는 총자산 구간을 확인해 주세요/);
  // 신혼부부에게는 청년의 부모 기준이 적용되지 않는다
  assert.equal(total(couple({}, { totalAssetsKrw: 300_000_000 })).status, '적합');
  // 부모 기준만 있으면 비교할 금액이 없다
  const only = total(singleYouthWith(2e9), [assets[2]]);
  assert.deepEqual([only.status, only.requirement], ['확인 필요', undefined]);

  // 본인과 부모를 함께 보는 순위나 부모가 들어간 다른 말은 그대로 비교한다
  for (const label of ['2순위 본인과 부모', '노부모부양 총자산', '한부모가족 총자산']) {
    const row = total(singleYouthWith(270_000_000), [asset(label, 345_000_000, null)]);
    assert.deepEqual([row.status, row.comparison.limit], ['적합', 345_000_000], label);
  }
});

const at = (two, three, four) => ({ 1: two, 2: two, 3: three, 4: four });
const everySize = (three, four) => at(three, three, four);
const blankTier = (label) => ({ ...tier(label, null, null), basis: null });
// sale-1539
const saleIncome = [
  tier('다자녀가구·노부모부양 특별공급 우선공급', everySize(9040516, 10562642), 120),
  tier('다자녀가구·노부모부양 특별공급 우선공급 맞벌이', everySize(9793892, 11442863), 130),
  tier('생애최초 특별공급 우선공급', everySize(7533763, 8802202)),
  tier('생애최초 특별공급 우선공급 맞벌이', everySize(9040516, 10562642), 120),
  tier('생애최초 특별공급 일반공급', everySize(9793892, 11442863), 130),
  tier('신혼부부 특별공급 우선공급', everySize(7533763, 8802202)),
  tier('신혼부부 특별공급 우선공급 맞벌이', everySize(9040516, 10562642), 120),
  tier('신혼부부 특별공급 일반공급', everySize(9793892, 11442863), 130),
  tier('신혼부부 특별공급 일반공급 맞벌이', everySize(10547268, 12323083), 140),
  tier('신생아 특별공급 일반공급', everySize(10547268, 12323083), 140),
  tier('신생아 특별공급 일반공급 맞벌이', everySize(11300645, 13203303), 150),
  tier('일반공급 전용면적 60㎡ 이하 신생아 우선공급·우선공급', everySize(7533763, 8802202)),
  tier('일반공급 전용면적 60㎡ 이하 추첨공급', everySize(7533763, 8802202)),
  blankTier('기준 없음(일반공급 전용면적 60㎡ 초과, 기관추천·국가유공자·지역균형발전 특별공급)'),
];
const childless = {
  children: [],
  pregnant: false,
  applicantBirthYear: 1993,
  partnerBirthYear: 1994,
};
const groupRow = (income, fields, conditions, facts = {}) =>
  item(
    'income',
    { marriage: null, income, ...facts },
    couple({ household_size: 2, ...fields }, { ...childless, ...conditions }),
  );
const verdict = (row) => [row.status, row.comparison?.limit];
const older = { marriage_status: 'other', marriage_registered_on: null };
const age45 = { applicantBirthYear: 1981, partnerBirthYear: undefined };

test('a supply type for another group does not settle the income row', () => {
  const dual = (value, fields, conditions) =>
    groupRow(saleIncome, fields, {
      assessedHouseholdIncomeKrw: value,
      dualIncome: true,
      ...conditions,
    });
  assert.deepEqual(verdict(dual(6_200_000)), ['적합', 9040516]);
  assert.equal(dual(6_200_000).requirement, '맞벌이 2인 월 904만원 이하');
  assert.deepEqual(
    verdict(dual(6_200_000, { marriage_status: 'prospective', marriage_registered_on: null })),
    ['적합', 9040516],
  );
  // 생애최초·신혼부부·다자녀 구간에만 맞는 45세 1인
  const single = (value) =>
    groupRow(
      saleIncome,
      { ...older, household_size: 1 },
      { ...age45, assessedHouseholdIncomeKrw: value, dualIncome: null },
    );
  assert.deepEqual(verdict(single(7_000_000)), ['적합', 7533763]);
  for (const value of [8_000_000, 9_000_000, 9_700_000])
    assert.deepEqual(verdict(single(value)), ['확인 필요', undefined]);
  // 혼인 10년이면 신혼부부라고 확정하지 않는다
  assert.equal(dual(9_000_000, { marriage_registered_on: '2016-05-01' }).status, '확인 필요');
  // 자녀가 셋이면 다자녀 구간에 해당한다
  const children = [{ bornOn: '2015-01-01' }, { bornOn: '2016-01-01' }, { bornOn: '2017-01-01' }];
  const family = { marriage_registered_on: '2012-05-01', household_size: 5 };
  const multi = [
    tier('다자녀가구·노부모부양 우선공급 120%', { 5: 9e6 }, 120),
    blankTier('기준 없음'),
  ];
  assert.deepEqual(verdict(groupRow(multi, family, { children })), ['적합', 9e6]);
  assert.equal(groupRow(multi, family, {}).status, '확인 필요');
});

test('a newborn tier settles the row only with a newborn', () => {
  const row = (label, conditions, fields) =>
    verdict(
      groupRow(
        [tier('일반공급 100% 이하', { 2: 5e6, 3: 5e6 }), tier(label, { 2: 9e6, 3: 9e6 }, 140)],
        { marriage_registered_on: '2024-05-01', household_size: 3, ...fields },
        { assessedHouseholdIncomeKrw: 8_000_000, ...conditions },
      ),
    );
  const newborn = { children: [{ bornOn: '2026-01-01' }] };
  for (const label of ['신생아 일반공급 140%', '일반공급 60㎡ 이하 신생아 우선공급(50%)']) {
    assert.deepEqual(row(label, {}), ['확인 필요', undefined], label);
    assert.deepEqual(row(label, newborn), ['적합', 9e6], label);
  }
  // 신혼부부에게는 함께 적힌 신생아가 조건이 되지 않는다
  assert.deepEqual(row('생애최초·신혼부부·신생아 우선공급 100% 이하', {}), ['적합', 9e6]);
  assert.deepEqual(row('신혼부부·신생아 출산자녀 가산', {}), ['확인 필요', undefined]);
});

test('groups are read from the subject of the label', () => {
  // 구간 하나만 있어도 그 계층이 아니면 적합의 근거가 되지 않는다
  const only = (label, fields, conditions, facts) =>
    groupRow([tier(label, { 1: 9e6, 2: 9e6 })], fields, conditions, facts).status;
  const single = [{ ...older, household_size: 1 }, age45];
  for (const label of [
    '국가유공자 등·북한이탈주민·장애인·아동복지시설퇴소자 70% 이하(1인 90%, 2인 80%)',
    '가구원수별 월평균소득 100% 이하 장애인(2순위, 1인가구 20%p·2인가구 10%p 가산 적용 금액)',
    '노부모부양 추첨공급(10%) (3인 이하 가구는 3인 기준)',
    '생애최초 일반공급 130%',
    '특별공급 추첨공급 200% 이하',
    '신혼부부·세대통합·임대의무기간 만료주택 2·3순위 120% 이하',
    '청년 100% 이하',
  ])
    assert.equal(only(label, ...single), '확인 필요', label);
  for (const label of [
    '일반공급·청년·중장년·임대의무기간 만료주택 1순위 100% 이하',
    '일반공급 추첨 2순위(지분적립형) 100% 이하',
    '청년 창업특화주택 100% 이하',
    '2순위 본인과 부모 100% 이하',
    '공통 100% 이하',
  ])
    assert.equal(only(label, ...single), '적합', label);
  assert.equal(only('신혼부부·(예비)신혼부부 120% 이하'), '적합');
  assert.equal(
    only('자립준비청년 100% 이하', { ...older, household_size: 1 }, { applicantBirthYear: 1996 }),
    '확인 필요',
  );
  assert.equal(
    only('청년 100% 이하', { ...older, household_size: 1 }, { applicantBirthYear: 1996 }),
    '적합',
  );
  assert.equal(only('대학생 100% 이하', older, { employmentStatus: 'student' }), '적합');
  assert.equal(only('고령자 100% 이하', older, { applicantBirthYear: 1955 }), '적합');
  // 예비부부를 받지 않는 공고의 신혼부부 구간
  const strict = { marriage: { maxYears: 7, includesEngaged: false } };
  const engaged = { marriage_status: 'prospective', marriage_registered_on: null };
  assert.equal(only('신혼부부 100% 이하', engaged, {}, strict), '확인 필요');
});

test('a disabled-only tier leaves the row open for others', () => {
  // rent-21605
  const note = '1인가구 20%p·2인가구 10%p 가산 적용 금액';
  const income = [
    tier(`가구원수별 월평균소득 50% 이하(2순위, ${note})`, { 2: 3519762 }, 50),
    tier(`가구원수별 월평균소득 70% 이하 장애인(1순위, ${note})`, { 2: 4693016 }, 70),
    tier(`가구원수별 월평균소득 100% 이하 장애인(2순위, ${note})`, { 2: 6452897 }),
  ];
  const row = (value) => verdict(groupRow(income, {}, { assessedHouseholdIncomeKrw: value }));
  assert.deepEqual(row(3_500_000), ['적합', 3519762]);
  assert.deepEqual(row(6_000_000), ['확인 필요', undefined]);
  assert.deepEqual(row(6_500_000), ['부적합', 6452897]);
});

test('a single parent named beside newlyweds does not make the tier conditional', () => {
  // rent-21698
  const income = [
    tier('신혼부부·한부모가족 2인 가구 110% 이하', { 2: 6452897 }, 110),
    tier('신혼부부·한부모가족 100% 이하', { 3: 8168429 }),
    tier('맞벌이 신혼부부 2인 가구 130% 이하', { 2: 7626151 }, 130),
  ];
  const row = (tiers, value) => verdict(groupRow(tiers, {}, { assessedHouseholdIncomeKrw: value }));
  assert.deepEqual(row(income, 4_000_000), ['적합', 6452897]);
  assert.deepEqual(row(income, 7_000_000), ['확인 필요', undefined]);
  // rent-21692: 비율만 다른 구간은 맞벌이·출산자녀 조건이 이름에서 빠진 것이라 가장 낮은 구간만 확실하다
  const bare = [
    tier('신혼부부·한부모가족 100% 이하', { 3: 8168429 }),
    tier('신혼부부·한부모가족 110% 이하', { 2: 6452897 }, 110),
    tier('신혼부부·한부모가족 120% 이하', { 2: 7039524 }, 120),
    tier('신혼부부·한부모가족 140% 이하', { 2: 8212778 }, 140),
  ];
  assert.deepEqual(row(bare, 4_000_000), ['적합', 6452897]);
  assert.deepEqual(row(bare, 7_000_000), ['확인 필요', undefined]);
});

test('scoring bands are not income requirements', () => {
  // sale-1536, lh-0000061235
  const income = [
    tier('신혼부부·신생아 배점 80% 이하(맞벌이 100%)', { 2: 6027010 }, 80),
    tier('신혼부부 배점(가구소득 가점) (3인 이하 가구는 3인 기준)', { 2: 6027010 }, 80),
    tier('신혼부부 우선공급(70%) (3인 이하 가구는 3인 기준)', { 2: 7533763 }),
  ];
  assert.deepEqual(verdict(groupRow(income, {}, {})), ['적합', 7533763]);
  const only = groupRow(income.slice(0, 2), {}, {});
  assert.deepEqual(
    [only.status, only.requirement, only.missing],
    ['확인 필요', undefined, undefined],
  );
});

test('open general supply without an income limit settles the row', () => {
  // soco-6942
  const special = [
    tier('청년 특별공급 1순위 100% 이하', { 1: 3813363, 2: 5866270 }),
    tier('청년 특별공급 3순위 120% 이하', { 1: 4576036, 2: 7039524 }, 120),
  ];
  const youth = { ...older, household_size: 1 };
  const born = { applicantBirthYear: 1996 };
  const row = (tiers, fields, conditions) => groupRow(tiers, fields, conditions);
  for (const label of ['기준 없음(일반공급)', '기준 없음(일반)']) {
    const income = [...special, blankTier(label)];
    for (const [fields, value] of [
      [youth, 9_000_000],
      [{}, 9_000_000],
      [{}, 3_000_000],
      [{}, null],
      [{ household_size: null }, 3_000_000],
    ]) {
      const open = row(income, fields, { ...born, assessedHouseholdIncomeKrw: value });
      assert.deepEqual(
        [open.status, open.reason, open.comparison, open.requirement, open.missing],
        ['적합', '일반공급은 소득 기준이 없어요', undefined, undefined, undefined],
      );
    }
    const fits = row(income, youth, { ...born, assessedHouseholdIncomeKrw: 3_500_000 });
    assert.deepEqual(verdict(fits), ['적합', 3813363]);
  }
  for (const label of [
    '기준 없음(청년 일반공급)',
    '기준 없음(공공분양 일반공급·기관추천 특별공급)',
    '기준 없음(전용 60㎡ 초과 일반공급)',
  ])
    assert.equal(
      row([...special, blankTier(label)], {}, { assessedHouseholdIncomeKrw: 9e6 }).status,
      '확인 필요',
      label,
    );
  // 일반공급에도 소득 기준을 적었으면 어느 쪽인지 알 수 없다
  const mixed = [
    ...special,
    tier('일반공급 100% 이하', { 2: 5e6 }),
    blankTier('기준 없음(일반공급)'),
  ];
  assert.equal(row(mixed, {}, { assessedHouseholdIncomeKrw: 9e6 }).status, '확인 필요');
});

test('a group joined to two-income couples keeps the tier for one income', () => {
  const row = (label, value = 9_000_000) =>
    groupRow(
      [tier('100% 이하', { 3: 8168429 }), tier(label, { 3: 9802115 }, 120)],
      { household_size: 3 },
      { assessedHouseholdIncomeKrw: value },
    ).status;
  for (const label of [
    '대학생·청년·맞벌이 신혼부부 120% 이하',
    '대학생·맞벌이 신혼부부 120% 이하',
    '청년, 맞벌이 신혼부부 120% 이하',
    '청년/맞벌이 신혼부부 120% 이하',
    '맞벌이 신혼부부·청년 120% 이하',
    '맞벌이 신혼부부·예비신혼부부 및 고령자 120% 이하',
    '신생아 가구 또는 맞벌이 120% 이하',
    '신생아 일반·추첨 및 맞벌이 구간 140% 이하',
  ]) {
    assert.equal(row(label), '확인 필요', label);
    assert.equal(row(label, 10_000_000), '부적합', label);
  }
  for (const label of [
    '신혼부부·생애최초·신생아 맞벌이 추첨공급 200% 이하(3인 이하는 3으로 표기)',
    '다자녀가구·노부모부양 우선공급 맞벌이 130%',
    '맞벌이 신혼부부·예비신혼부부 가산 130% 이하',
    '예비신혼부부·맞벌이 신혼부부 130% 이하',
  ])
    assert.equal(row(label), '부적합', label);
  // 다른 구간이 없어도 외벌이 가구의 적합 근거가 되지 않는다
  const alone = [tier('대학생·맞벌이 신혼부부 120% 이하', { 2: 9e6 }, 120)];
  assert.equal(groupRow(alone, {}, {}).status, '확인 필요');
});

test('income asks for the answer that decides the group', () => {
  const income = [
    tier('신혼부부 우선공급', { 1: 9e6, 2: 9e6 }),
    tier('신생아 우선공급', { 1: 12e6, 2: 12e6 }),
    blankTier('기준 없음(기관추천)'),
  ];
  const row = (fields, conditions) => {
    const { status, missing } = groupRow(income, fields, conditions);
    return [status, missing];
  };
  assert.deepEqual(row({ marriage_registered_on: null }), ['확인 필요', 'marriage_registered_on']);
  assert.deepEqual(row({ marriage_status: null, marriage_registered_on: null }), [
    '확인 필요',
    'marriage_status',
  ]);
  const over = { assessedHouseholdIncomeKrw: 10_000_000 };
  assert.deepEqual(row({}, { ...over, children: undefined }), ['확인 필요', 'children']);
  assert.deepEqual(row({}, { ...over, pregnant: undefined }), ['확인 필요', 'pregnant']);
  assert.deepEqual(row({}, over), ['확인 필요', undefined]);
  // 계층을 답하면 정해질 수 있어 소득과 가구원 수도 그대로 묻는다
  const blank = { marriage_status: null, marriage_registered_on: null };
  assert.equal(row(blank, { assessedHouseholdIncomeKrw: null })[1], 'assessedHouseholdIncomeKrw');
  assert.equal(row({ ...blank, household_size: null })[1], 'household_size');
  const youth = [tier('청년 특별공급', { 1: 9e6 }), blankTier('기준 없음(기관추천)')];
  const single = groupRow(
    youth,
    { ...older, household_size: 1 },
    { applicantBirthYear: undefined },
  );
  assert.deepEqual([single.status, single.missing], ['확인 필요', 'applicantBirthYear']);
});

test('general supply without other limits does not blur its own car limit', () => {
  const car = (assets, conditions) =>
    item('car', { assets }, couple({ household_size: 2 }, { ...childless, ...conditions }));
  const worth = (vehicleValueKrw) => ({ hasVehicle: true, vehicleValueKrw });
  // soco-6936, soco-6943, soco-6942
  for (const assets of [
    [asset('기준 없음(일반공급)', null, null), asset('일반공급 자동차', null, 45_420_000)],
    [
      asset('기준 없음(청년 일반공급)', null, null),
      asset('청년 일반공급 자동차가액', null, 45_420_000),
    ],
    [
      asset('청년 특별공급', 251_000_000, 45_420_000),
      asset('(예비)신혼부부 특별공급 자산기준표', 345_000_000, 45_420_000),
      asset('기준 없음(일반공급)', null, null),
      asset('일반공급 자동차', null, 45_420_000),
    ],
  ]) {
    assert.equal(car(assets, {}).status, '적합');
    assert.deepEqual(verdict(car(assets, worth(45_420_000))), ['적합', 45_420_000]);
    // 넘을 때는 지금처럼 확인이 필요하다
    assert.deepEqual(verdict(car(assets, worth(45_420_001))), ['확인 필요', undefined]);
    assert.equal(car(assets, { hasVehicle: null }).missing, 'hasVehicle');
  }
  // 자동차 기준을 적은 구간이 다른 유형이면 그대로 알 수 없다
  const other = [
    asset('기준 없음(일반공급)', null, null),
    asset('청년 특별공급', null, 45_420_000),
  ];
  assert.equal(car(other, {}).status, '확인 필요');
});

test('a tier joined to two-income couples by 및 or 또는 stays open for one income', () => {
  const row = (label, value = 9_000_000) =>
    groupRow(
      [tier('100% 이하', { 3: 8168429 }), tier(label, { 3: 9802115 }, 120)],
      { household_size: 3 },
      { assessedHouseholdIncomeKrw: value },
    ).status;
  for (const label of [
    '신혼부부 및 맞벌이 120% 이하',
    '일반·추첨 및 맞벌이 구간 120% 이하',
    '일반공급 및 맞벌이 120% 이하',
    '일반공급 또는 맞벌이 120% 이하',
    '우선공급(외벌이 및 맞벌이) 120% 이하',
    '청년ㆍ맞벌이 신혼부부 120% 이하',
    '맞벌이 신혼부부・청년 120% 이하',
    '맞벌이 신혼부부 120% 이하·청년 120% 이하',
    '청년과 맞벌이 신혼부부 120% 이하',
    '맞벌이 신혼부부와 청년 120% 이하',
  ])
    assert.equal(row(label), '확인 필요', label);
  for (const label of [
    '신혼부부·맞벌이 120% 이하',
    '맞벌이 신혼부부 120% 이하·예비신혼부부 120% 이하',
  ])
    assert.equal(row(label), '부적합', label);
});

test('a general supply tier is open when one of its stages is not for newborns', () => {
  const single = (label, value) =>
    verdict(
      groupRow(
        [tier(label, { 1: 7533763 }), tier('생애최초 일반공급 130%', { 1: 9793892 }, 130)],
        { ...older, household_size: 1 },
        { applicantBirthYear: 1979, assessedHouseholdIncomeKrw: value, dualIncome: null },
      ),
    );
  // lh-0000061222, sale-1535, sale-1533, sale-1536
  for (const label of [
    '일반공급(전용 60㎡ 이하) 신생아 우선공급·우선공급 100%',
    '일반공급 전용면적 60㎡ 이하 신생아 우선공급·우선공급(1순위자)·추첨공급',
    '일반공급 신생아 우선·우선공급 100% 이하',
    '일반공급 60㎡ 이하·생애최초 우선·신혼 우선·신생아 우선 100% 이하',
  ]) {
    assert.deepEqual(single(label, 1_000_000), ['적합', 7533763], label);
    assert.deepEqual(single(label, 8_000_000), ['확인 필요', undefined], label);
  }
  for (const label of [
    '일반공급 60㎡ 이하 신생아 우선공급(50%) 100% 이하',
    '일반공급 신생아 우선공급 100% 이하·맞벌이 140% 이하',
  ])
    assert.deepEqual(single(label, 1_000_000), ['확인 필요', undefined], label);
});

test('income asks a couple for the marriage date before a job question it cannot see', () => {
  // rent-21656, rent-21693, rent-21628
  const tiers = {
    21656: [
      tier('대학생·청년 계층 100% 이하(1인가구 120%, 2인가구 110%)', { 2: 6452897 }),
      tier('신혼부부·한부모가족 계층 100% 이하(2인가구 110%)', { 2: 6452897 }),
      tier('신혼부부 맞벌이 120% 이하(2인가구 130%)', { 2: 7626151 }, 120),
    ],
    21693: [
      tier('대학생·청년·고령자 2인 가구 110% 이하', { 2: 6452897 }, 110),
      tier('신혼부부·한부모가족 2인 가구 110% 이하', { 2: 6452897 }, 110),
      tier('맞벌이 신혼부부 2인 가구 130% 이하', { 2: 7626151 }, 130),
    ],
    21628: [
      tier('대학생·청년·신혼부부·한부모가족 110% 이하', { 2: 6452897 }, 110),
      tier('대학생·청년·맞벌이 신혼부부 120% 이하', { 2: 7039524 }, 120),
    ],
  };
  const undated = { marriage_registered_on: null };
  for (const [slug, income] of Object.entries(tiers))
    for (const dualIncome of [true, false]) {
      const row = groupRow(income, undated, { assessedHouseholdIncomeKrw: 4_000_000, dualIncome });
      assert.deepEqual([row.status, row.missing], ['확인 필요', 'marriage_registered_on'], slug);
    }
  // 부부에게는 하는 일을 묻지 않고, 혼자면 다른 답이 없을 때 묻는다
  const student = [tier('대학생 100% 이하', { 1: 5e6, 2: 5e6 })];
  assert.equal(groupRow(student, {}, {}).missing, undefined);
  const single = { ...older, household_size: 1 };
  assert.equal(groupRow(student, single, { applicantBirthYear: 2003 }).missing, 'employmentStatus');
  const both = [tier('대학생·청년 100% 이하', { 1: 5e6 })];
  assert.equal(
    groupRow(both, single, { applicantBirthYear: undefined }).missing,
    'applicantBirthYear',
  );
});

test('groups in other wordings are not open to everyone', () => {
  const only = (label, fields, conditions, others = []) =>
    groupRow([tier(label, { 1: 9e6, 2: 9e6 }), ...others], fields, conditions).status;
  const single = [{ ...older, household_size: 1 }, age45];
  for (const label of [
    '수급자·차상위 70% 이하',
    '철거민 특별공급 100% 이하',
    '보훈대상자 100% 이하',
    '주거약자 100% 이하',
    '산업단지 근로자 100% 이하',
    '만 65세 이상 100% 이하',
    '예비부부 100% 이하',
    '유자녀 가구 100% 이하',
    '북한이탈주민 100% 이하',
    '청년 매입임대 100% 이하',
    '신혼부부 전세임대 100% 이하',
    '신혼부부 제외 100% 이하',
    '신혼부부가 아닌 가구 100% 이하',
    '청년 외 100% 이하',
    '우선공급(신혼부부 제외) 100% 이하',
    '공공분양 특별공급 추첨공급 200%',
    '우선공급(장애인) 70%',
    '일반공급(신생아) 100%',
  ])
    assert.equal(only(label, ...single), '확인 필요', label);
  // 빼는 대상이 아닌 가구도 다른 요건이 있을 수 있어 확정하지 않는다
  assert.equal(only('청년 외 100% 이하'), '확인 필요');
  for (const label of [
    '도시근로자 70% 이하',
    '일반(맞벌이 아님) 100% 이하',
    '외벌이 100% 이하',
    '우선공급(1순위자)(30%) 100% 이하',
  ])
    assert.equal(only(label), '적합', label);
  assert.equal(only('수급자·차상위 70% 이하', {}, { lowIncomeEligible: true }), '적합');
  assert.equal(only('우선공급(신혼부부) 70%'), '적합');
  assert.equal(only('청년ㆍ신혼부부 100% 이하'), '적합');
  // 모든 구간이 함께 쓰는 주택 이름은 공고 이름이고, 일부에만 있으면 그 계층의 구간일 수 있다
  const name = '청년 창업특화주택 100% 이하';
  assert.equal(only(name, ...single), '적합');
  assert.equal(
    only(name, ...single, [tier('청년 창업특화주택 120% 이하', { 1: 95e5 }, 120)]),
    '적합',
  );
  assert.equal(only(name, ...single, [tier('고령자 120% 이하', { 1: 95e5 }, 120)]), '확인 필요');
});

test('a tier for engaged couples alone is not for married newlyweds', () => {
  const only = (label, fields) => groupRow([tier(label, { 2: 9e6 })], fields, {}).status;
  const engaged = { marriage_status: 'prospective', marriage_registered_on: null };
  assert.equal(only('예비신혼부부 100% 이하'), '확인 필요');
  assert.equal(only('예비신혼부부 100% 이하', engaged), '적합');
  for (const label of ['신혼부부·예비신혼부부 100% 이하', '(예비)신혼부부 100% 이하']) {
    assert.equal(only(label), '적합', label);
    assert.equal(only(label, engaged), '적합', label);
  }
});

test('a sale table that starts at three people covers smaller households', () => {
  // sale-1539 17쪽 표의 첫 칸은 "3인 이하"인데 3인 금액만 저장됐다.
  const income = [
    tier('신혼부부 특별공급 우선공급', { 3: 7533763, 4: 8802202 }),
    tier('신혼부부 특별공급 우선공급 맞벌이', { 3: 9040516, 4: 10562642 }, 120),
  ];
  const incomeOf = (facts, fields, conditions) =>
    assessHousingNotice({ ...lh, income, ...facts }, couple(fields, conditions), asOf).items.find(
      ({ key }) => key === 'income',
    );
  const mine = { assessedHouseholdIncomeKrw: 9_040_516, dualIncome: true };
  const sale = { tenure: '분양' };

  const met = incomeOf(sale, { household_size: 2 }, mine);
  assert.equal(met.status, '적합');
  assert.equal(met.comparison.limit, 9_040_516);
  assert.equal(
    incomeOf(sale, { household_size: 2 }, { ...mine, assessedHouseholdIncomeKrw: 9_040_517 })
      .status,
    '부적합',
  );
  // 4인 금액은 그대로 쓴다.
  assert.equal(incomeOf(sale, { household_size: 4 }, mine).comparison.limit, 10_562_642);
  // 임대는 1·2인에 가산하는 다른 구간이 있어 채우지 않는다.
  assert.equal(incomeOf({}, { household_size: 2 }, mine).status, '확인 필요');
  // 분양이라도 2인 금액이 어딘가 적혀 있으면 표가 "3인 이하"가 아니다.
  const split = [...income, tier('2인 가구 110% 이하', { 2: 6452897 }, 110)];
  assert.notEqual(
    incomeOf({ ...sale, income: split }, { household_size: 2 }, mine).comparison?.limit,
    9_040_516,
  );
});

test('a limit for a household of two does not prove that a larger household fits', () => {
  // rent-21698. 3인부터는 2023. 3. 28. 이후 태어난 자녀가 있을 때만 가산한 금액을 쓴다.
  const facts = {
    ...lh,
    income: [
      tier('100% 이하', { 3: 8168429, 4: 8802202 }),
      tier('110% 이하(2인 가구 등)', { 2: 6452897, 3: 8985272, 4: 9682422 }, 110),
      tier('맞벌이 120% 이하', { 2: 7039524, 3: 9802115, 4: 10562642 }, 120),
      tier('맞벌이 130% 이하(2인 가구 등)', { 2: 7626151, 3: 10618958, 4: 11442863 }, 130),
      tier('맞벌이 출산자녀 가산 140% 이하', { 3: 11435801, 4: 12323083 }, 140),
    ],
  };
  const income = (household_size, dualIncome, assessedHouseholdIncomeKrw, children = []) => {
    const { items } = assessHousingNotice(
      facts,
      {
        desired_regions: [],
        marriage_status: 'married',
        marriage_registered_on: '2023-12-01',
        household_size,
        housing_conditions: { dualIncome, assessedHouseholdIncomeKrw, children, pregnant: false },
      },
      asOf,
    );
    const { status, comparison } = items.find(({ key }) => key === 'income');
    return [status, comparison?.limit];
  };
  for (const children of [[], [{ bornOn: '2021-05-01' }]]) {
    assert.deepEqual(income(3, true, 10_400_000, children), ['확인 필요', undefined]);
    assert.deepEqual(income(3, false, 8_800_000, children), ['확인 필요', undefined]);
  }
  assert.deepEqual(income(3, true, 9_800_000), ['적합', 9_802_115]);
  assert.deepEqual(income(3, false, 8_100_000), ['적합', 8_168_429]);
  assert.deepEqual(income(2, true, 7_600_000), ['적합', 7_626_151]);
  assert.deepEqual(income(2, false, 6_400_000), ['적합', 6_452_897]);
  assert.deepEqual(income(3, true, 11_500_000), ['부적합', 11_435_801]);
});
