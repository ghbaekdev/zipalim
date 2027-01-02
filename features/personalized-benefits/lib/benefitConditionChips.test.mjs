import assert from 'node:assert/strict';
import test from 'node:test';

import { benefitConditionChips } from './benefitConditionChips.ts';

const profile = (patch) => ({
  applicant_residence_province: null,
  applicant_residence_district: null,
  marriage_status: null,
  household_size: null,
  ...patch,
});

test('home address, marriage and household size become chips in that order', () => {
  assert.deepEqual(
    benefitConditionChips(
      profile({
        applicant_residence_province: '경기도',
        applicant_residence_district: '하남시',
        marriage_status: 'married',
        household_size: 2,
      }),
    ),
    ['경기도 하남시 거주', '기혼', '2인 가구'],
  );
});

test('a province without a district still shows as the home address', () => {
  assert.deepEqual(
    benefitConditionChips(profile({ applicant_residence_province: '세종특별자치시' })),
    ['세종특별자치시 거주'],
  );
});

test('a missing address is pointed out because local benefits depend on it', () => {
  assert.deepEqual(benefitConditionChips(profile({ marriage_status: 'other' })), [
    '거주지 미입력',
    '미혼',
  ]);
});
