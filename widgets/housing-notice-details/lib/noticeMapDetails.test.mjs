import assert from 'node:assert/strict';
import { test } from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { sale1534 } from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { HOUSING_DETAIL_SCHEMA } from '../../../entities/housing-notices/model/housingDetail.ts';
import { noticeMapDetails } from './noticeMapDetails.ts';

const now = Date.parse('2026-12-25T12:00:00+09:00');
const notice = {
  slug: 'rent-1',
  kind: '임대',
  title: '행복주택',
  supplier: 'SH',
  supplyType: '행복주택',
  noticeStatus: '',
  regions: ['서울특별시'],
  announceDate: '2026-12-20',
  startsOn: '2027-01-11',
  endsOn: '2027-01-13',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: 'https://example.com/a.pdf',
  pdfHash: 'a'.repeat(64),
};
const version = housingDocumentVersion(notice);
const unit = (supplyType, depositKrw, monthlyRentKrw) => ({
  supplyType,
  houseType: '29A',
  exclusiveAreaM2: 29,
  count: 5,
  depositKrw,
  monthlyRentKrw,
  salePriceKrw: null,
});
const locations = Array.from({ length: 12 }, (_, index) => ({
  name: `단지 ${index}`,
  address: `서울특별시 마포구 아현동 ${index + 1}`,
  sourcePage: 1,
  units:
    index % 2
      ? [unit('청년', 50_000_000, 200_000)]
      : [unit('청년', 50_000_000, 200_000), unit('신혼부부', 90_000_000, 400_000)],
}));
const facts = {
  ...sale1534.facts,
  tenure: '월세',
  targetGroups: ['청년', '신혼부부'],
  recruitUnits: null,
  application: { ...sale1534.facts.application, opensAt: null, closesAt: null },
};
const row = { notice_slug: notice.slug, document_version: version };
const run = (fields) =>
  noticeMapDetails({
    catalog: [notice],
    facts: [{ ...row, facts, organized_at: '' }],
    briefs: [],
    locations: [{ ...row, schema_version: HOUSING_DETAIL_SCHEMA, locations }],
    household: null,
    now,
    ...fields,
  }).get('/housing/rent-1');

test('without conditions the newlywed homes come first with their own figures', () => {
  const { figures, group } = run();
  assert.equal(group.label, '신혼부부');
  assert.deepEqual(group.places, [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(group.figures[0], { label: '신혼부부 집', value: '6개 단지 · 30호' });
  assert.ok(figures.some(({ value }) => value === '5,000만원부터'));
});

test('conditions that do not settle on a type show every place', () => {
  const household = { desired_regions: [], marriage_status: null, housing_conditions: {} };
  assert.equal(run({ household }).group, null);
});

test('a closed notice has no details', () => {
  assert.equal(run({ now: Date.parse('2027-02-01T12:00:00+09:00') }), undefined);
});
