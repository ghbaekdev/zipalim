import assert from 'node:assert/strict';
import test from 'node:test';

import { applyConversion } from './rent-conversions.mjs';

const unit = (houseType, depositKrw) => ({
  supplyType: '일반',
  houseType,
  depositKrw,
  monthlyRentKrw: 100_000,
});
const result = {
  facts: { tenure: '월세' },
  locations: [{ name: '가', units: [unit('16A', 1_000), unit('26A', 2_000)] }],
};
const conversion = { allowed: true };
const limit = {
  place: '가',
  supplyType: '일반',
  houseType: '26A',
  depositKrw: 2_000,
  minDepositKrw: 500,
  maxDepositKrw: 3_000,
};

test('전환 조건과 맞는 주택형의 한도만 채우고 원본은 바꾸지 않는다', () => {
  const before = structuredClone(result);
  const applied = applyConversion(result, { conversion, unitLimits: [limit] });
  assert.deepEqual(result, before);
  assert.deepEqual(applied.facts, { tenure: '월세', conversion });
  assert.deepEqual(applied.locations[0].units, [
    unit('16A', 1_000),
    { ...unit('26A', 2_000), minDepositKrw: 500, maxDepositKrw: 3_000 },
  ]);
});

test('맞는 주택형이 없는 한도가 있으면 던진다', () => {
  assert.throws(
    () => applyConversion(result, { conversion, unitLimits: [{ ...limit, depositKrw: 2_001 }] }),
    /26A/,
  );
});
