import assert from 'node:assert/strict';
import test from 'node:test';

import { conditionLine, conditionSummary } from './conditionSummary.ts';

const value = (step, key, profile) =>
  conditionSummary(profile, step).find((answer) => answer.key === key)?.value;

test('amounts are read in 억 and 만', () => {
  const profile = {
    housing_conditions: { totalAssetsKrw: 345_000_000, assessedHouseholdIncomeKrw: 0 },
  };
  assert.equal(value(6, 'totalAssetsKrw', profile), '3억 4,500만원');
  assert.equal(value(5, 'assessedHouseholdIncomeKrw', profile), '0원');
  assert.equal(value(6, 'vehicleValueKrw', profile), '미입력');
});

test('children distinguish none, an unknown birth month, and no answer', () => {
  const children = (value) => ({ housing_conditions: { children: value } });
  assert.equal(value(4, 'children', children([])), '없음');
  assert.equal(
    value(4, 'children', children([{ bornOn: '2024-02-29' }, { bornOn: null }])),
    '2024-02-29 출생, 출생 연월 모름',
  );
  assert.equal(value(4, 'children', null), '미입력');
});

test('labels each answer by its own question', () => {
  const values = (profile, step) => conditionSummary(profile, step).map(({ value }) => value);
  assert.deepEqual(values({ marriage_status: 'other' }, 1), ['미혼']);
  assert.deepEqual(values({ marriage_status: 'married' }, 1), ['혼인신고 함']);
});

test('a condition line shows a lone answer bare and joins several with their names', () => {
  assert.equal(
    conditionLine({ desired_regions: ['서울특별시', '경기도|성남시'] }, 0),
    '서울특별시, 경기도 성남시',
  );
  assert.equal(conditionLine({}, 0), null);
  const line = conditionLine(
    { household_size: 2, housing_conditions: { applicantBirthYear: 1994 } },
    3,
  );
  assert.equal(line, '가구원 수 2명 · 본인 출생 연도 1994년');
});

test('the home answer is one line, even when it only says the household owns one', () => {
  const line = (housing_conditions) =>
    conditionSummary({ housing_conditions }, 5).find(({ label }) => label === '주택 소유').value;
  assert.equal(
    conditionSummary({ housing_conditions: {} }, 5).filter(({ label }) => label === '주택 소유')
      .length,
    1,
  );
  assert.equal(line({}), '미입력');
  assert.equal(line({ householdHomeOwnership: 'not_owned' }), '모두 무주택');
  assert.equal(line({ householdHomeOwnership: 'owned' }), '세대에 집 있음');
  const owned = { householdHomeOwnership: 'owned' };
  assert.equal(line({ ...owned, applicantHomeOwnership: 'not_owned' }), '가족 집만 있음');
  assert.equal(line({ ...owned, applicantHomeOwnership: 'owned' }), '내 집 있음');
});
