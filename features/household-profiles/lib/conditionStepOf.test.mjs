import assert from 'node:assert/strict';
import { test } from 'node:test';

import { conditionQuestions } from './conditionDraft.ts';
import { conditionStepOf } from './conditionStepOf.ts';

test('빈 조건을 묻는 질문 번호를 찾는다', () => {
  assert.equal(conditionStepOf('vehicleValueKrw'), 6);
  assert.equal(conditionStepOf('marriage_registered_on'), 2);
  assert.equal(conditionStepOf('partner_residence_since'), 8);
  assert.equal(conditionStepOf('marriage_status'), 1);
  assert.equal(conditionStepOf('applicant_residence_district'), 7);
});

test('질문이 다루는 모든 조건을 찾는다', () => {
  conditionQuestions.forEach(({ fields, housing }, step) => {
    for (const key of [...fields, ...housing]) assert.equal(conditionStepOf(key), step, key);
  });
});

test('묻는 질문이 없으면 undefined', () => {
  assert.equal(conditionStepOf('housing_conditions'), undefined);
});
