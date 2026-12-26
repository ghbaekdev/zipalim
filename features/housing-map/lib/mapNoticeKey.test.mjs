import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { mapNoticeKey } from './mapNoticeKey.ts';

const now = Date.parse('2026-12-13T12:00:00+09:00');

const rental = {
  slug: 'sh-1',
  kind: '임대',
  title: '2026년 2차 청년안심주택 입주자 모집공고',
  supplier: 'SH',
  supplyType: '청년안심주택',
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
const catalogSale = {
  ...rental,
  slug: 'lh-1',
  kind: '분양',
  title: '안산신길2 B-1블록 공공분양주택',
  supplier: 'LH',
  supplyType: '분양주택',
  regions: ['경기도 안산시'],
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  pdfUrl: 'https://apply.lh.or.kr/b.pdf',
  pdfHash: 'b'.repeat(64),
};
const applyhome = {
  id: '1',
  title: '안산신길2 B-1블록',
  kind: '공공분양',
  region: '경기도|안산시',
  location: '경기 안산시 신길동',
  address: '경기도 안산시 단원구 신길동 1',
  totalUnits: 500,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-10', endsOn: '2026-12-15' },
  special: null,
  firstRank: [],
  secondRank: [],
  winnersOn: null,
  contract: null,
  moveInMonth: null,
  houseTypes: [],
  competition: null,
  developer: 'LH',
  builder: null,
  phone: null,
  regulations: [],
  url: '',
  catalogSlugs: [],
};

const 브릭스 = {
  name: '브릭스 방배',
  address: '서울특별시 서초구 방배동 1955',
  units: [],
  source: { documentHash: 'a'.repeat(64), page: 4 },
};
const row = (notice) => ({
  notice_slug: notice.slug,
  document_version: housingDocumentVersion(notice),
  schema_version: 2,
  locations: [브릭스],
});
const found = (address) => ({
  address,
  status: 'found',
  precision: 'exact',
  lat: 37.48,
  lng: 126.98,
  stationName: null,
  stationDistanceM: null,
  attempts: 1,
  updatedAt: '',
});

const input = ({ catalog = [], sales = [], geocoded, ...fields }) => ({
  catalog,
  facts: [],
  locations: catalog.map(row),
  snapshot: sales.length ? { fetchedAt: '', notices: sales } : null,
  geocoded: geocoded ?? [found(브릭스.address), found(applyhome.address)],
  now,
  ...fields,
});

test('a notice on the map gets its map key', () => {
  assert.equal(mapNoticeKey(input({ catalog: [rental] }), { slug: 'sh-1' }), 'sh-1');
  assert.equal(mapNoticeKey(input({ catalog: [catalogSale] }), { slug: 'lh-1' }), 'lh-1');
  assert.equal(mapNoticeKey(input({ sales: [applyhome] }), { applyhomeId: '1' }), 'applyhome-1');
});

test('a catalog sale linked to Applyhome gets the Applyhome key', () => {
  const linked = { ...applyhome, catalogSlugs: ['lh-1'] };
  assert.equal(
    mapNoticeKey(input({ catalog: [catalogSale], sales: [linked] }), { slug: 'lh-1' }),
    'applyhome-1',
  );
});

test('a rental whose application status is unknown is not on the map', () => {
  const undated = { ...rental, startsOn: null, endsOn: null };
  assert.equal(mapNoticeKey(input({ catalog: [undated] }), { slug: 'sh-1' }), null);
});

test('closed notices keep their map key', () => {
  const closedRental = { ...rental, startsOn: '2026-12-01', endsOn: '2026-12-10' };
  const closedCatalogSale = { ...catalogSale, startsOn: '2026-12-01', endsOn: '2026-12-10' };
  const closedApplyhome = {
    ...applyhome,
    application: { startsOn: '2026-12-01', endsOn: '2026-12-10' },
  };
  assert.equal(mapNoticeKey(input({ catalog: [closedRental] }), { slug: 'sh-1' }), 'sh-1');
  assert.equal(mapNoticeKey(input({ catalog: [closedCatalogSale] }), { slug: 'lh-1' }), 'lh-1');
  assert.equal(
    mapNoticeKey(input({ sales: [closedApplyhome] }), { applyhomeId: '1' }),
    'applyhome-1',
  );
  const busan = { ...closedRental, regions: ['부산광역시 해운대구'] };
  assert.equal(mapNoticeKey(input({ catalog: [busan] }), { slug: 'sh-1' }), 'sh-1');
});

test('a linked sale whose Applyhome address has no position is not on the map', () => {
  const linked = { ...applyhome, catalogSlugs: ['lh-1'] };
  assert.equal(
    mapNoticeKey(
      input({ catalog: [catalogSale], sales: [linked], geocoded: [found(브릭스.address)] }),
      { slug: 'lh-1' },
    ),
    null,
  );
});

test('a notice with no positioned place or an unknown target is not on the map', () => {
  assert.equal(mapNoticeKey(input({ catalog: [rental], geocoded: [] }), { slug: 'sh-1' }), null);
  assert.equal(mapNoticeKey(input({ catalog: [rental] }), { slug: 'nope' }), null);
  assert.equal(mapNoticeKey(input({ sales: [applyhome] }), { applyhomeId: '2' }), null);
});
