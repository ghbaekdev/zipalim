import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../housing-notices/lib/housingDocuments.ts';
import { saleIndexing } from './saleIndexing.ts';

const notice = {
  slug: 'sale-1',
  kind: '분양',
  title: '공공분양주택',
  supplier: 'LH',
  pdfStatus: 'parsed',
  pdfUrl: 'https://example.test/1.pdf',
  pdfHash: '1'.repeat(64),
};
const brief = { notice_slug: 'sale-1', document_version: housingDocumentVersion(notice) };
const sale = (...catalogSlugs) => ({
  id: '1',
  catalogSlugs,
  application: { startsOn: '2026-12-10', endsOn: '2026-12-13' },
});
const at = (today, item, catalog = [notice], briefs = [brief]) =>
  saleIndexing(catalog, briefs, today)(item);

test('a closed sale without an organized detail is kept out of search', () => {
  assert.deepEqual(at('2026-12-14', sale()), { organized: null, thin: true });
  assert.deepEqual(at('2026-12-13', sale()), { organized: null, thin: false });
  assert.deepEqual(at('2026-12-09', sale()), { organized: null, thin: false });
});

test('a sale with an organized detail points at it, closed or not', () => {
  for (const today of ['2026-12-10', '2026-12-14'])
    assert.deepEqual(at(today, sale('sale-1')), { organized: notice, thin: false });
});

test('a failed read never takes a sale out of search', () => {
  assert.deepEqual(at('2026-12-14', sale('sale-1'), null), { organized: null, thin: false });
  assert.deepEqual(at('2026-12-14', sale('sale-1'), [notice], null), {
    organized: null,
    thin: false,
  });
});
