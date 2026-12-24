import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withSubjectParticle } from './withSubjectParticle.ts';

test('받침에 따라 이/가를 붙인다', () => {
  assert.equal(withSubjectParticle('공급기관'), '공급기관이');
  assert.equal(withSubjectParticle('서울주택도시개발공사'), '서울주택도시개발공사가');
  assert.equal(withSubjectParticle('LH'), 'LH가');
  assert.equal(withSubjectParticle('한국토지주택공사(LH)'), '한국토지주택공사(LH)가');
  assert.equal(withSubjectParticle('(주)한빛'), '(주)한빛이');
  assert.equal(withSubjectParticle('ABL'), 'ABL이');
});
