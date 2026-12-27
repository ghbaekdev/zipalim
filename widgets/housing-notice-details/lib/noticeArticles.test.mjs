import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeArticles } from './noticeArticles.ts';

const slugs = (supplyType, kind = '임대', title = '입주자 모집') =>
  noticeArticles({ kind, supplyType, title }).map(({ slug }) => slug);

test('the article about the housing type comes first', () => {
  assert.equal(slugs('행복주택')[0], 'happy-housing');
  assert.equal(slugs('국민임대')[0], 'public-rental');
  assert.equal(slugs('매입임대')[0], 'purchased-rental');
  assert.equal(slugs('장기전세')[0], 'long-term-jeonse');
  assert.equal(slugs('청년안심주택(민간임대)')[0], 'youth-safe-housing');
  assert.equal(slugs('민영', '분양')[0], 'private-sale');
  assert.equal(slugs('분양주택', '분양')[0], 'public-sale');
});

test('social housing is not explained with the purchased rental article', () => {
  assert.ok(!slugs('사회주택').includes('purchased-rental'));
});

test('every housing type links to three published articles', () => {
  for (const type of [
    '행복주택',
    '국민임대',
    '매입임대',
    '사회주택',
    '장기전세',
    '청년안심주택',
    '',
  ])
    assert.equal(slugs(type).length, 3, type);
  for (const type of ['민영', '분양주택']) assert.equal(slugs(type, '분양').length, 3, type);
});
