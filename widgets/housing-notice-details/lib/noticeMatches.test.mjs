import assert from 'node:assert/strict';
import { test } from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { sale1534 } from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { noticeMatches } from './noticeMatches.ts';
import { viewerMatch } from './viewerMatch.ts';

const now = Date.parse('2026-12-25T12:00:00+09:00');
const notice = {
  slug: 'sale-1',
  kind: '분양',
  title: '공공분양',
  supplier: 'LH',
  supplyType: '분양주택',
  noticeStatus: '',
  regions: ['경기도 화성시'],
  announceDate: '2026-12-20',
  startsOn: '2027-01-04',
  endsOn: '2027-01-08',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: 'https://apply.lh.or.kr/a.pdf',
  pdfHash: 'a'.repeat(64),
};
const household = {
  desired_regions: [],
  marriage_status: 'married',
  marriage_registered_on: '2024-05-01',
  household_size: 2,
  housing_conditions: { assessedHouseholdIncomeKrw: 6_000_000, children: [], pregnant: false },
};
// 공고 전체의 접수일은 목록 값을 쓰게 비운다.
const facts = {
  ...sale1534.facts,
  application: { ...sale1534.facts.application, opensAt: null, closesAt: null },
};
const version = housingDocumentVersion(notice);
const factsRow = { notice_slug: notice.slug, document_version: version, facts, organized_at: '' };
const brief = {
  notice_slug: notice.slug,
  document_version: version,
  supplyTracks: sale1534.tracks,
  hasSelfChecks: true,
};
const run = (fields) =>
  noticeMatches({
    catalog: [notice],
    facts: [factsRow],
    briefs: [brief],
    household,
    now,
    ...fields,
  });

test('상세 주소로 상세의 한 줄을 찾는다', () => {
  assert.deepEqual(
    [...run()],
    [
      [
        '/housing/sale-1',
        viewerMatch(
          { notice, facts, tracks: sale1534.tracks, now, upcoming: true, hasSelfChecks: true },
          household,
        ),
      ],
    ],
  );
});

test('요약이 없거나 옛 원문 것이면 공고 전체로 비교한다', () => {
  const whole = viewerMatch(
    { notice, facts, tracks: [], now, upcoming: true, hasSelfChecks: false },
    household,
  );
  const stale = { ...brief, document_version: 'old' };
  for (const briefs of [[], [stale]])
    assert.deepEqual(run({ briefs }).get('/housing/sale-1'), whole);
});

test('비교하지 않는 공고는 넣지 않는다', () => {
  const closed = { ...notice, startsOn: '2026-12-01', endsOn: '2026-12-10' };
  const undated = { ...notice, startsOn: null, endsOn: null };
  for (const fields of [
    { household: null },
    { facts: [] },
    { facts: [{ ...factsRow, document_version: 'old' }] },
    { catalog: [closed] },
    { catalog: [undated] },
    { catalog: [{ ...notice, pdfStatus: 'cancelled' }] },
  ])
    assert.equal(run(fields).size, 0, JSON.stringify(Object.keys(fields)));
});
