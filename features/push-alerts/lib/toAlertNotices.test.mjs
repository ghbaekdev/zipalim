import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { currentNoticeKeys, toAlertNotices } from './toAlertNotices.ts';

const now = Date.parse('2026-12-16T17:00:00+09:00');
const rental = {
  slug: 'rent-1',
  kind: '임대',
  title: '서초 행복주택',
  supplier: 'SH',
  supplyType: '행복주택',
  noticeStatus: '',
  regions: ['서울특별시 서초구'],
  announceDate: '2026-12-05',
  startsOn: '2026-12-16',
  endsOn: '2026-12-24',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: 'https://www.i-sh.co.kr/a.pdf',
  pdfHash: 'a'.repeat(64),
};
const busan = { ...rental, slug: 'rent-2', title: '부산 행복주택', regions: ['부산광역시 남구'] };
const catalogSale = { ...rental, slug: 'lh-1', kind: '분양', title: '안산신길2 공공분양' };
const applyhome = {
  id: '100',
  title: '트리븐 가흥',
  kind: '민영',
  region: '경상북도|영주시',
  location: '경북 영주시 가흥동',
  address: '경상북도 영주시 가흥동 1490',
  totalUnits: 765,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-14', endsOn: '2026-12-16' },
  special: null,
  firstRank: [],
  secondRank: [],
  winnersOn: '2026-12-23',
  contract: null,
  moveInMonth: null,
  houseTypes: [],
  competition: null,
  developer: '가흥개발',
  builder: null,
  phone: null,
  regulations: [],
  url: '',
  catalogSlugs: [],
};
const household = (desired_regions) => ({
  desired_regions,
  applicant_residence_province: '서울특별시',
  applicant_residence_district: '서초구',
  applicant_residence_since: null,
  partner_residence_province: null,
  partner_residence_district: null,
  partner_residence_since: null,
  marriage_status: 'other',
  marriage_registered_on: null,
  household_size: 1,
});
const build = (fields = {}) =>
  new Map(
    toAlertNotices({
      catalog: [rental, busan],
      facts: [],
      snapshot: { fetchedAt: '', notices: [applyhome] },
      household: household(['서울특별시|서초구', '부산광역시|남구']),
      saved: [],
      now,
      ...fields,
    }).map((notice) => [notice.key, notice]),
  );

test('matches rentals in every desired region and keeps the saved ones', () => {
  const notice = build({ saved: [{ notice_slug: 'rent-2' }] }).get('rent-2');
  assert.equal(notice.saved, true);
  assert.equal(notice.matches, true);
  assert.equal(build().get('rent-1').matches, true);
});

test('matches nothing without a desired region', () => {
  for (const profile of [null, household([])])
    assert.ok([...build({ household: profile }).values()].every(({ matches }) => !matches));
});

test('carries the dates of an applyhome sale even when it is not saved', () => {
  const notice = build().get('applyhome-100');
  assert.equal(notice.winnersOn, '2026-12-23');
  assert.equal(notice.announcedOn, '2026-11-20');
  assert.equal(notice.opensOn, '2026-12-14');
  assert.equal(notice.detailReady, true);
  assert.equal(notice.href, '/housing/sales/100');
});

test('marks dates as unreliable while a correction is being checked', () => {
  const catalog = [{ ...catalogSale, pdfStatus: 'correction_pending', regions: ['경기도 안산시'] }];
  assert.ok([...build({ catalog }).values()].every((n) => n.key !== 'lh-1' || !n.datesReliable));
  assert.equal(build().get('rent-1').datesReliable, true);
});

test('drops cancelled notices', () => {
  assert.equal(build({ catalog: [{ ...rental, pdfStatus: 'cancelled' }] }).has('rent-1'), false);
});

test('knows whether the rental detail is organised for the current document', () => {
  const row = {
    notice_slug: 'rent-1',
    document_version: housingDocumentVersion(rental),
    organized_at: '',
    facts: {
      tenure: '월세',
      regions: [{ sido: '서울특별시', sigungu: '서초구' }],
      targetGroups: ['일반'],
      application: { opensAt: null, closesAt: null, methods: [] },
      recruitUnits: 1,
      homelessRequired: false,
      subscriptionAccount: { required: false, minPayments: null },
      income: [],
      assets: [],
      houseTypes: [],
      residence: [],
    },
  };
  assert.equal(build().get('rent-1').detailReady, false);
  assert.equal(build({ facts: [row], household: null }).get('rent-1').detailReady, true);
});

test('resolves old keys to the notice shown today', () => {
  const key = currentNoticeKeys(
    [
      { ...rental, slug: 'rent-9' },
      { ...rental, duplicateOf: 'rent-9' },
      { ...catalogSale, slug: 'lh-1' },
    ],
    { fetchedAt: '', notices: [{ ...applyhome, catalogSlugs: ['lh-1'] }] },
  );
  assert.equal(key('rent-1'), 'rent-9');
  assert.equal(key('lh-1'), 'applyhome-100');
  assert.equal(key('applyhome-100'), 'applyhome-100');
  assert.equal(key('gone-1'), 'gone-1');
});

test('follows a saved sale to a correction posted as a separate notice', () => {
  const original = { ...catalogSale, regions: ['경기도 안산시'] };
  const correction = { ...original, slug: 'lh-2', title: `[정정공고]${original.title}` };
  for (const first of [original, { ...original, pdfStatus: 'cancelled' }]) {
    const catalog = [first, correction];
    const notices = build({ catalog, saved: [{ notice_slug: 'lh-1' }] });
    assert.equal(notices.has('lh-1'), false);
    assert.equal(notices.get('lh-2').saved, true);
    assert.equal(currentNoticeKeys(catalog, null)('lh-1'), 'lh-2');
  }
  assert.equal(build({ catalog: [original, correction] }).get('lh-2').saved, false);
});
