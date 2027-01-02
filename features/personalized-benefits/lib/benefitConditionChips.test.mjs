import assert from 'node:assert/strict';
import test from 'node:test';

import { benefitConditionChips } from './benefitConditionChips.ts';

const profile = (patch) => ({
  applicant_residence_province: null,
  applicant_residence_district: null,
  partner_residence_province: null,
  partner_residence_district: null,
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

test('a partner living elsewhere gets a chip because their local benefits are listed too', () => {
  assert.deepEqual(
    benefitConditionChips(
      profile({
        applicant_residence_province: '경기도',
        applicant_residence_district: '하남시',
        partner_residence_province: '부산광역시',
        partner_residence_district: '중구',
      }),
    ),
    ['경기도 하남시 거주', '배우자 부산광역시 중구 거주'],
  );
});

test('a couple at the same address shows it once', () => {
  assert.deepEqual(
    benefitConditionChips(
      profile({
        applicant_residence_province: '경기도',
        applicant_residence_district: '하남시',
        partner_residence_province: '경기도',
        partner_residence_district: '하남시',
      }),
    ),
    ['경기도 하남시 거주'],
  );
});

test('only the missing side is called missing when the partner address is known', () => {
  assert.deepEqual(
    benefitConditionChips(
      profile({ partner_residence_province: '부산광역시', partner_residence_district: '중구' }),
    ),
    ['본인 거주지 미입력', '배우자 부산광역시 중구 거주'],
  );
});
