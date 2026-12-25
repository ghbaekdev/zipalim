import assert from 'node:assert/strict';
import test from 'node:test';

import { raisesIncomeForBirths, withBirthRelief } from './birthRelief.ts';

const source = { documentHash: 'x', page: 1 };
const text = (value) => ({ type: 'text', text: value });
const list = (...items) => ({ type: 'list', items });
const table = (rows, caption = null) => ({ type: 'table', caption, headers: ['구분'], rows });
const states = (blocks, assets = []) =>
  raisesIncomeForBirths({
    sections: [{ id: 'incomeAssets', title: '소득·자산', source, blocks }],
    facts: { assets: assets.map((label) => ({ label })) },
  });

test('출생 자녀가 있으면 소득 기준을 올린다고 적은 공고를 알아본다', () => {
  const notices = {
    'sale-1534': list(
      '2023년 3월 28일 이후 출생한 자녀(태아 포함)가 1명이면 소득·자산 기준이 10%p, 2명 이상이면 20%p 완화돼요. 관련 서류를 내야 인정받아요.',
    ),
    'sale-1539': list(
      '2023년 3월 28일 이후 출생한 자녀가 1명이면 소득·자산 기준이 10%p, 2명 이상이면 20%p 완화돼요. 관련 서류를 내야 인정받아요.',
    ),
    'rent-21681': list(
      '소득 기준 가산: 2인 가구는 10%, 출산자녀 1인은 10%, 출산자녀 2인 이상은 20%를 더해요.',
    ),
    'rent-21692': text(
      '소득 기준은 가구원 수와 출산자녀 수에 따라 가산돼요. 1인 가구는 20%, 2인 가구는 10% 가산되고, 출산자녀 1인은 10%, 2인 이상은 20% 가산돼요.',
    ),
    'rent-21693': list(
      '출산자녀(2023.3.28. 이후 출산, 입양·태아 포함)가 1명이면 소득·자산 기준이 10%, 2명 이상이면 20% 가산돼요. 가산이 겹치면 합산해 적용해요.',
    ),
    'rent-21698': text(
      '출산자녀가 1명이면 소득·자산 기준이 10%, 2명 이상이면 20% 가산돼요. 1인 가구는 소득기준 20%, 2인 가구는 10% 가산이 적용돼요.',
    ),
    'sh-315155': list(
      '2023년 3월 28일 이후 출생 자녀가 있으면 소득기준이 10%p 또는 20%p 가산돼요. 맞벌이 기준에는 중복 적용되지 않아요.',
    ),
    'sh-315316': list(
      '2023년 3월 28일 이후 출생 자녀가 있으면 자녀 수에 따라 소득·자산 기준이 10%p 또는 20%p 가산돼요.',
    ),
    'lh-2015122300021213': table(
      [['행복주택(신혼부부·한부모)', '2인', '1인', '120%']],
      '출생자녀 가산에 따른 최종 소득·자산기준',
    ),
    // 표의 한 줄에 나뉘어 적힌 경우
    'rent-21692 표': table([
      ['소득', '월평균소득의 100% 이하예요. 출산자녀 수에 따라 가산이 적용돼요.'],
    ]),
  };
  for (const [name, block] of Object.entries(notices)) assert.equal(states([block]), true, name);
});

test('가구원 수 가산, 자산만의 완화, 재계약 안내는 출생 자녀의 소득 완화가 아니다', () => {
  const notices = {
    'gh-apply-01-949': text('1인 가구는 20%p, 2인 가구는 10%p를 가산한 금액이에요.'),
    'lh-2015122300021213': text(
      '소득기준은 월평균 소득의 100% 이하예요. 가구원수가 1인이면 20%, 2인이면 10%를 가산해 적용해요.',
    ),
    'rent-21681': list(
      '자산 기준 가산: 출산자녀 1인은 10%, 출산자녀 2인 이상은 20%를 더해요.',
      '출산자녀는 2023.3.28. 이후 출산한 자녀(입양자녀와 태아 포함)를 말해요.',
    ),
    'sh-315160': list(
      '갱신할 때 소득기준을 넘으면 보증금이 할증되거나 퇴거할 수 있어요. 공고 이후 출산한 가구는 재계약 때 소득·자산 기준을 적용하지 않아요.',
      '공고 이후 출산한 가구는 재계약할 때 소득 기준이 완화돼요.',
    ),
    'sh-315160 표': table([['2023. 3. 28. 이후 출생한 자녀 2명 이상', '79,400만원']]),
    부정문: text('출생 자녀가 있어도 소득 기준은 완화되지 않아요.'),
    배점: text('출산 가구는 소득과 관계없이 가산점을 받아요.'),
  };
  for (const [name, block] of Object.entries(notices)) assert.equal(states([block]), false, name);
  assert.equal(states([], ['2023. 3. 28. 이후 출생 자녀 1명']), false);
  assert.equal(states([]), false);
});

test('표에서 다른 줄의 소득과 출산은 잇지 않는다', () => {
  assert.equal(
    states([
      table([
        ['소득', '월평균소득의 100% 이하예요.'],
        ['자산', '출산자녀 수에 따라 가산이 적용돼요.'],
      ]),
    ]),
    false,
  );
});

// rent-21693 신혼부부 계층, 외벌이 기준
const facts = (labels = ['신혼부부 계층'], percent = 100) => ({
  tenure: '월세',
  targetGroups: ['신혼부부'],
  income: labels.map((label) => ({
    label,
    percent,
    basis: '도시근로자 월평균소득',
    monthlyLimitKrwByHouseholdSize: { 2: 6_452_897, 3: 8_168_429, 4: 8_802_202 },
    source,
  })),
});
const REASON = '출산 가구는 소득 기준이 올라가요. 공고에서 확인해 주세요';
const over = {
  key: 'income',
  label: '소득',
  status: '부적합',
  reason: '3인 기준',
  requirement: '월 816만원 이하',
  mine: '월 900만원',
};
const relief = (income, conditions = {}, size = 3, rules = facts()) =>
  withBirthRelief(
    { ...over, comparison: { value: income, limit: 8_168_429 } },
    rules,
    {
      desired_regions: [],
      marriage_status: 'married',
      marriage_registered_on: '2023-05-01',
      household_size: size,
      housing_conditions: {
        assessedHouseholdIncomeKrw: income,
        dualIncome: false,
        pregnant: false,
        children: [{ bornOn: '2026-02' }],
        ...conditions,
      },
    },
    '2026-12-25',
  );
const isRelieved = (...input) => relief(...input).status === '확인 필요';

test('올린 한도 안이면 확인 필요로 바꾸고 비교 숫자를 뺀다', () => {
  // 공고문의 110%는 8,985,272원
  assert.deepEqual(relief(8_985_272), {
    key: 'income',
    label: '소득',
    status: '확인 필요',
    reason: REASON,
    requirement: '월 816만원 이하',
    mine: '월 900만원',
    comparison: undefined,
  });
  assert.equal(isRelieved(8_985_273), false);
});

test('2023년 3월 28일 이후 자녀만 세고, 그 전 자녀가 함께 있으면 20%p를 더한다', () => {
  const born = (...dates) => ({ children: dates.map((bornOn) => ({ bornOn })) });
  assert.equal(isRelieved(8_500_000, born('2023-02')), false);
  assert.equal(isRelieved(8_500_000, born('2023-03-27')), false);
  assert.equal(isRelieved(8_500_000, born('2023-03-28')), true);
  // 태어난 달만 알면 28일 이후일 수 있다.
  assert.equal(isRelieved(8_500_000, born('2023-03')), true);
  // 120%는 9,802,115원
  assert.equal(isRelieved(9_800_000, born('2026-02')), false);
  assert.equal(isRelieved(9_800_000, born('2026-02', '2025-01')), true);
  assert.equal(isRelieved(9_800_000, born('2026-02', '2019-01')), true);
  assert.equal(isRelieved(9_900_000, born('2026-02', '2019-01')), false);
  assert.equal(isRelieved(9_800_000, born('2018-02', '2019-01')), false);
});

test('자녀가 없으면 그대로 두고, 자녀나 임신을 모르면 확인하게 한다', () => {
  const none = { children: [] };
  assert.equal(isRelieved(8_500_000, none), false);
  assert.equal(isRelieved(8_500_000, { children: null }), true);
  assert.equal(isRelieved(8_500_000, { ...none, pregnant: null }), true);
  assert.equal(isRelieved(8_500_000, { children: [{ bornOn: null }] }), true);
});

test('태아는 가구원으로도 센다', () => {
  // 3인이 되면 100%가 8,168,429원이고 10%p를 더하면 8,985,272원
  const pregnant = { children: [], pregnant: true };
  assert.equal(isRelieved(8_900_000, pregnant, 2), true);
  assert.equal(isRelieved(9_000_000, pregnant, 2), false);
});

test('올린 구간이 이미 표에 있거나 소득이 부적합이 아니면 바꾸지 않는다', () => {
  assert.equal(isRelieved(8_500_000, {}, 3, facts(['110% 이하(출생 자녀 1명)'])), false);
  assert.equal(isRelieved(8_500_000, {}, 3, facts(['출산자녀 가산 110% 이하'])), false);
  const fits = { ...over, status: '적합' };
  assert.equal(withBirthRelief(fits, facts(), { housing_conditions: {} }, '2026-12-25'), fits);
});

test('100% 금액을 구할 수 없으면 확인하게 한다', () => {
  assert.equal(isRelieved(20_000_000, {}, 3, facts(undefined, null)), true);
  assert.equal(isRelieved(20_000_000), false);
});

// rent-21698. 올린 구간은 맞벌이에만 있고, 외벌이의 상한은 110%다.
const RENT_21698 = [
  ['100% 이하', 100, { 3: 8_168_429, 4: 8_802_202 }],
  ['110% 이하(2인 가구 등)', 110, { 2: 6_452_897, 3: 8_985_272, 4: 9_682_422 }],
  ['맞벌이 120% 이하', 120, { 2: 7_039_524, 3: 9_802_115, 4: 10_562_642 }],
  ['맞벌이 130% 이하(2인 가구 등)', 130, { 2: 7_626_151, 3: 10_618_958, 4: 11_442_863 }],
  ['맞벌이 출산자녀 가산 140% 이하', 140, { 3: 11_435_801, 4: 12_323_083 }],
];
const dualOnly = {
  ...facts(),
  income: RENT_21698.map(([label, percent, monthlyLimitKrwByHouseholdSize]) => ({
    label,
    percent,
    basis: '도시근로자 월평균소득',
    monthlyLimitKrwByHouseholdSize,
    source,
  })),
};

test('rent-21698: 올린 구간이 맞벌이에만 있으면 외벌이에도 가산을 더해 본다', () => {
  const two = { children: [{ bornOn: '2026-02' }, { bornOn: '2024-06' }] };
  assert.equal(isRelieved(9_000_000, {}, 3, dualOnly), true);
  assert.equal(isRelieved(9_500_000, {}, 3, dualOnly), true);
  assert.equal(isRelieved(9_802_115, {}, 3, dualOnly), true);
  assert.equal(isRelieved(9_802_116, {}, 3, dualOnly), false);
  // 공고문의 4인 외벌이 120%는 10,562,642원
  assert.equal(isRelieved(10_562_642, two, 4, dualOnly), true);
  assert.equal(isRelieved(9_000_000, { children: [] }, 3, dualOnly), false);
  assert.equal(isRelieved(9_000_000, { children: [{ bornOn: '2020-05' }] }, 3, dualOnly), false);
});

test('rent-21698: 맞벌이는 표에 적힌 올린 구간까지만 본다', () => {
  const dual = { dualIncome: true };
  assert.equal(isRelieved(11_500_000, dual, 3, dualOnly), false);
  assert.equal(isRelieved(11_500_000, { ...dual, pregnant: null }, 3, dualOnly), false);
  // 맞벌이인지 모르면 맞벌이 구간도 우리 구간일 수 있다.
  assert.equal(isRelieved(11_500_000, { dualIncome: null }, 3, dualOnly), false);
});

test('혼자 살면 자녀를 답하지 않아도 2인부터 적힌 올린 구간을 우리 구간으로 본다', () => {
  // sh-315155 60㎡ 이하
  const listed = facts(['105% 이하'], 105);
  listed.income[0].monthlyLimitKrwByHouseholdSize = { 1: 4_004_031, 2: 6_159_584 };
  const [born] = facts(['115% 이하(2023년 3월 28일 이후 출생 자녀 1명)'], 115).income;
  listed.income.push({ ...born, monthlyLimitKrwByHouseholdSize: { 2: 6_746_211 } });
  const alone = { children: null, dualIncome: null };
  assert.equal(isRelieved(4_200_000, alone, 1, listed), false);
});
