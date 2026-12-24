import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { openAlternatives } from './openAlternatives.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const notice = (slug, title, fields = {}) => ({
  slug,
  title,
  kind: '임대',
  supplier: 'SH',
  supplyType: '장기전세주택',
  regions: ['서울특별시'],
  announceDate: '2026-12-21',
  startsOn: '2027-01-04',
  endsOn: '2027-01-06',
  pdfStatus: 'pending',
  ...fields,
});
const eighth = notice('8', '제8차 장기전세주택 모집공고', {
  announceDate: '2026-08-21',
  startsOn: null,
  endsOn: null,
});
const ninth = notice('9', '제9차 장기전세주택 모집공고');
const other = notice('other', '행복주택 모집공고');
const input = { notice: eighth, facts: undefined, details: [], locations: [], profile: null, now };

test('shows the next edition apart from the similar notices', () => {
  const { next, similar } = openAlternatives({
    ...input,
    catalog: [eighth, ninth, other],
    withNextEdition: true,
  });
  assert.equal(next.notice.href, '/housing/9');
  assert.equal(next.label, '9차 공고 보기');
  assert.equal(next.period, '2027.01.04(월) ~ 01.06(수)');
  assert.deepEqual(
    similar.map(({ href }) => href),
    ['/housing/other'],
  );
});

test('keeps it among the similar notices when there is no card for it', () => {
  const { next, similar } = openAlternatives({
    ...input,
    catalog: [eighth, ninth],
    withNextEdition: false,
  });
  assert.equal(next, null);
  assert.deepEqual(
    similar.map(({ href }) => href),
    ['/housing/9'],
  );
});

test('does not send a married viewer to a next edition for singles only', () => {
  const singles = {
    ...ninth,
    pdfStatus: 'parsed',
    pdfUrl: 'https://example.com/9.pdf',
    pdfHash: '9',
  };
  const details = [
    {
      notice_slug: '9',
      document_version: housingDocumentVersion(singles),
      facts: {
        tenure: '전세',
        regions: [{ sido: '서울특별시', sigungu: null }],
        targetGroups: ['청년'],
        application: { opensAt: null, closesAt: null, methods: [] },
        homelessRequired: false,
        subscriptionAccount: { required: false, minPayments: null },
        income: [],
        assets: [],
        ageRange: null,
        marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: true },
        residency: null,
        costs: { depositMinKrw: null, depositMaxKrw: null },
      },
    },
  ];
  const find = (profile) =>
    openAlternatives({
      ...input,
      catalog: [eighth, singles, other],
      details,
      profile: profile && { desired_regions: [], ...profile },
      withNextEdition: true,
    });
  const blocked = find({ marriage_status: 'married' });
  assert.equal(blocked.next, null);
  assert.deepEqual(
    blocked.similar.map(({ href }) => href),
    ['/housing/other'],
  );
  for (const viewer of [null, { marriage_status: 'prospective' }, { marriage_status: 'other' }])
    assert.equal(find(viewer).next?.notice.href, '/housing/9');
});
