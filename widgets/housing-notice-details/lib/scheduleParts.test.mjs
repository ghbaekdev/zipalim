import assert from 'node:assert/strict';
import test from 'node:test';

import { foldsPastSteps, stepParts } from './scheduleParts.ts';

const today = '2026-12-25';
const step = (label, when) => ({ label, when });
const items = [
  step('공고', '2026.12.10.(목)'),
  step('서류', '개별 안내'),
  step('접수', '2026.12.21.(월) ~ 12.23.(수)'),
  step('발표', '2027.01.13.(수)'),
];
const numbers = (steps) => steps.map(({ number, label }) => `${number} ${label}`);

test('past steps leave the list but every step keeps its number', () => {
  const { past, rest } = stepParts(items, today);
  assert.deepEqual(numbers(past), ['1 공고', '3 접수']);
  assert.deepEqual(numbers(rest), ['2 서류', '4 발표']);
});

test('without a day to compare with nothing is folded', () => {
  const { past, rest } = stepParts(items);
  assert.deepEqual(past, []);
  assert.deepEqual(numbers(rest), ['1 공고', '2 서류', '3 접수', '4 발표']);
});

test('a schedule with nothing left after the past steps is drawn whole', () => {
  const steps = (...list) => ({ type: 'steps', items: list });
  const [announced, , applied, result] = items;
  assert.equal(foldsPastSteps([steps(announced, applied)], today), false);
  assert.equal(foldsPastSteps([{ type: 'text', text: '문의' }], today), false);
  // sale-1532처럼 단계가 두 묶음이면 어느 쪽에든 남은 일정이 있으면 접는다.
  assert.equal(foldsPastSteps([steps(announced, applied), steps(result)], today), true);
});
