import assert from 'node:assert/strict';
import test from 'node:test';

import { describeTerms } from './describeTerms.ts';

const increase = { ratePercent: 6.7, maxRentShare: 0.6 };
const decrease = { ratePercent: 3.5, maxDepositShare: null };

test('공고문에 있는 이율과 단위를 공고문 기준으로 적는다', () => {
  assert.equal(
    describeTerms({ increase, decrease, stepKrw: 100_000 }),
    '증액 연 6.7%, 감액 연 3.5%, 10만원 단위 (공고문 기준)',
  );
});

test('공고문에 단위가 없으면 계산기가 정한 단위라고 적는다', () => {
  assert.equal(
    describeTerms({ increase, decrease: null, stepKrw: null }),
    '증액 연 6.7% (공고문 기준) · 공고문에 전환 단위가 없어 100만원씩 계산해요',
  );
});
