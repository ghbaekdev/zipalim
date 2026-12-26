import assert from 'node:assert/strict';
import test from 'node:test';

import { meetsRequirement, openSelfChecks, requirementsOf } from './trackRequirements.ts';

const asOf = '2026-12-25';
const couple = (conditions = {}, fields = {}) => ({
  desired_regions: [],
  marriage_status: 'married',
  marriage_registered_on: '2023-12-01',
  household_size: 2,
  housing_conditions: {
    applicantBirthYear: 1994,
    partnerBirthYear: 1995,
    children: [],
    pregnant: false,
    ...conditions,
  },
  ...fields,
});
const single = (conditions = {}) =>
  couple(
    { applicantBirthYear: 1997, partnerBirthYear: undefined, ...conditions },
    { marriage_status: 'other', marriage_registered_on: null, household_size: 1 },
  );
const engaged = couple({}, { marriage_status: 'prospective', marriage_registered_on: null });
const unsaved = couple(
  { children: undefined, pregnant: undefined, applicantBirthYear: undefined },
  { marriage_status: null, marriage_registered_on: null },
);
const withChildren = (...births) => couple({ children: births.map((bornOn) => ({ bornOn })) });
const meets = (requirement, profile, years = null) =>
  meetsRequirement(requirement, profile, asOf, years);

test('newlyweds are judged by the years the track allows', () => {
  assert.equal(meets('신혼부부', couple(), 7), true);
  assert.equal(meets('신혼부부', couple({}, { marriage_registered_on: '2016-01-01' }), 7), false);
  assert.equal(meets('신혼부부', couple({}, { marriage_registered_on: null }), 7), null);
  assert.equal(meets('신혼부부', single(), 7), false);
  // 기간을 적지 않은 공고에서 흔한 기준인 7년은 적합의 근거로만 쓴다.
  assert.equal(meets('신혼부부', couple()), true);
  assert.equal(meets('신혼부부', couple({}, { marriage_registered_on: '2016-01-01' })), null);
});

test('engaged couples, single parents and married people', () => {
  assert.deepEqual(
    [engaged, couple(), unsaved].map((profile) => meets('예비신혼부부', profile)),
    [true, false, null],
  );
  // 한부모가족인지는 묻지 않아 자녀가 있는 혼자인 사람도 확정하지 않는다.
  assert.deepEqual(
    [couple(), single(), single({ children: [{ bornOn: '2024-01' }] }), unsaved].map((profile) =>
      meets('한부모가족', profile),
    ),
    [false, false, null, null],
  );
  assert.deepEqual(
    [couple(), engaged, single(), unsaved].map((profile) => meets('혼인 중', profile)),
    [true, false, false, null],
  );
});

test('children are judged by their birthdays', () => {
  const under7 = (profile) => meets('6세 이하 자녀', profile);
  assert.equal(under7(withChildren('2019-12-26')), true);
  assert.equal(under7(withChildren('2019-12-25')), false);
  assert.equal(under7(withChildren('2019-12')), null);
  assert.equal(under7(withChildren(null)), null);
  assert.equal(under7(couple()), false);

  const under2 = (profile) => meets('2세 미만 자녀', profile);
  assert.equal(under2(withChildren('2025-10')), true);
  assert.equal(under2(couple({ pregnant: true })), true);
  assert.equal(under2(withChildren('2022-01')), false);
  assert.equal(under2(withChildren(null)), null);

  const twoMinors = (profile) => meets('미성년 자녀 2명 이상', profile);
  assert.equal(twoMinors(withChildren('2020-01', '2022-01')), true);
  assert.equal(twoMinors(withChildren('2025-01')), false);
  assert.equal(twoMinors(withChildren('2001-01', '2022-01')), false);
  assert.equal(twoMinors(withChildren('2020-01', null)), null);
  assert.equal(twoMinors(unsaved), null);
});

test('an adult child may be married', () => {
  const unmarried = (profile) => meets('미혼 자녀', profile);
  assert.equal(unmarried(withChildren('2020-01')), true);
  assert.equal(unmarried(couple()), false);
  assert.equal(unmarried(withChildren('2000-01')), null);
});

test('single youths and seniors are judged by marriage and age', () => {
  assert.equal(meets('미혼 청년', single()), true);
  assert.equal(meets('미혼 청년', couple()), false);
  assert.equal(meets('미혼 청년', engaged), null);
  assert.equal(meets('미혼 청년', single({ applicantBirthYear: undefined })), null);
  assert.equal(meets('고령자', single({ applicantBirthYear: 1955 })), true);
  assert.equal(meets('고령자', couple()), false);
  assert.equal(meets('고령자', single({ applicantBirthYear: undefined })), null);
});

test('what we never ask counts as not meeting it', () => {
  assert.equal(meets('부모 부양', couple()), false);
  assert.equal(meets('기관 추천', couple()), false);
});

test('the name of a track fills in what its requirements left out', () => {
  const read = (name, requiresAny = []) => requirementsOf({ name, requiresAny });
  assert.deepEqual(read('청년 특별공급'), ['미혼 청년']);
  assert.deepEqual(read('대학생 계층'), ['미혼 청년']);
  assert.deepEqual(read('청년 계층', ['미혼 청년']), ['미혼 청년']);
  assert.deepEqual(read('청년 또는 신혼 일반공급', ['신혼부부', '예비신혼부부']), [
    '신혼부부',
    '예비신혼부부',
    '미혼 청년',
  ]);
  assert.deepEqual(read('청년/신혼부부 일반공급'), ['미혼 청년', '신혼부부', '예비신혼부부']);
  assert.deepEqual(read('청년안심주택 일반공급'), []);
  assert.deepEqual(read('사전청약 당첨자'), ['기관 추천']);
  // 사전청약 신혼부부 유형도 당첨자가 아니면 신청할 수 없다.
  assert.deepEqual(read('사전청약 신혼부부', ['신혼부부']), ['기관 추천']);
  assert.deepEqual(read('일반공급'), []);
});

const track = (selfChecks, fields = {}) => ({
  name: '일반공급',
  requiresAny: [],
  maxMarriageYears: null,
  subscription: null,
  selfChecks,
  ...fields,
});
const item = (key, status) => ({ key, label: key, status, reason: '' });
const open = (text, profile, { items = [], ...fields } = {}) =>
  openSelfChecks(track([text], fields), items, profile, asOf).length > 0;

test('a check that repeats what we compared is not left open', () => {
  assert.equal(open('혼인 중이 아니어야 해요', single()), false);
  assert.equal(open('혼인 중이 아니어야 해요', engaged), true);
  const years = { requiresAny: ['신혼부부'], maxMarriageYears: 7 };
  const period = '혼인 합산 기간 7년 이내이거나 만 6세 이하 자녀가 있어야 해요';
  assert.equal(open(period, couple(), years), false);
  assert.equal(open(period, couple({}, { marriage_registered_on: null }), years), true);
  assert.equal(open('2세 미만 자녀가 있어야 해요', withChildren('2025-10')), false);
  assert.equal(open('2세 미만 자녀가 있어야 해요', couple()), true);
  assert.equal(
    open('19세 미만 자녀가 2명 이상 있어야 해요', withChildren('2020-01', '2022-01')),
    false,
  );
  assert.equal(open('만 65세 이상이어야 해요', single({ applicantBirthYear: 1955 })), false);
  assert.equal(open('만 65세 이상이어야 해요', single()), true);
});

test('a check about cars or the savings account needs an actual comparison', () => {
  const ban = '자동차를 소유하고 있으면 안 돼요';
  assert.equal(open(ban, single({ hasVehicle: false })), false);
  assert.equal(open(ban, single()), true);
  // 가액 기준에 맞아도 자동차가 있으면 이 조건에는 맞지 않는다.
  assert.equal(open(ban, single({ hasVehicle: true }), { items: [item('car', '적합')] }), true);
  const joined = '입주 전까지 청약통장 가입을 증명해야 해요';
  assert.equal(open(joined, single({ hasHousingSubscription: true })), false);
  assert.equal(open(joined, single()), true);
  const paid = '청약통장에 24회 이상 납입해야 해요';
  const account = { hasHousingSubscription: true };
  assert.equal(open(paid, single({ ...account, subscriptionPayments: 24 })), false);
  assert.equal(open(paid, single({ ...account, subscriptionPayments: 12 })), true);
  assert.equal(open('청약통장에 24개월 이상 가입해야 해요', single(account)), true);
});

test('a home owned before, savings and unknown sentences stay open', () => {
  const profile = couple(
    { hasHousingSubscription: true, subscriptionPayments: 24, householdHomeOwnership: 'not_owned' },
    {},
  );
  for (const text of [
    '세대 전원이 과거 주택을 소유한 적이 없어야 해요',
    '신청자와 배우자는 최근 5년 동안 주택을 소유한 적이 없어야 해요',
    '청약통장 저축액이 600만원 이상이어야 해요',
    '피부양자와 그 배우자도 무주택이어야 해요',
    '신청자 본인이 과천시에 거주해야 해요',
    '혼인 중이 아니고 과천시에 거주해야 해요',
    '만 65세 이상·장애인 등 주거약자에 해당해야 해요',
  ])
    assert.equal(open(text, profile, { items: [item('homeless', '적합')] }), true, text);
  assert.equal(
    open('세대원 모두 무주택이어야 해요', profile, { items: [item('homeless', '적합')] }),
    false,
  );
});

test('a check for another household only counts when it may be mine', () => {
  const parent = '한부모가족은 6세 이하 자녀가 있어야 해요';
  assert.equal(open(parent, couple()), false);
  assert.equal(open(parent, single({ children: [{ bornOn: '2024-01' }] })), true);
  assert.equal(open(parent, unsaved), true);
  const proof = '예비신혼부부는 입주 전까지 혼인을 증명해야 해요';
  assert.equal(open(proof, couple()), false);
  assert.equal(open(proof, engaged), true);
  assert.equal(open(proof, unsaved), true);
  // 신혼부부에게 걸리는 문장은 신혼부부라면 내용까지 보고, 아니면 보지 않는다.
  assert.equal(open('신혼부부는 무주택 기간이 3년 이상이어야 해요', single()), false);
  assert.equal(open('신혼부부는 무주택 기간이 3년 이상이어야 해요', couple()), true);
  assert.equal(open('1인 가구는 신청할 수 없어요', couple()), false);
  assert.equal(open('1인 가구는 신청할 수 없어요', single()), true);
});

test('how winners are picked, how to apply and real estate do not leave a track open', () => {
  for (const text of [
    '신생아 우선공급 단계는 2세 미만 자녀가 있어야 해요',
    '신생아 우선공급 50%는 2세 미만 자녀가 있는 분 대상이에요',
    '1순위는 청약통장 12개월·12회 이상이에요',
    '거주지나 소득 근거지에 따라 1~3순위가 정해져요',
    '신혼부부는 부부 중 1명만 대표로 신청해요',
    '부동산이 2억 1,550만원 이하여야 해요',
  ])
    assert.equal(open(text, couple()), false, text);
});
