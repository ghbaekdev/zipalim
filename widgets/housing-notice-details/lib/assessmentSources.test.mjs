import assert from 'node:assert/strict';
import { test } from 'node:test';

import { assessmentSources } from './assessmentSources.ts';

const eligibility = { id: 'eligibility', source: { documentHash: 'a', page: 2 } };
const incomeAssets = { id: 'incomeAssets', source: { documentHash: 'a', page: 5 } };

test('소득·자산은 소득·자산 섹션, 나머지는 신청 자격 섹션의 원문을 쓴다', () => {
  const sources = assessmentSources([eligibility, incomeAssets]);
  for (const key of ['income', 'totalAssets', 'car']) assert.equal(sources[key].page, 5);
  for (const key of ['homeless', 'marriage', 'target']) assert.equal(sources[key].page, 2);
});

test('섹션이 없으면 신청 자격으로 대신하고, 그것도 없으면 비운다', () => {
  assert.equal(assessmentSources([eligibility]).income.page, 2);
  assert.equal(assessmentSources([incomeAssets]).homeless, undefined);
  assert.deepEqual(assessmentSources([]), {});
});
