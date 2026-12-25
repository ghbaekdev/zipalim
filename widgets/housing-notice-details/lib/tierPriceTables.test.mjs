import assert from 'node:assert/strict';
import test from 'node:test';

import { tierPriceTables } from './tierPriceTables.ts';

const LOW = '소득 50% 이하';
const HIGH = '소득 50% 초과 70% 이하';
const tiers = [LOW, HIGH].map((supplyType) => ({ supplyType, label: supplyType }));
const unit = (supplyType, depositKrw, monthlyRentKrw) => ({
  supplyType,
  houseType: '202호',
  exclusiveAreaM2: 42.91,
  count: 1,
  depositKrw,
  monthlyRentKrw,
  salePriceKrw: null,
});
const detail = (high, count = 1) => ({
  facts: { tenure: '월세', recruitUnits: count, costs: {}, conversion: null },
  locations: Array.from({ length: count }, (_, i) => ({
    name: `심쿵 ${i + 1}호`,
    address: `서울 ${i}`,
    units: [unit(LOW, 20_250_000, 264_000), unit(HIGH, ...high)],
  })),
});

test('sh-314821: 모든 구간을 함께 적은 금액과 구간마다의 금액을 만든다', () => {
  const tables = tierPriceTables(detail([33_770_000, 439_900]), tiers);
  assert.deepEqual(
    tables?.map(({ supplyType, prices }) => [supplyType, prices.homes.map(({ price }) => price)]),
    [
      [null, ['보증금 2,025만원 ~ 3,377만원, 월 26만 4,000원 ~ 43만 9,900원']],
      [LOW, ['보증금 2,025만원, 월 26만 4,000원']],
      [HIGH, ['보증금 3,377만원, 월 43만 9,900원']],
    ],
  );
});

test('구간이 없거나, 금액을 하나도 모르는 구간이 있거나, 집 찾기가 있는 공고면 null이다', () => {
  assert.equal(tierPriceTables(detail([33_770_000, 439_900]), []), null);
  assert.equal(tierPriceTables(detail([null, null]), tiers), null);
  assert.equal(tierPriceTables(detail([33_770_000, 439_900], 5), tiers), null);
});
