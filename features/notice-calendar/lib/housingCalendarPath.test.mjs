import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { housingCalendarPath } from './housingCalendarPath.ts';

const now = Date.parse('2026-12-15T12:00:00+09:00');

const rental = {
  slug: 'rent-1',
  kind: '임대',
  title: '2026년 2차 청년안심주택 입주자 모집공고',
  supplier: 'SH',
  supplyType: '청년안심주택',
  noticeStatus: '',
  regions: ['서울특별시 서초구'],
  announceDate: '2026-12-05',
  startsOn: '2026-12-10',
  endsOn: '2026-12-24',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: 'https://www.i-sh.co.kr/a.pdf',
  pdfHash: 'a'.repeat(64),
};
const catalogSale = {
  ...rental,
  slug: 'lh-1',
  kind: '분양',
  title: '안산신길2 B-1블록 공공분양주택',
  supplier: 'LH',
  supplyType: '분양주택',
  regions: ['경기도 안산시'],
  endsOn: '2026-12-20',
};
const applyhome = {
  id: '100',
  title: '안산신길2 공공분양',
  kind: '공공',
  region: '경기도|안산시',
  location: '경기 안산시',
  address: '경기도 안산시 단원구 신길동 1',
  totalUnits: 100,
  announceDate: '2026-12-05',
  application: { startsOn: '2026-12-14', endsOn: '2026-12-17' },
  special: null,
  firstRank: [],
  secondRank: [],
  winnersOn: null,
  contract: null,
  moveInMonth: null,
  houseTypes: [],
  competition: null,
  developer: null,
  builder: null,
  phone: null,
  regulations: [],
  url: '',
  catalogSlugs: ['lh-1'],
};

const path = (slug, { catalog = [], sales = [], facts = [] }) =>
  housingCalendarPath(
    { catalog, facts, snapshot: sales.length ? { fetchedAt: '', notices: sales } : null, now },
    slug,
  );

test('달력에 있는 임대는 마감했어도 달력의 날짜로 연다', () => {
  assert.equal(path('rent-1', { catalog: [rental] }), '/calendar?date=2026-12-24');
  const closed = { ...rental, startsOn: '2026-11-01', endsOn: '2026-11-10' };
  assert.equal(path('rent-1', { catalog: [closed] }), '/calendar?month=2026-11&date=2026-11-10');
});

test('임대는 달력처럼 공고문에서 정리한 날짜를 먼저 쓴다', () => {
  const row = {
    notice_slug: 'rent-1',
    document_version: housingDocumentVersion(rental),
    organized_at: '',
    facts: {
      tenure: '월세',
      regions: [{ sido: '서울특별시', sigungu: '서초구' }],
      targetGroups: [],
      application: { opensAt: '2026-12-21T10:00', closesAt: '2026-12-23T17:00', methods: [] },
    },
  };
  assert.equal(path('rent-1', { catalog: [rental], facts: [row] }), '/calendar?date=2026-12-21');
});

test('달력에 없는 임대는 링크가 없다', () => {
  for (const fields of [
    { duplicateOf: 'rent-0' },
    { pdfStatus: 'cancelled' },
    { startsOn: null, endsOn: null },
  ]) {
    const catalog = [{ ...rental, ...fields }];
    assert.equal(path('rent-1', { catalog }), null, JSON.stringify(fields));
  }
  assert.equal(path('rent-2', { catalog: [rental] }), null);
});

test('카탈로그에만 있는 분양은 그 공고의 날짜로 연다', () => {
  assert.equal(path('lh-1', { catalog: [catalogSale] }), '/calendar?date=2026-12-20');
});

test('청약홈 공고와 묶인 카탈로그 분양은 청약홈 공고의 날짜로 연다', () => {
  assert.equal(
    path('lh-1', { catalog: [catalogSale], sales: [applyhome] }),
    '/calendar?date=2026-12-17',
  );
});

test('정정공고에 밀려 달력에 없는 분양은 링크가 없다', () => {
  const corrected = {
    ...catalogSale,
    slug: 'lh-2',
    title: `[정정공고] ${catalogSale.title}`,
    endsOn: '2026-12-22',
  };
  const catalog = [catalogSale, corrected];
  assert.equal(path('lh-1', { catalog }), null);
  assert.equal(path('lh-2', { catalog }), '/calendar?date=2026-12-22');
});
