import assert from 'node:assert/strict';
import test from 'node:test';

import { privateSaleNotices } from './private-sales.mjs';
import { mergeNotices, portalReference } from './provider-notices.mjs';

const sale = (id, fields) => ({
  id,
  kind: '민영',
  title: '서대문포레스트힐 중앙하이츠',
  region: '서울특별시|서대문구',
  developer: '조합',
  announceDate: '2026-12-24',
  application: { startsOn: '2027-01-04', endsOn: '2027-01-07' },
  url: `https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancDetail.do?pblancNo=${id}`,
  ...fields,
});

test('private sales still taking applications become catalog notices', () => {
  const sales = [
    sale('2026000652'),
    sale('2026000653', { kind: '공공분양' }),
    sale('2026000654', { application: { startsOn: '2026-12-01', endsOn: '2026-12-24' } }),
    sale('2026000655', { application: { startsOn: '2026-12-01', endsOn: '2026-12-25' } }),
  ];
  const notices = privateSaleNotices(sales, '2026-12-25');
  assert.deepEqual(
    notices.map(({ slug }) => slug),
    ['sale-2026000652', 'sale-2026000655'],
  );
  assert.deepEqual(notices[0].regions, ['서울특별시 서대문구']);
  assert.deepEqual(
    privateSaleNotices(sales, '2026-12-25', ' 2026000655, ').map(({ slug }) => slug),
    ['sale-2026000655'],
  );
});

test('a collected private sale keeps its verified document and never points at Myhome', () => {
  const [notice] = privateSaleNotices([sale('2026000652')], '2026-12-25');
  const first = mergeNotices([], [], [notice]);
  assert.equal(first.notices[0].pdfStatus, 'pending');
  assert.equal(portalReference(first.notices[0]), undefined);
  const verified = { ...first.notices[0], pdfStatus: 'parsed', pdfHash: 'a'.repeat(64) };
  const next = mergeNotices([verified], [], [notice]);
  assert.equal(next.notices.length, 1);
  assert.equal(next.notices[0].pdfHash, verified.pdfHash);
  assert.deepEqual([...next.touched], ['sale-2026000652']);
});
