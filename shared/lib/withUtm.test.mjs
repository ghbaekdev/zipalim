import assert from 'node:assert/strict';
import test from 'node:test';

import { withUtm } from './withUtm.ts';

const utm = { source: 'share', medium: 'kakao' };

test('경로와 전체 주소에 꼬리표를 붙인다', () => {
  assert.equal(withUtm('/housing/a', utm), '/housing/a?utm_source=share&utm_medium=kakao');
  assert.equal(
    withUtm('https://zipalim.app/housing/a', utm),
    'https://zipalim.app/housing/a?utm_source=share&utm_medium=kakao',
  );
});
test('있던 검색 파라미터와 해시를 지킨다', () =>
  assert.equal(
    withUtm('/map?notice=a&place=1#top', utm),
    '/map?notice=a&place=1&utm_source=share&utm_medium=kakao#top',
  ));
