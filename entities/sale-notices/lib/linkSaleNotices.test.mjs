import assert from 'node:assert/strict';
import test from 'node:test';

import { linkSaleNotices, saleBlockKey } from './linkSaleNotices.ts';

const day = '2026-10-30';
const sale = (title, fields) => ({
  id: title,
  title,
  kind: '공공분양',
  announceDate: day,
  catalogSlugs: [],
  ...fields,
});
const item = (slug, title, fields) => ({
  slug,
  title,
  kind: '분양',
  supplier: 'LH',
  announceDate: day,
  ...fields,
});
const links = (sales, catalog) =>
  linkSaleNotices(sales, catalog).map(({ catalogSlugs }) => catalogSlugs);

test('reads the same district and block from both titles', () => {
  for (const [applyhome, catalog] of [
    ['시흥거모지구 A-10블록 공공분양주택(본청약)', '시흥거모 A-10블록 공공분양주택 입주자모집공고'],
    ['의정부우정 A2블록 공공분양주택(본청약)', '의정부우정 A-2블록 공공분양주택 입주자모집공고'],
    ['양주회천지구 A-26블록 공공분양주택', '[정정공고]양주회천 A-26BL 공공분양주택 입주자모집공고'],
    ['병점복합타운 주복1블록 공공분양', '병점복합타운 주복1블록 공공분양주택 입주자모집공고'],
    [
      '광교 자연앤 센트레빌(A17BL) 공공분양주택',
      '광교 A17블록 자연&센트레빌 지분적립형 분양주택 및 공공분양주택 입주자 모집공고',
    ],
    [
      '시흥 거모 아테라(시흥거모 A-6BL) 신혼희망타운(공공분양)(본청약)',
      '시흥거모 A-6블록 신혼희망타운',
    ],
    [
      '고덕강일지구 3단지 토지임대부(본청약)',
      '[정정] 고덕강일지구 3단지 토지임대부 분양주택 입주자모집공고',
    ],
  ]) {
    assert.ok(saleBlockKey(applyhome), applyhome);
    assert.equal(saleBlockKey(applyhome), saleBlockKey(catalog));
  }
});

test('keeps blocks apart and ignores titles without one', () => {
  assert.notEqual(saleBlockKey('안산신길2 A-6블록'), saleBlockKey('안산신길2지구 B-1블록'));
  assert.notEqual(saleBlockKey('고양장항 A-2, A-5블록'), saleBlockKey('고양장항 A-5블록'));
  assert.equal(saleBlockKey('삼도이동 2지구 토지임대부 공공분양주택'), null);
  assert.equal(saleBlockKey('A-1블록 공공분양주택'), null);
});

test('links a public sale announced on the same day', () => {
  const catalog = [item('lh-1', '안산신길2 B-1블록 입주자모집공고')];
  const title = '안산신길2지구 B-1블록 공공분양주택';
  assert.deepEqual(links([sale(title)], catalog), [['lh-1']]);
  assert.deepEqual(links([sale(title, { kind: '신혼희망타운' })], catalog), [['lh-1']]);
  assert.deepEqual(links([sale(title, { announceDate: '2026-10-29' })], catalog), [[]]);
  assert.deepEqual(links([sale(title, { kind: '민영' })], catalog), [[]]);
  assert.deepEqual(links([sale(title)], [{ ...catalog[0], kind: '임대' }]), [[]]);
});

test('leaves a sale alone when two different notices fit', () => {
  const catalog = [
    item('lh-1', '안산신길2 B-1블록 입주자모집공고'),
    item('lh-2', '안산신길2 B-1블록 추가입주자모집공고'),
  ];
  assert.deepEqual(links([sale('안산신길2 B-1블록')], catalog), [[]]);
});

test('treats a correction and its original as one notice, the correction first', () => {
  const catalog = [
    item('lh-1', '안산신길2 B-1블록 입주자모집공고'),
    item('lh-2', '[정정공고]안산신길2 B-1블록 입주자모집공고'),
  ];
  assert.deepEqual(links([sale('안산신길2 B-1블록')], catalog), [['lh-2', 'lh-1']]);
});

test('links a notice corrected twice, the latest correction first', () => {
  const title = '고양창릉 S-4블록 공공분양주택 입주자모집공고';
  const catalog = [
    item('lh-0000061134', title),
    item('lh-0000061144', `[정정공고][정정공고]${title}`),
    item('lh-0000061139', `[정정공고]${title}`),
  ];
  assert.deepEqual(links([sale('고양창릉지구 S-4블록 공공분양주택(본청약)')], catalog), [
    ['lh-0000061144', 'lh-0000061139', 'lh-0000061134'],
  ]);
});

test('uses the current notice of a recruitment', () => {
  const catalog = [
    item('lh-1', '안산신길2 B-1블록 입주자모집공고', { duplicateOf: 'lh-2' }),
    item('lh-2', '안산신길2 B-1블록 입주자모집공고'),
  ];
  assert.deepEqual(links([sale('안산신길2 B-1블록')], catalog), [['lh-2']]);
});

test('links two sales to the notice that covers both', () => {
  const catalog = [item('gh-1', '광교 A17블록 지분적립형 분양주택 및 공공분양주택')];
  const sales = [
    sale('광교 자연앤 센트레빌(A17BL) 공공분양주택'),
    sale('광교 자연앤 센트레빌(A17BL) 지분적립형 분양주택'),
  ];
  assert.deepEqual(links(sales, catalog), [['gh-1'], ['gh-1']]);
});

test('links a private sale to the catalog notice made from it, by number', () => {
  const sales = [sale('2026000652', { kind: '민영' }), sale('2026000608', { kind: '민영' })];
  const catalog = [item('sale-2026000652', '서대문포레스트힐 중앙하이츠')];
  assert.deepEqual(links(sales, catalog), [['sale-2026000652'], []]);
});
