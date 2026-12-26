import assert from 'node:assert/strict';
import test from 'node:test';

import { newlywedCosts } from './newlywedCosts.ts';

const unit = (supplyType, depositKrw, monthlyRentKrw) => ({
  supplyType,
  depositKrw,
  monthlyRentKrw,
});
const costs = (units, targetGroups = ['청년', '신혼부부'], tenure = '월세') =>
  newlywedCosts({ tenure, targetGroups }, [{ units }]);

test('only the homes offered to couples count', () => {
  assert.deepEqual(
    costs([
      unit('청년(소득있음)', 36000000, 144000),
      unit('신혼부부', 84000000, 336000),
      unit('신혼부부', 92000000, 368000),
      unit('신혼부부·한부모가족(주거약자용)', 10000000, 10000),
    ]),
    { deposit: { min: 84000000, max: 92000000 }, rent: { min: 336000, max: 368000 } },
  );
});

test('a notice only for couples may name its homes by income', () => {
  assert.deepEqual(
    costs(
      [
        unit('수급자·지원대상 한부모가족·차상위계층 · 시중 시세 30%', 4625000, 106020),
        unit('그 외(소득 70% 이하, 맞벌이 90% 이하) · 시중 시세 40%', 4625000, 150530),
      ],
      ['신혼부부', '예비신혼부부', '한부모가족', '수급자·차상위'],
    ),
    { deposit: { min: 4625000, max: 4625000 }, rent: { min: 150530, max: 150530 } },
  );
});

test('a zero rent on a jeonse-type home is unknown, not free', () => {
  assert.deepEqual(costs([unit('신혼부부', 63913000, 0)], ['신혼부부'], '전세'), {
    deposit: { min: 63913000, max: 63913000 },
    rent: null,
  });
});

test('homes without amounts or without couples give nothing', () => {
  assert.equal(costs([unit('신혼부부', null, null)]), null);
  assert.equal(costs([unit('청년', 36000000, 144000)]), null);
  assert.equal(costs([unit('일반', 36000000, 144000)], ['청년']), null);
  assert.equal(newlywedCosts({ tenure: '월세', targetGroups: ['신혼부부'] }, null), null);
});
