import assert from 'node:assert/strict';
import test from 'node:test';

import { filterHousingNotices } from './filterHousingNotices.ts';

const notice = (slug, fields) => ({
  slug,
  title: '',
  kind: '임대',
  supplier: 'LH',
  supplyType: '',
  regions: ['서울특별시|마포구'],
  announceDate: null,
  tenure: null,
  targetGroups: [],
  applicationStatus: '접수 중',
  opensAt: null,
  closesAt: null,
  ...fields,
});
const filters = {
  query: '',
  regions: [],
  type: '',
  tenure: '',
  target: '',
  status: '',
  sort: 'latest',
  hideIneligible: false,
};
const slugs = (notices, fields) =>
  filterHousingNotices(notices, { ...filters, ...fields }).visible.map(({ slug }) => slug);

test('a district includes notices that only name its province', () => {
  const notices = [
    notice('district', { regions: ['경기도|구리시', '경기도|남양주시'] }),
    notice('province', { regions: ['경기도'] }),
    notice('other', { regions: ['경기도|파주시'] }),
    notice('seoul'),
  ];
  assert.deepEqual(slugs(notices, { regions: ['경기도|남양주시'] }), ['district', 'province']);
  assert.deepEqual(slugs(notices, { regions: ['경기도'] }), ['district', 'province', 'other']);
});

test('several regions keep notices in any of them', () => {
  const notices = [
    notice('seoul'),
    notice('seongnam', { regions: ['경기도|성남시'] }),
    notice('paju', { regions: ['경기도|파주시'] }),
    notice('busan', { regions: ['부산광역시|중구'] }),
  ];
  assert.deepEqual(slugs(notices, { regions: ['서울특별시', '경기도|성남시'] }), [
    'seoul',
    'seongnam',
  ]);
});

test('a housing type keeps every name of that type', () => {
  const notices = [
    notice('lh', { supplyType: '매입임대' }),
    notice('sh', { supplyType: '매입임대주택' }),
    notice('happy', { supplyType: '행복주택(신혼희망)' }),
    notice('blank'),
  ];
  assert.deepEqual(slugs(notices, { type: '매입임대·특화 임대' }), ['lh', 'sh']);
  assert.deepEqual(slugs(notices, { type: '행복주택' }), ['happy']);
  assert.deepEqual(slugs(notices, {}), ['lh', 'sh', 'happy', 'blank']);
});

test('tenure, target and status leave out notices without the value', () => {
  const notices = [
    notice('a', { tenure: '전세', targetGroups: ['신혼부부', '청년'] }),
    notice('b', { tenure: '월세', targetGroups: ['청년'], applicationStatus: '접수 예정' }),
    notice('c'),
  ];
  assert.deepEqual(slugs(notices, { tenure: '전세' }), ['a']);
  assert.deepEqual(slugs(notices, { target: '청년' }), ['a', 'b']);
  assert.deepEqual(slugs(notices, { status: '접수 예정' }), ['b']);
  assert.deepEqual(slugs(notices), ['a', 'b', 'c']);
});

test('search reads the title, supplier, type and region', () => {
  const notices = [
    notice('title', { title: '신혼부부 행복주택' }),
    notice('region', { regions: ['경기도|구리시'] }),
  ];
  assert.deepEqual(slugs(notices, { query: '행복' }), ['title']);
  assert.deepEqual(slugs(notices, { query: '경기도 구리' }), ['region']);
});

test('sorts by the newest notice or the nearest deadline, unknown last', () => {
  const notices = [
    notice('none'),
    notice('old', { announceDate: '2026-12-01', closesAt: 10 }),
    notice('new', { announceDate: '2026-12-10', closesAt: 20 }),
  ];
  assert.deepEqual(slugs(notices), ['new', 'old', 'none']);
  assert.deepEqual(slugs(notices, { sort: 'deadline' }), ['old', 'new', 'none']);
});

test('hides only ineligible notices and counts those the other filters kept', () => {
  const assessed = (slug, status, fields) =>
    notice(slug, { assessment: { status, items: [] }, ...fields });
  const notices = [
    assessed('yes', '적합'),
    assessed('maybe', '확인 필요'),
    assessed('no', '부적합'),
    assessed('no-elsewhere', '부적합', { regions: ['경기도'] }),
    notice('plain'),
  ];
  const result = filterHousingNotices(notices, {
    ...filters,
    regions: ['서울특별시'],
    hideIneligible: true,
  });
  assert.deepEqual(
    result.visible.map(({ slug }) => slug),
    ['yes', 'maybe', 'plain'],
  );
  assert.equal(result.hidden, 1);
  assert.equal(filterHousingNotices(notices, filters).hidden, 0);
});

test('every word of the query must match, in any field and order', () => {
  const notices = [
    notice('seoul', { title: '행복주택 예비입주자 모집' }),
    notice('gyeonggi', { title: '행복주택 예비입주자 모집', regions: ['경기도|구리시'] }),
    notice('purchase', { title: '매입임대주택 모집' }),
  ];
  assert.deepEqual(slugs(notices, { query: '서울 행복' }), ['seoul']);
  assert.deepEqual(slugs(notices, { query: ' 행복  서울 ' }), ['seoul']);
});
