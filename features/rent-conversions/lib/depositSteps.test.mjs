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

test('최소 증액이 있으면 첫 칸에서 그만큼 올리고 다음부터 단위만큼 움직인다', () => {
  const range = { minKrw: 3222000, maxKrw: 13222000, stepKrw: 1000000, minAddedKrw: 5000000 };
  const steps = depositSteps(3222000, range);
  assert.deepEqual([steps.min, steps.max], [0, 6]);
  assert.deepEqual([0, 1, 2, 6].map(steps.depositAt), [3222000, 8222000, 9222000, 13222000]);
});

test('한도가 최소 증액보다 작으면 올릴 수 없다', () => {
  const range = { minKrw: 3222000, maxKrw: 6222000, stepKrw: 1000000, minAddedKrw: 5000000 };
  assert.equal(depositSteps(3222000, range).max, 0);
});
