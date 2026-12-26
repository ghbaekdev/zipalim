import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sale1534 } from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { trackMatches } from './trackMatches.ts';

const profile = {
  desired_regions: [],
  applicant_residence_province: '경기도',
  applicant_residence_district: '화성시',
  marriage_status: 'married',
  marriage_registered_on: '2024-05-01',
  household_size: 2,
  housing_conditions: {
    applicantBirthYear: 1995,
    partnerBirthYear: 1996,
    householdHomeOwnership: 'not_owned',
    assessedHouseholdIncomeKrw: 6_000_000,
    dualIncome: false,
    hasVehicle: false,
    children: [],
    pregnant: false,
    lowIncomeEligible: false,
    hasHousingSubscription: true,
    subscriptionPayments: 30,
  },
};
const matches = (hasReliableDates) =>
  trackMatches({
    ...sale1534,
    profile,
    asOf: '2026-12-25',
    now: Date.parse('2027-01-04T17:01:00+09:00'),
    hasReliableDates,
  });
const find = (results, word) => results.find(({ track }) => track.name.includes(word));

test('날짜를 믿을 수 있으면 끝난 유형을 표시하고 접수일을 남긴다', () => {
  const newlywed = find(matches(true), '신혼부부');
  assert.equal(newlywed?.verdict, 'closed');
  assert.equal(newlywed?.track.opensAt, '2027-01-04T10:00');
  assert.equal(find(matches(true), '사전청약')?.isClosed, true);
});

test('정정 중이라 날짜가 옛 값일 수 있으면 접수일을 빼고 끝났다고 하지 않는다', () => {
  const results = matches(false);
  assert.equal(results.length, sale1534.tracks.length);
  for (const { track, isClosed, verdict } of results) {
    assert.deepEqual([track.opensAt, track.closesAt], [null, null]);
    assert.equal(isClosed, false);
    assert.notEqual(verdict, 'closed');
  }
  assert.equal(find(results, '신혼부부').verdict, 'fits');
});

test('출생 자녀로 소득 기준을 올리는 공고면 올린 한도 안의 소득을 확인하게 한다', () => {
  const family = {
    ...profile,
    household_size: 3,
    housing_conditions: {
      ...profile.housing_conditions,
      assessedHouseholdIncomeKrw: 10_000_000,
      children: [{ bornOn: '2026-02' }],
    },
  };
  const verdict = (raisesIncome) =>
    find(
      trackMatches({
        ...sale1534,
        profile: family,
        asOf: '2026-12-25',
        now: Date.parse('2026-12-25T12:00:00+09:00'),
        hasReliableDates: true,
        raisesIncome,
      }),
      '신혼부부',
    ).verdict;
  assert.equal(verdict(true), 'check');
  assert.equal(verdict(false), 'blocked');
  assert.equal(verdict(undefined), 'blocked');
});
