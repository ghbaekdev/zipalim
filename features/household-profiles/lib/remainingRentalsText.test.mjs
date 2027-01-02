import assert from 'node:assert/strict';
import test from 'node:test';

import { remainingRentalsText } from './remainingRentalsText.ts';

test('says how many rentals the answers leave', () => {
  assert.equal(remainingRentalsText(32, true), '지금까지 답으로 남은 임대 공고 32건');
});

test('suggests more regions only when some are chosen', () => {
  assert.equal(
    remainingRentalsText(0, true),
    '지금까지 답으로 남은 임대 공고가 없어요. 희망 지역을 넓혀 보세요.',
  );
  assert.equal(remainingRentalsText(0, false), '지금까지 답으로 남은 임대 공고가 없어요.');
});

test('says nothing when the notices could not be counted', () => {
  assert.equal(remainingRentalsText(null, true), null);
});
