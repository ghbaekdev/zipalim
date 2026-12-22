import assert from 'node:assert/strict';
import test from 'node:test';

import { budgetText, parseBudget } from './parseBudget.ts';

const settled = (maxKrw) => ({ maxKrw, invalid: false });

test('전세는 억원으로 읽고 쉼표도 소수점으로 본다', () => {
  assert.deepEqual(parseBudget('3.5', 'deposit'), settled(350_000_000));
  assert.deepEqual(parseBudget('3,5', 'deposit'), settled(350_000_000));
  assert.deepEqual(parseBudget(' 3 ', 'deposit'), settled(300_000_000));
});

test('월세는 만원으로 읽고 쉼표는 천 단위 구분이다', () => {
  assert.deepEqual(parseBudget('25', 'rent'), settled(250_000));
  assert.deepEqual(parseBudget('1,000', 'rent'), settled(10_000_000));
});

test('빈칸과 0은 제한 없음이다', () => {
  assert.deepEqual(parseBudget('', 'deposit'), settled(null));
  assert.deepEqual(parseBudget('0', 'rent'), settled(null));
});

test('숫자로 읽을 수 없으면 제한 없이 두고 알린다', () => {
  for (const text of ['.', '억', '-1', '3.5.1'])
    assert.deepEqual(parseBudget(text, 'deposit'), { maxKrw: null, invalid: true }, text);
});

test('예산을 다시 입력칸의 글자로 바꾼다', () => {
  assert.equal(budgetText(350_000_000, 'deposit'), '3.5');
  assert.equal(budgetText(250_000, 'rent'), '25');
  assert.equal(budgetText(null, 'rent'), '');
});
