import assert from 'node:assert/strict';
import test from 'node:test';

import { filterSales } from './filterSales.ts';

const item = (href, fields) => ({
  href,
  title: '',
  kind: '민영',
  regions: ['경기도|시흥시'],
  location: '',
  status: '접수 중',
  closesOn: '2026-12-20',
  announceDate: '2026-12-01',
  hasNewlywedUnits: true,
  ...fields,
});
const filters = {
  query: '',
  region: '',
  kind: '',
  status: '',
  newlywedOnly: false,
  sort: 'latest',
};
const hrefs = (items, fields) =>
  filterSales(items, { ...filters, ...fields }).map(({ href }) => href);

test('hides closed sales until they are asked for', () => {
  const items = [
    item('open'),
    item('upcoming', { status: '접수 예정' }),
    item('unknown', { status: '접수 일정 확인 필요' }),
    item('closed', { status: '마감' }),
  ];
  assert.deepEqual(hrefs(items), ['open', 'upcoming', 'unknown']);
  assert.deepEqual(hrefs(items, { status: '마감' }), ['closed']);
  assert.deepEqual(hrefs(items, { status: '접수 예정' }), ['upcoming']);
});

test('filters by province, kind, newlywed units and words', () => {
  const items = [
    item('gwangju', { regions: ['전남광주통합특별시|북구'], title: '운암 자이' }),
    item('public', { kind: '공공분양', hasNewlywedUnits: false, location: '경기 시흥시 거모동' }),
  ];
  assert.deepEqual(hrefs(items, { region: '전남광주통합특별시' }), ['gwangju']);
  assert.deepEqual(hrefs(items, { kind: '공공분양' }), ['public']);
  assert.deepEqual(hrefs(items, { newlywedOnly: true }), ['gwangju']);
  assert.deepEqual(hrefs(items, { query: '거모동' }), ['public']);
  assert.deepEqual(hrefs(items, { query: '전남광주통합특별시 북구' }), ['gwangju']);
});

test('sorts by announcement, or by deadline with unknown deadlines last', () => {
  const items = [
    item('undated', { closesOn: null, announceDate: '2026-12-05' }),
    item('late', { closesOn: '2026-12-30', announceDate: '2026-12-03' }),
    item('soon', { closesOn: '2026-12-14', announceDate: '2026-11-01' }),
  ];
  assert.deepEqual(hrefs(items), ['undated', 'late', 'soon']);
  assert.deepEqual(hrefs(items, { sort: 'deadline' }), ['soon', 'late', 'undated']);
});

test('shows the most recently closed sales first', () => {
  const items = [
    item('earlier', { status: '마감', closesOn: '2026-11-01', announceDate: '2026-10-20' }),
    item('recent', { status: '마감', closesOn: '2026-12-10', announceDate: '2026-10-10' }),
  ];
  assert.deepEqual(hrefs(items, { status: '마감', sort: 'deadline' }), ['recent', 'earlier']);
});

test('every word of the query must match, in any field and order', () => {
  const items = [
    item('siheung', { title: '거모 자이', location: '경기 시흥시 거모동' }),
    item('busan', { title: '해운대 자이', regions: ['부산광역시|해운대구'] }),
  ];
  assert.deepEqual(hrefs(items, { query: '자이 시흥' }), ['siheung']);
});
