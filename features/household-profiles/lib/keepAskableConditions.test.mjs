import assert from 'node:assert/strict';
import { test } from 'node:test';

import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { keepAskableConditions } from './keepAskableConditions.ts';

const facts = {
  tenure: '월세',
  regions: [],
  targetGroups: ['대학생', '청년'],
  application: { opensAt: null, closesAt: null, methods: [] },
  income: [],
  assets: [],
  ageRange: null,
  marriage: null,
  homelessRequired: true,
  subscriptionAccount: { required: false, minPayments: null },
  residency: null,
};
const profile = (fields, conditions) => ({
  desired_regions: [],
  applicant_residence_province: null,
  applicant_residence_district: null,
  applicant_residence_since: null,
  partner_residence_province: null,
  partner_residence_district: null,
  partner_residence_since: null,
  marriage_status: 'married',
  marriage_registered_on: '2024-05-01',
  household_size: 2,
  ...fields,
  housing_conditions: { applicantBirthYear: 1994, partnerBirthYear: 1995, ...conditions },
});
const missing = (person, targetGroups = facts.targetGroups) => {
  const assess = assessHousingNotice({ ...facts, targetGroups }, person, '2026-12-24');
  const kept = keepAskableConditions(assess, person);
  assert.equal(kept.status, assess.status);
  const of = ({ items }, key) => items.find((item) => item.key === key).missing;
  return { before: of(assess, 'target'), target: of(kept, 'target'), home: of(kept, 'homeless') };
};

test('부부에게 묻지 않는 하는 일은 빼고, 물을 수 있는 조건은 남긴다', () => {
  for (const marriage_status of ['married', 'prospective'])
    assert.deepEqual(missing(profile({ marriage_status })), {
      before: 'employmentStatus',
      target: undefined,
      home: 'householdHomeOwnership',
    });
});

test('미혼에게는 청년 나이일 때만 하는 일을 묻는다', () => {
  const year = new Date().getFullYear();
  const single = (age) =>
    missing(profile({ marriage_status: 'other' }, { applicantBirthYear: year - age }), ['대학생']);
  assert.equal(single(30).target, 'employmentStatus');
  assert.equal(single(50).before, 'employmentStatus');
  assert.equal(single(50).target, undefined);
});
