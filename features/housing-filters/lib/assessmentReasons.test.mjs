import assert from 'node:assert/strict';
import { test } from 'node:test';

import { assessmentReasons } from './assessmentReasons.ts';

const item = (key, label, status = '확인 필요') => ({
  key,
  label,
  status,
  reason: `${label} 이유`,
});
const reasons = (items, status = '확인 필요') => assessmentReasons({ status, items });
const assets = item('totalAssets', '총자산');
const car = item('car', '자동차');
const marriage = item('marriage', '혼인');

test('자동차는 다른 이유가 둘보다 적을 때만 보여준다', () => {
  assert.deepEqual(reasons([assets, car, marriage]), ['총자산: 총자산 이유', '혼인: 혼인 이유']);
  assert.deepEqual(reasons([car, assets]), ['총자산: 총자산 이유', '자동차: 자동차 이유']);
  assert.deepEqual(reasons([car]), ['자동차: 자동차 이유']);
});

test('전체 결과와 같은 항목만 보여주고 거주지와 적합은 뺀다', () => {
  const residence = item('residence', '거주지');
  const homeless = item('homeless', '무주택', '부적합');
  assert.deepEqual(reasons([homeless, residence, assets]), ['총자산: 총자산 이유']);
  assert.deepEqual(reasons([homeless, assets], '부적합'), ['무주택: 무주택 이유']);
  assert.deepEqual(reasons([item('age', '나이', '적합')], '적합'), []);
});
