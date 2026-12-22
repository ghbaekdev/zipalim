import assert from 'node:assert/strict';
import test from 'node:test';

import { depositSteps } from './depositSteps.ts';

test('기본 보증금에서 단위만큼 움직이고 한도에서 멈춘다', () => {
  const steps = depositSteps(26856000, { minKrw: 4856000, maxKrw: 36856000, stepKrw: 1000000 });
  assert.deepEqual([steps.min, steps.max], [-22, 10]);
  assert.equal(steps.depositAt(0), 26856000);
  assert.equal(steps.depositAt(3), 29856000);
  assert.equal(steps.depositAt(99), 36856000);
});

test('한도가 단위로 나누어떨어지지 않아도 끝까지 간다', () => {
  const steps = depositSteps(25688000, { minKrw: 6465000, maxKrw: 51688000, stepKrw: 1000000 });
  assert.deepEqual([steps.min, steps.max], [-20, 26]);
  assert.equal(steps.depositAt(-20), 6465000);
  assert.equal(steps.depositAt(-19), 6688000);
});
