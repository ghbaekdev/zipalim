import assert from 'node:assert/strict';
import test from 'node:test';

import { findRentUnit } from './findRentUnit.ts';

const unit = (key, depositKrw, monthlyRentKrw) => ({ key, depositKrw, monthlyRentKrw });
const places = [
  { name: '가', units: [unit('a', 1_000_000, 100_000)] },
  {
    name: '나',
    units: [
      unit('b', 2_000_000, 100_000),
      unit('c', 1_000_000, 100_000),
      unit('d', 1_000_000, 100_000),
    ],
  },
];
const find = (placeName, depositKrw, monthlyRentKrw) =>
  findRentUnit(places, { placeName, depositKrw, monthlyRentKrw });

test('단지와 금액이 모두 같은 첫 주택형을 찾는다', () => {
  assert.deepEqual(find('나', 1_000_000, 100_000), { placeName: '나', unitKey: 'c' });
});

test('단지나 금액이 다르면 찾지 않는다', () => {
  assert.equal(find('다', 1_000_000, 100_000), null);
  assert.equal(find('가', 2_000_000, 100_000), null);
  assert.equal(find('가', 1_000_000, 200_000), null);
});
