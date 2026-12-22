import assert from 'node:assert/strict';
import test from 'node:test';

import { middleAdIndex } from './middleAdIndex.ts';

const sections = (...ids) => ids.map((id) => ({ id }));

test('세 번째 섹션 뒤에 둔다', () => {
  assert.equal(middleAdIndex(sections('overview', 'units', 'costs', 'eligibility', 'notes')), 2);
});

test('지도와 신청 안내 뒤는 건너뛴다', () => {
  assert.equal(
    middleAdIndex(sections('units', 'costs', 'overview', 'howToApply', 'notes', 'contact')),
    4,
  );
});

test('본문이 짧거나 마땅한 곳이 없으면 두지 않는다', () => {
  assert.equal(middleAdIndex(sections('overview', 'units', 'costs', 'notes')), -1);
  assert.equal(middleAdIndex(sections('units', 'costs', 'overview', 'howToApply', 'notes')), -1);
});

test('전환 계산기 바로 아래에는 두지 않는다', () => {
  const list = sections('overview', 'units', 'costs', 'eligibility', 'notes');
  assert.equal(middleAdIndex(list, { rentConversion: true }), 3);
});

test('집 찾기 카드 바로 아래에는 두지 않는다', () => {
  const list = sections('overview', 'costs', 'units', 'eligibility', 'notes');
  assert.equal(middleAdIndex(list), 2);
  assert.equal(middleAdIndex(list, { homeFinder: true }), 3);
});
