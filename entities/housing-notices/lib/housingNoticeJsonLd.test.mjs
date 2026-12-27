import assert from 'node:assert/strict';
import test from 'node:test';

import { housingNoticeJsonLd } from './housingNoticeJsonLd.ts';

const page = { url: 'https://zipalim.app/housing/a-1', siteId: 'https://zipalim.app/#website' };
const notice = {
  slug: 'a-1',
  kind: '임대',
  title: '서울 행복주택 입주자 모집',
  supplier: 'LH',
  supplyType: '행복주택',
  noticeStatus: '접수중',
  regions: ['서울특별시'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-12',
  officialUrl: 'https://apply.lh.or.kr/notice/1',
  pdfStatus: 'parsed',
};
const read = (...args) => JSON.parse(JSON.stringify(housingNoticeJsonLd(...args)));

test('a notice reads as a page about an offer from its supplier', () => {
  assert.deepEqual(read(notice, undefined, page), {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: page.url,
    name: notice.title,
    inLanguage: 'ko',
    datePublished: '2026-12-01',
    isPartOf: { '@id': page.siteId },
    isBasedOn: notice.officialUrl,
    mainEntity: {
      '@type': 'Offer',
      name: notice.title,
      category: '행복주택',
      businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
      offeredBy: { '@type': 'Organization', name: 'LH' },
      areaServed: [{ '@type': 'AdministrativeArea', name: '서울특별시' }],
      availabilityStarts: '2026-12-10',
      availabilityEnds: '2026-12-12',
      url: notice.officialUrl,
    },
  });
});

test('the period and regions written in the notice document win, with Korean time', () => {
  const { mainEntity } = read(
    { ...notice, kind: '분양', resolvedOfficialUrl: 'https://example.com/real' },
    {
      regions: [{ sido: '경기도', sigungu: '고양시' }],
      application: { opensAt: '2026-12-11T10:00', closesAt: null, methods: [] },
    },
    page,
  );
  assert.equal(mainEntity.availabilityStarts, '2026-12-11T10:00:00+09:00');
  assert.equal(mainEntity.availabilityEnds, '2026-12-12');
  assert.deepEqual(mainEntity.areaServed, [
    { '@type': 'AdministrativeArea', name: '경기도 고양시' },
  ]);
  assert.equal(mainEntity.businessFunction, 'http://purl.org/goodrelations/v1#Sell');
  assert.equal(mainEntity.url, 'https://example.com/real');
});

test('a cancelled notice offers nothing', () => {
  assert.equal(read({ ...notice, pdfStatus: 'cancelled' }, undefined, page).mainEntity, undefined);
});

test('a notice under correction does not state the catalog period', () => {
  const { mainEntity } = read({ ...notice, pdfStatus: 'correction_pending' }, undefined, page);
  assert.equal(mainEntity.availabilityStarts, undefined);
  assert.equal(mainEntity.availabilityEnds, undefined);
});

test('an organized notice carries its summary and the day it was organized', () => {
  const result = read(notice, undefined, {
    ...page,
    description: '행복주택 90호를 모집해요.',
    modifiedOn: '2026-12-03',
  });
  assert.equal(result.description, '행복주택 90호를 모집해요.');
  assert.equal(result.dateModified, '2026-12-03');
});
