import assert from 'node:assert/strict';
import test from 'node:test';

import regions from '../../../data/regions.json' with { type: 'json' };
import {
  married,
  prospective,
  singleOlder,
  singleYouth,
} from '../../../entities/household-profiles/lib/testProfiles.fixture.mjs';
import {
  changedConditionFields,
  conditionGroupsFor,
  conditionSteps,
  mergeConditionProfile,
  readConditionGroup,
  readConditionStep,
  rebaseConditionDraft,
  resumeConditionStep,
  skipConditionStep,
  youthConditionsApply,
} from './conditionDraft.ts';
import { conditionSummary } from './conditionSummary.ts';

test('validates only the submitted question and preserves an explicit zero amount', () => {
  const form = new FormData();
  form.set('household_size', 'invalid');
  form.set('housing_conditions', '{"totalAssetsKrw":0,"assessedHouseholdIncomeKrw":-1}');
  const result = readConditionStep(6, form, regions);
  assert.equal(result.error, null);
  assert.deepEqual(result.patch, { housing_conditions: { totalAssetsKrw: 0 } });
});

test('removes only answers dependent on a changed marriage status', () => {
  const result = mergeConditionProfile(
    {
      marriage_status: 'married',
      partner_residence_province: '경기도',
      marriage_registered_on: '2025-01-01',
      household_size: 2,
    },
    { marriage_status: 'other' },
  );
  assert.equal(result.profile.partner_residence_province, null);
  assert.equal(result.profile.marriage_registered_on, null);
  assert.equal(result.profile.household_size, 2);
  assert.equal(result.excluded.length, 2);
  assert.ok(!conditionSteps(result.profile).includes(8));
});

test('item edits preserve unrelated draft answers and remove obsolete answers', () => {
  const draft = {
    partner_residence_province: '경기도',
    housing_conditions: { dualIncome: true, totalAssetsKrw: 10, assessedHouseholdIncomeKrw: 3 },
  };
  const change = { marriage_status: 'other', housing_conditions: { totalAssetsKrw: 20 } };
  assert.deepEqual(
    rebaseConditionDraft(draft, change, mergeConditionProfile(null, change).profile),
    { housing_conditions: { assessedHouseholdIncomeKrw: 3 } },
  );
});

test('a skipped question restores the applied answer without losing a draft amount', () => {
  const applied = { household_size: 2 };
  const draft = {
    household_size: 3,
    housing_conditions: { totalAssetsKrw: 0 },
  };
  const result = mergeConditionProfile(applied, skipConditionStep(draft, 3)).profile;
  assert.equal(result.household_size, 2);
  assert.equal(result.housing_conditions.totalAssetsKrw, 0);
});

test('an explicit unknown answer and deleting an answer produce distinct profiles', () => {
  const applied = { housing_conditions: { hasVehicle: true, vehicleValueKrw: 0 } };
  const unknown = mergeConditionProfile(applied, { housing_conditions: { hasVehicle: null } });
  assert.deepEqual(unknown.profile.housing_conditions, { hasVehicle: null });
  assert.deepEqual(unknown.excluded, ['자동차가액']);
  const cleared = mergeConditionProfile(applied, { clearHousing: ['hasVehicle'] });
  assert.equal(Object.hasOwn(cleared.profile.housing_conditions, 'hasVehicle'), false);
});

test('moving to a different province clears the previous district when the new district is blank', () => {
  const base = {
    applicant_residence_province: '서울특별시',
    applicant_residence_district: '강서구',
  };
  const candidate = { applicant_residence_province: '경기도', applicant_residence_district: null };
  assert.deepEqual(changedConditionFields(candidate, base), candidate);
});

test('group submission saves ownership and zero assets together without reading other groups', () => {
  const form = new FormData();
  form.set(
    'housing_conditions',
    '{"householdHomeOwnership":"not_owned","totalAssetsKrw":0,"subscriptionPayments":-1}',
  );
  form.set('household_size', 'invalid');
  assert.deepEqual(readConditionGroup([5, 6], form, regions, null), {
    error: null,
    patch: { housing_conditions: { householdHomeOwnership: 'not_owned', totalAssetsKrw: 0 } },
  });
});

test('group submission reads marriage date using the status submitted on the same screen', () => {
  const form = new FormData();
  form.set('marriage_status', 'married');
  form.set('marriage_registered_on', '2025-03-04');
  form.set('household_size', '2');
  form.set('housing_conditions', '{}');
  const result = readConditionGroup([1, 2, 3, 4], form, regions, null);
  assert.equal(result.error, null);
  assert.equal(result.patch.marriage_registered_on, '2025-03-04');
  assert.equal(result.patch.household_size, 2);
});

test('an amount in 만원 round-trips exact won amounts and keeps a blank separate from zero', () => {
  const form = new FormData();
  form.set('housing_conditions', '{}');
  form.set('totalAssetsManwon', '14000.0001');
  form.set('assessedHouseholdIncomeManwon', '0');
  assert.deepEqual(readConditionGroup([5, 6], form, regions, null), {
    error: null,
    patch: { housing_conditions: { assessedHouseholdIncomeKrw: 0, totalAssetsKrw: 140000001 } },
  });
  form.set('assessedHouseholdIncomeManwon', '');
  assert.deepEqual(readConditionGroup([5, 6], form, regions, null).patch, {
    housing_conditions: { totalAssetsKrw: 140000001 },
  });
  form.set('assessedHouseholdIncomeManwon', '0.00001');
  assert.ok(readConditionGroup([5, 6], form, regions, null).error);
});

test('birth years are saved with the household size and the partner year follows marriage status', () => {
  const form = new FormData();
  form.set('household_size', '2');
  form.set('housing_conditions', '{"applicantBirthYear":1991,"partnerBirthYear":1993}');
  assert.deepEqual(readConditionStep(3, form, regions, 'married').patch, {
    household_size: 2,
    housing_conditions: { applicantBirthYear: 1991, partnerBirthYear: 1993 },
  });

  const base = {
    marriage_status: 'married',
    housing_conditions: { applicantBirthYear: 1991, partnerBirthYear: 1993 },
  };
  const change = { marriage_status: 'other' };
  const { profile, excluded } = mergeConditionProfile(base, change);
  assert.deepEqual(profile.housing_conditions, { applicantBirthYear: 1991 });
  assert.deepEqual(excluded, ['배우자 출생 연도']);
  assert.deepEqual(
    rebaseConditionDraft({ housing_conditions: { partnerBirthYear: 1993 } }, change, profile),
    {},
  );
  assert.deepEqual(
    mergeConditionProfile(base, { marriage_status: 'prospective' }).profile.housing_conditions,
    base.housing_conditions,
  );
});

test('leaving a partnered status drops every partner-only answer', () => {
  const { profile, excluded } = mergeConditionProfile(
    {
      marriage_status: 'married',
      housing_conditions: { partnerBirthYear: 1993, dualIncome: true, totalAssetsKrw: 1 },
    },
    { marriage_status: 'other' },
  );
  assert.deepEqual(profile.housing_conditions, { totalAssetsKrw: 1 });
  assert.deepEqual(excluded, ['배우자 출생 연도', '맞벌이']);
});

test('a draft saved by the previous version still merges', () => {
  const { profile } = mergeConditionProfile(null, {
    applicant_monthly_income_krw: 1,
    household_size: 2,
    housing_conditions: { singleParent: true, depositCapKrw: 0 },
  });
  assert.equal(profile.household_size, 2);
  assert.equal(profile.housing_conditions.depositCapKrw, 0);
});

test('emptying a visible answer clears it and leaves untouched blanks out of the patch', () => {
  const form = new FormData();
  form.set('housing_conditions', '{}');
  form.set('totalAssetsManwon', '');
  form.set('assessedHouseholdIncomeManwon', '');
  const base = { desired_regions: ['경기도'], housing_conditions: { totalAssetsKrw: 10_000 } };
  assert.deepEqual(readConditionGroup([0, 5, 6], form, regions, base).patch, {
    desired_regions: [],
    clearHousing: ['totalAssetsKrw'],
  });
});
test('hidden partner answers are neither cleared nor saved', () => {
  const form = new FormData();
  form.set('marriage_status', 'other');
  form.set('household_size', '1');
  form.set('housing_conditions', '{"partnerBirthYear":1990}');
  const base = {
    marriage_status: 'other',
    household_size: 1,
    housing_conditions: { partnerBirthYear: 1993 },
  };
  assert.deepEqual(readConditionGroup([1, 2, 3, 4], form, regions, base).patch, {});
});
test('a vehicle value is dropped unless a vehicle is confirmed', () => {
  for (const housing of [
    '{"vehicleValueKrw":5}',
    '{"hasVehicle":null,"vehicleValueKrw":5}',
    '{"hasVehicle":false,"vehicleValueKrw":5}',
  ]) {
    const form = new FormData();
    form.set('housing_conditions', housing);
    const { patch } = readConditionStep(6, form, regions);
    assert.equal(Object.hasOwn(patch.housing_conditions ?? {}, 'vehicleValueKrw'), false);
  }
});
test('"잘 모르겠어요" is an answer, not a blank', () => {
  const form = new FormData();
  form.set('housing_conditions', '{"hasVehicle":null}');
  assert.deepEqual(
    readConditionGroup([6], form, regions, {
      housing_conditions: { hasVehicle: true, vehicleValueKrw: 5 },
    }).patch,
    { housing_conditions: { hasVehicle: null } },
  );
});
test('clearing the marriage status also removes the registration date', () => {
  const form = new FormData();
  form.set('marriage_status', '');
  form.set('housing_conditions', '{}');
  const base = { marriage_status: 'married', marriage_registered_on: '2025-01-01' };
  const { patch } = readConditionGroup([1, 2, 3, 4], form, regions, base);
  assert.deepEqual(patch, { marriage_status: null });
  assert.equal(mergeConditionProfile(base, patch).profile.marriage_registered_on, null);
});

test('household amounts are typed in 만원 and stored in won', () => {
  const form = new FormData();
  form.set('housing_conditions', '{"hasVehicle":true}');
  form.set('assessedHouseholdIncomeManwon', '520.5');
  form.set('totalAssetsManwon', '34500');
  form.set('vehicleValueManwon', '0');
  assert.deepEqual(readConditionGroup([5, 6], form, regions, null).patch, {
    housing_conditions: {
      assessedHouseholdIncomeKrw: 5_205_000,
      totalAssetsKrw: 345_000_000,
      hasVehicle: true,
      vehicleValueKrw: 0,
    },
  });
  form.set('totalAssetsManwon', '1e3');
  assert.equal(
    readConditionGroup([5, 6], form, regions, null).error,
    '금액을 만원 단위 숫자로 입력해 주세요.',
  );
});
test('a child without a birth month is kept', () => {
  const form = new FormData();
  form.set('housing_conditions', '{"children":[{"bornOn":null}]}');
  assert.deepEqual(readConditionStep(4, form, regions).patch.housing_conditions, {
    children: [{ bornOn: null }],
  });
});

const youthSteps = (profile) => conditionSteps(profile).filter((step) => step >= 10);
test('youth questions show only for single users who can still be youth', () => {
  assert.deepEqual(youthSteps(singleYouth), [10, 11, 12]);
  assert.deepEqual(youthSteps({ marriage_status: 'other' }), [10, 11, 12]);
  assert.deepEqual(youthSteps(singleOlder), [12]);
  assert.deepEqual(youthSteps(married), [12]);
  assert.deepEqual(youthSteps(prospective), [12]);
});

test('moving from single to married drops youth answers', () => {
  const { profile, excluded } = mergeConditionProfile(singleYouth, { marriage_status: 'married' });
  assert.equal(profile.housing_conditions.currentHousing, undefined);
  assert.equal(profile.housing_conditions.employmentStatus, undefined);
  assert.deepEqual(excluded, ['지금 사는 집', '하는 일']);
});

test('a birth year past youth drops youth answers', () => {
  const { profile, excluded } = mergeConditionProfile(singleYouth, {
    housing_conditions: { applicantBirthYear: 1980 },
  });
  assert.equal(profile.housing_conditions.currentHousing, undefined);
  assert.ok(excluded.includes('지금 사는 집'));
});

test('leaving a job drops the SME answer', () => {
  const working = {
    ...singleYouth,
    housing_conditions: {
      ...singleYouth.housing_conditions,
      employmentStatus: 'employed',
      smeEmployee: true,
    },
  };
  const { profile } = mergeConditionProfile(working, {
    housing_conditions: { employmentStatus: 'student' },
  });
  assert.equal(profile.housing_conditions.smeEmployee, undefined);
});

test('group titles follow the household', () => {
  assert.equal(conditionGroupsFor(married)[1].title, '우리 부부');
  assert.equal(conditionGroupsFor(singleYouth)[1].title, '나와 가구');
  assert.equal(conditionGroupsFor(singleOlder).at(-1).title, '거주지·기타');
});

test('step names for event tracking stay the same for every household', () => {
  const keys = (profile) => conditionGroupsFor(profile).map(({ key }) => key);
  assert.deepEqual(keys(married), ['region', 'household', 'finance', 'residence']);
  assert.deepEqual(keys(singleYouth), ['region', 'household', 'finance', 'residence', 'youth']);
});

test('a youth answer of other is not read as a marriage status', () => {
  const values = conditionSummary({ housing_conditions: { currentHousing: 'other' } }, 10).map(
    ({ value }) => value,
  );
  assert.deepEqual(values, ['그 외']);
});

test('an old draft parked at review resumes where the household now belongs', () => {
  assert.equal(resumeConditionStep(10, singleYouth), 10);
  assert.equal(resumeConditionStep(10, married), 12);
});

const youthKeys = ['currentHousing', 'employmentStatus', 'smeEmployee'];
const youthDraft = {
  marriage_status: 'other',
  housing_conditions: { currentHousing: 'jeonse', employmentStatus: 'employed', smeEmployee: true },
};

test('skipping the household group drops youth answers that no longer apply', () => {
  const skipped = [1, 2, 3, 4].reduce(skipConditionStep, youthDraft);
  const { profile, excluded } = mergeConditionProfile(married, skipped);
  assert.equal(youthConditionsApply(profile), false);
  for (const key of youthKeys) assert.equal(Object.hasOwn(profile.housing_conditions, key), false);
  assert.deepEqual(excluded, ['지금 사는 집', '하는 일', '중소기업 재직']);
  assert.ok(!conditionGroupsFor(profile).some(({ steps }) => steps.includes(10)));
});

test('skipping back to an older birth year drops youth answers', () => {
  const draft = {
    housing_conditions: { applicantBirthYear: 1997, currentHousing: 'parents' },
  };
  const skipped = skipConditionStep(draft, 3);
  const { profile } = mergeConditionProfile(singleOlder, skipped);
  assert.equal(profile.housing_conditions.currentHousing, undefined);
});

test('rebasing a draft onto a household that is no longer youth drops its youth answers', () => {
  const change = { marriage_status: 'married' };
  const applied = mergeConditionProfile(singleYouth, change).profile;
  const rebased = rebaseConditionDraft(
    { desired_regions: ['서울특별시|강남구'], housing_conditions: youthDraft.housing_conditions },
    change,
    applied,
  );
  assert.deepEqual(rebased, { desired_regions: ['서울특별시|강남구'] });
});

test('rebasing keeps youth answers when the draft itself keeps the household youth', () => {
  const change = { housing_conditions: { applicantBirthYear: 1997 } };
  const applied = mergeConditionProfile(married, change).profile;
  const rebased = rebaseConditionDraft(youthDraft, change, applied);
  assert.deepEqual(rebased, youthDraft);
});

test('the own-home answer never outlives the household answer it came with', () => {
  const family = { householdHomeOwnership: 'owned', applicantHomeOwnership: 'not_owned' };
  const base = { ...singleYouth, housing_conditions: { ...family, totalAssetsKrw: 0 } };
  const merged = (patch) => mergeConditionProfile(base, patch).profile.housing_conditions;
  assert.deepEqual(merged({ housing_conditions: { householdHomeOwnership: 'not_owned' } }), {
    householdHomeOwnership: 'not_owned',
    totalAssetsKrw: 0,
  });
  assert.deepEqual(merged({ clearHousing: ['householdHomeOwnership'] }), { totalAssetsKrw: 0 });
  assert.deepEqual(merged({ housing_conditions: { totalAssetsKrw: 1 } }), {
    ...family,
    totalAssetsKrw: 1,
  });
  const change = { housing_conditions: { householdHomeOwnership: 'not_owned' } };
  assert.deepEqual(rebaseConditionDraft({ housing_conditions: family }, change, base), {});
  // 세대 답만 바뀌어도 두 값을 함께 보내야 본인 답이 지워지지 않는다.
  const none = { householdHomeOwnership: 'not_owned', applicantHomeOwnership: 'not_owned' };
  assert.deepEqual(
    changedConditionFields({ housing_conditions: none }, { housing_conditions: family }),
    { housing_conditions: none },
  );
});

test('changing whose home it is sends both home values', () => {
  const family = { householdHomeOwnership: 'owned', applicantHomeOwnership: 'not_owned' };
  const mine = { householdHomeOwnership: 'owned', applicantHomeOwnership: 'owned' };
  const submit = (answer, saved) => {
    const form = new FormData();
    form.set('housing_conditions', JSON.stringify(answer));
    return readConditionGroup([5], form, regions, { housing_conditions: saved }).patch;
  };
  assert.deepEqual(submit(mine, family), { housing_conditions: mine });
  assert.deepEqual(submit(family, family), {});
  assert.deepEqual(submit(family, { householdHomeOwnership: 'owned' }), {
    housing_conditions: family,
  });
  const cleared = mergeConditionProfile({ housing_conditions: family }, submit({}, family));
  assert.equal(cleared.profile.housing_conditions, null);
});
