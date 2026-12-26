import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sale1534 } from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { matchSummary } from './matchSummary.ts';
import { trackSummary } from './trackSummary.ts';
import { assessForViewer, tracksForViewer, viewerMatch } from './viewerMatch.ts';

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
const notice = { announceDate: '2026-12-20', regions: ['경기도 화성시'], pdfStatus: 'parsed' };
const at = (time) => Date.parse(`${time}+09:00`);
const input = (fields) => ({
  notice,
  ...sale1534,
  now: at('2026-12-25T12:00:00'),
  upcoming: true,
  hasSelfChecks: false,
  ...fields,
});

test('공급 유형이 없으면 공고 전체로 비교한 한 줄이다', () => {
  const whole = input({ tracks: [] });
  const { tone, headline } = matchSummary(assessForViewer(whole, profile), whole);
  assert.deepEqual(viewerMatch(whole, profile), { tone, headline });
});

test('공급 유형이 있으면 유형마다 비교한 한 줄이다', () => {
  const byTrack = input({ hasSelfChecks: true });
  const { tone, headline } = trackSummary(tracksForViewer(byTrack, profile), byTrack);
  assert.deepEqual(viewerMatch(byTrack, profile), { tone, headline });
});

test('접수가 끝난 유형은 신청할 수 있는 유형으로 세지 않는다', () => {
  const fits = (now) =>
    tracksForViewer(input({ now }), profile).filter(({ verdict }) => verdict === 'fits').length;
  const before = fits(at('2026-12-25T12:00:00'));
  const after = fits(at('2027-01-04T17:01:00'));
  assert.ok(before > after, `${before} > ${after}`);
  const match = viewerMatch(input({ now: at('2027-01-04T17:01:00') }), profile);
  assert.ok(!match.headline.startsWith(`${before}개`), match.headline);
});

test('정정 중인 공고는 접수일로 끝났다고 하지 않는다', () => {
  const correcting = input({
    notice: { ...notice, pdfStatus: 'correction_pending' },
    now: at('2027-02-01T12:00:00'),
  });
  assert.ok(tracksForViewer(correcting, profile).every(({ isClosed }) => !isClosed));
});

test('미혼만 신청하는 공고를 기혼이 보면 맞지 않는다', () => {
  const facts = { ...sale1534.facts, marriage: { unmarriedRequired: true, maxYears: null } };
  assert.deepEqual(viewerMatch(input({ facts }), profile), {
    tone: 'blocked',
    headline: '내 조건과 맞지 않는 항목이 있어요',
  });
});
