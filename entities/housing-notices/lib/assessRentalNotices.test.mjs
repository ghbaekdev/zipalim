import assert from 'node:assert/strict';
import test from 'node:test';

import { married } from '../../household-profiles/lib/testProfiles.fixture.mjs';
import { AssessmentStatus } from '../model/housingNotice.ts';
import { assessRentalNotices } from './assessRentalNotices.ts';

const now = Date.parse('2027-01-02T12:00:00+09:00');
const notice = (slug, region) => ({
  slug,
  title: '행복주택 입주자 모집',
  kind: '임대',
  supplier: 'LH',
  supplyType: '행복주택',
  regions: [region],
  announceDate: '2026-12-30',
  startsOn: '2027-01-04',
  endsOn: '2027-01-10',
  pdfStatus: 'parsed',
  documents: [],
});
const seoul = notice('rent-1', '서울특별시 마포구');
const busan = notice('rent-2', '부산광역시 중구');
const statuses = (household) =>
  assessRentalNotices([seoul, busan], [], household, now).map(({ slug, assessment }) => [
    slug,
    assessment?.status,
  ]);

test('rules out only the notices outside the wanted regions', () => {
  assert.deepEqual(statuses({ ...married, desired_regions: ['서울특별시'] }), [
    ['rent-1', AssessmentStatus.UNKNOWN],
    ['rent-2', AssessmentStatus.INELIGIBLE],
  ]);
});

test('keeps every notice until a region is chosen', () => {
  assert.deepEqual(statuses({ ...married, desired_regions: [] }), [
    ['rent-1', AssessmentStatus.UNKNOWN],
    ['rent-2', AssessmentStatus.UNKNOWN],
  ]);
});

test('does not judge without conditions', () => {
  for (const household of [null, undefined])
    assert.deepEqual(statuses(household), [
      ['rent-1', undefined],
      ['rent-2', undefined],
    ]);
});
