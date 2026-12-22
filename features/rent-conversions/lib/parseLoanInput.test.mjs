import assert from 'node:assert/strict';
import test from 'node:test';

import { parseManwon, parseRate } from './parseLoanInput.ts';

test('만원 단위 금액을 원으로 읽는다', () => {
  assert.equal(parseManwon('5,000'), 50000000);
  assert.equal(parseManwon('0'), 0);
  for (const text of ['', ' ', '-1', '1.5', '많음']) assert.equal(parseManwon(text), null);
});

test('금리는 0~20 사이만 받고 쉼표 소수점도 읽는다', () => {
  assert.equal(parseRate('3.5'), 3.5);
  assert.equal(parseRate('3,5'), 3.5);
  assert.equal(parseRate('3.'), 3);
  assert.equal(parseRate('0'), 0);
  for (const text of ['', '.', '21', '-1', '3.5.1']) assert.equal(parseRate(text), null);
});
