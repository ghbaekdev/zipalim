import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDetailToc } from './housingDetailToc.ts';

const sections = [
  { id: 'overview', title: '단지 개요' },
  { id: 'units', title: '모집대상 주택' },
];
const ids = (detail) => housingDetailToc(detail).map(({ id }) => id);

test('공고 섹션에 본문과 같은 번호와 이동 위치를 붙인다', () => {
  assert.deepEqual(housingDetailToc({ sections, unresolved: [] }).slice(3, 5), [
    { id: 'detail-overview', label: '단지 개요', number: '01' },
    { id: 'detail-units', label: '모집대상 주택', number: '02' },
  ]);
});

test('확인하지 못한 내용은 있을 때만 넣는다', () => {
  assert.ok(!ids({ sections, unresolved: [] }).includes('detail-unresolved'));
  assert.equal(ids({ sections, unresolved: ['주차 대수'] }).at(-2), 'detail-unresolved');
});

test('전환 계산기는 비용 섹션 바로 뒤에 번호 없이 넣는다', () => {
  const item = { id: 'rent-conversion', label: '보증금·월세 바꿔보기' };
  const withCosts = [
    ...sections,
    { id: 'costs', title: '임대조건' },
    { id: 'notes', title: '유의' },
  ];
  const toc = housingDetailToc({ sections: withCosts, unresolved: [] }, { rentConversion: true });
  const index = toc.findIndex(({ id }) => id === 'detail-costs');
  assert.deepEqual(toc[index + 1], item);
  assert.equal(toc[index + 2].number, '04');
  assert.deepEqual(
    housingDetailToc({ sections, unresolved: [] }, { rentConversion: true })[3],
    item,
  );
});

test('집 찾기는 주택 섹션 뒤, 전환 계산기는 비용 섹션 뒤에 둔다', () => {
  const both = { homeFinder: true, rentConversion: true };
  const order = (list) =>
    housingDetailToc({ sections: list, unresolved: [] }, both)
      .slice(2, -1)
      .map(({ id, number }) => (number ? `${number} ${id}` : id));
  assert.deepEqual(order([...sections, { id: 'costs', title: '임대조건' }]), [
    'housing-match',
    '01 detail-overview',
    '02 detail-units',
    'home-finder',
    '03 detail-costs',
    'rent-conversion',
  ]);
  assert.deepEqual(order([{ id: 'overview', title: '단지 개요' }]), [
    'housing-match',
    'home-finder',
    'rent-conversion',
    '01 detail-overview',
  ]);
});

test('내 조건 카드가 없으면 목차에서도 뺀다', () => {
  const toc = housingDetailToc({ sections, unresolved: [] }, { match: false });
  assert.ok(!toc.some(({ id }) => id === 'housing-match'));
  assert.equal(toc[2].id, 'detail-overview');
});
