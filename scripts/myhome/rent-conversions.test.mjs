import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { depositRange } from '../../entities/housing-notices/lib/convertRent.ts';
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

test('월세 하한을 모르는 공고는 증액 범위를 추정하지 않는다', async () => {
  const entries = JSON.parse(await readFile(new URL('rent-conversions.json', import.meta.url)));
  const floored = entries.filter(({ conversion }) =>
    conversion.notes.some((note) => note.includes('하한기준액')),
  );
  assert.equal(floored.length, 2);
  const home = { depositKrw: 1_000_000, monthlyRentKrw: 250_000 };
  for (const { slug, conversion } of floored)
    assert.equal(depositRange(home, conversion).maxKrw, home.depositKrw, slug);
});
