import assert from 'node:assert/strict';
import test from 'node:test';

import { contractDeposit, contractDepositPercent } from './contractDeposit.ts';

const percent = (value) => ({ value, source: { documentHash: 'a', page: 5 } });

test('보증금에 비율을 곱해 만원에서 반올림한다', () => {
  assert.equal(contractDeposit(255_060_000, percent(10)), '계약금 약 2,551만원');
  assert.equal(contractDeposit(84_960_000, percent(5)), '계약금 약 425만원');
  assert.equal(contractDeposit(1_388_400_000, percent(10)), '계약금 약 1억 3,884만원');
});

test('금액이나 비율을 모르면 적지 않는다', () => {
  assert.equal(contractDeposit(null, percent(10)), null);
  assert.equal(contractDeposit(255_060_000, null), null);
  // 저장된 JSON에 숫자가 빠졌을 때
  assert.equal(contractDeposit(255_060_000, percent(undefined)), null);
});

test('1만원 미만이면 적지 않는다', () => {
  assert.equal(contractDeposit(0, percent(10)), null);
  assert.equal(contractDeposit(99_990, percent(10)), null);
  assert.equal(contractDeposit(100_000, percent(10)), '계약금 약 1만원');
});

test('보증금 비율을 고를 수 있으면 계약금을 한 금액으로 적지 않게 비율을 비운다', () => {
  const contract = percent(10);
  const option = { supplyType: '일반', houseType: '19B', percent: 50 };
  const of = (depositOptions) =>
    contractDepositPercent({ contractDepositPercent: contract, depositOptions });
  assert.equal(of([]), contract);
  assert.equal(of([option, { ...option, percent: 60 }]), null);
  assert.equal(contractDepositPercent(null), null);
});
