import assert from 'node:assert/strict';
import test from 'node:test';

import { applyhomeLinks } from './applyhomeLinks.ts';

const sale = (id, catalogSlugs) => ({ id, catalogSlugs });
const item = (slug, fields) => ({
  slug,
  kind: '분양',
  title: '안산신길2 B-1블록 공공분양주택',
  supplier: 'LH',
  supplyType: '분양주택',
  noticeStatus: '',
  regions: ['경기도'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  pdfStatus: 'parsed',
  ...fields,
});
const links = (sales, catalog) => Object.fromEntries(applyhomeLinks(sales, catalog));

test('maps a linked catalog slug to its Applyhome id', () => {
  assert.deepEqual(links([sale('1', ['lh-1'])], [item('lh-1'), item('lh-9', { title: '다른' })]), {
    'lh-1': '1',
  });
  assert.deepEqual(links([], [item('lh-1')]), {});
});

test('follows the representative notice and later corrections', () => {
  assert.deepEqual(
    links([sale('1', ['lh-1'])], [item('lh-1', { duplicateOf: 'lh-2' }), item('lh-2')]),
    { 'lh-1': '1', 'lh-2': '1' },
  );
  assert.deepEqual(
    links(
      [sale('1', ['lh-1'])],
      [item('lh-1'), item('lh-2', { title: '[정정공고]안산신길2 B-1블록 공공분양주택' })],
    ),
    { 'lh-1': '1', 'lh-2': '1' },
  );
});

test('knows a private sale by its number before the snapshot links it', () => {
  assert.deepEqual(links([sale('2026000652', [])], [item('sale-2026000652')]), {
    'sale-2026000652': '2026000652',
  });
});
