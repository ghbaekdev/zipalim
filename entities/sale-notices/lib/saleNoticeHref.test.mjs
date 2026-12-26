import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../housing-notices/lib/housingDocuments.ts';
import { organizedSaleHrefs, saleNoticeHrefs, salesOpeningNotice } from './saleNoticeHref.ts';

const item = (slug, fields) => ({
  slug,
  kind: '분양',
  title: `${slug} 공공분양주택`,
  supplier: 'LH',
  pdfStatus: 'parsed',
  pdfUrl: `https://example.test/${slug}.pdf`,
  pdfHash: slug.padEnd(64, '0'),
  ...fields,
});
const brief = (notice) => ({
  notice_slug: notice.slug,
  document_version: housingDocumentVersion(notice),
});
const sale = (id, ...catalogSlugs) => ({
  id,
  catalogSlugs,
  application: { startsOn: '2026-12-10', endsOn: '2026-12-13' },
  competition: null,
});
const competition = { newlywed: null, newborn: null, general: [], scores: [] };
const href = (notice, catalog, briefs, today = '2026-12-13') =>
  saleNoticeHrefs(catalog, briefs, today)(notice);

const suwon = item('sale-1539');

test('정리된 상세가 있으면 그 공고의 상세를 연다', () => {
  const linked = sale('2026000648', 'sale-1539');
  assert.equal(href(linked, [suwon], [brief(suwon)]), '/housing/sale-1539');
  assert.equal(organizedSaleHrefs([suwon], [brief(suwon)])(linked), '/housing/sale-1539');
});

test('여럿이면 앞선 공고가 먼저고, 앞선 공고에 정리된 상세가 없으면 다음 공고다', () => {
  const [first, second] = [item('sale-2'), item('sale-1')];
  const linked = sale('1', 'sale-2', 'sale-1');
  const catalog = [second, first];
  assert.equal(href(linked, catalog, [brief(second), brief(first)]), '/housing/sale-2');
  assert.equal(href(linked, catalog, [brief(second)]), '/housing/sale-1');
});

test('brief가 없는 공고에 묶인 청약홈 두 건은 각자의 청약홈 화면을 연다', () => {
  const gh = item('gh-65302');
  assert.deepEqual(
    [sale('1', 'gh-65302'), sale('2', 'gh-65302')].map((notice) =>
      href(notice, [gh], [brief(suwon)]),
    ),
    ['/housing/sales/1', '/housing/sales/2'],
  );
});

test('묶인 공고가 없거나 상세를 읽지 못했으면 청약홈 화면을 연다', () => {
  assert.equal(href(sale('2026000616'), [suwon], [brief(suwon)]), '/housing/sales/2026000616');
  assert.equal(href(sale('2026000648', 'sale-1539'), [suwon], []), '/housing/sales/2026000648');
  assert.equal(
    href(sale('2026000648', 'sale-1539'), [], [brief(suwon)]),
    '/housing/sales/2026000648',
  );
  assert.equal(organizedSaleHrefs([suwon], [])(sale('2026000648', 'sale-1539')), null);
});

test('정정공고로 바뀐 공고는 지금 대표 공고의 상세를 연다', () => {
  const old = item('sale-1', { duplicateOf: 'sale-2' });
  const current = item('sale-2');
  const linked = sale('1', 'sale-1');
  assert.equal(href(linked, [old, current], [brief(current)]), '/housing/sale-2');
  assert.equal(
    href(linked, [old, current], [{ ...brief(current), notice_slug: 'sale-1' }]),
    '/housing/sales/1',
  );
});

test('원문이 바뀌었거나 취소된 공고의 상세는 열지 않는다', () => {
  const linked = sale('1', 'sale-1539');
  const corrected = { ...suwon, pdfHash: 'f'.repeat(64) };
  const cancelled = { ...suwon, pdfStatus: 'cancelled' };
  assert.equal(href(linked, [corrected], [brief(suwon)]), '/housing/sales/1');
  assert.equal(href(linked, [cancelled], [brief(suwon)]), '/housing/sales/1');
});

test('상세를 여는 청약홈 공고만 되돌아갈 곳으로 찾는다', () => {
  const other = item('sale-1534');
  const sales = [sale('1', 'sale-1539'), sale('2', 'sale-1534'), sale('3', 'sale-1539'), sale('4')];
  const ids = (slug, briefs) =>
    salesOpeningNotice(slug, sales, [suwon, other], briefs).map(({ id }) => id);
  assert.deepEqual(ids('sale-1539', [brief(suwon), brief(other)]), ['1', '3']);
  assert.deepEqual(ids('sale-1534', [brief(suwon)]), []);
});

test('마감하고 경쟁 정보가 나온 공고만 청약홈 화면을 연다', () => {
  const pending = sale('1', 'sale-1539');
  const published = { ...pending, competition };
  const open = (notice, today) => href(notice, [suwon], [brief(suwon)], today);
  assert.equal(open(published, '2026-12-14'), '/housing/sales/1');
  assert.equal(open(pending, '2026-12-14'), '/housing/sale-1539');
  // 마지막 날까지는 접수 중이다.
  assert.equal(open(published, '2026-12-13'), '/housing/sale-1539');
  assert.equal(open(published, '2026-12-09'), '/housing/sale-1539');
});

test('경쟁 정보가 나와도 두 화면은 서로 이어진다', () => {
  const published = { ...sale('1', 'sale-1539'), competition };
  assert.equal(organizedSaleHrefs([suwon], [brief(suwon)])(published), '/housing/sale-1539');
  assert.deepEqual(salesOpeningNotice('sale-1539', [published], [suwon], [brief(suwon)]), [
    published,
  ]);
});
