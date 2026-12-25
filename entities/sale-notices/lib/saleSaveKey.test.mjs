import assert from 'node:assert/strict';
import test from 'node:test';

import {
  catalogSaveKeys,
  parseSaleSaveKey,
  saleItemKey,
  saleSaveKey,
  savedSaleKeys,
} from './saleSaveKey.ts';

test('청약홈 id와 저장 키를 오간다', () => {
  assert.equal(saleSaveKey('2026000123'), 'applyhome-2026000123');
  assert.equal(parseSaleSaveKey('applyhome-2026000123'), '2026000123');
  assert.equal(parseSaleSaveKey('sale-12'), null);
  assert.equal(parseSaleSaveKey('applyhome-'), null);
  assert.equal(parseSaleSaveKey('applyhome-12a'), null);
});

test('묶인 카탈로그 slug도 같은 분양의 저장 키다', () => {
  const links = new Map([
    ['sale-7', '100'],
    ['lh-9', '100'],
    ['sale-8', '200'],
  ]);
  assert.deepEqual(savedSaleKeys('100', links), ['applyhome-100', 'sale-7', 'lh-9']);
  assert.deepEqual(savedSaleKeys('300', links), ['applyhome-300']);
});

test('카탈로그 공고의 저장 키는 입력 slug를 앞세우고 묶인 청약홈 공고의 키를 더한다', () => {
  const links = new Map([
    ['sale-7', '100'],
    ['lh-9', '100'],
    ['sale-8', '200'],
  ]);
  assert.deepEqual(catalogSaveKeys(['sale-7'], links), ['sale-7', 'applyhome-100', 'lh-9']);
  // 관련 slug 가운데 하나만 묶여 있어도 청약홈 키를 더한다.
  assert.deepEqual(catalogSaveKeys(['sale-1', 'lh-9'], links), [
    'sale-1',
    'lh-9',
    'applyhome-100',
    'sale-7',
  ]);
  // 묶인 공고가 없으면 입력 그대로, 중복은 한 번만.
  assert.deepEqual(catalogSaveKeys(['sale-1', 'sale-1'], links), ['sale-1']);
  assert.deepEqual(catalogSaveKeys(['sale-1'], new Map()), ['sale-1']);
});

test('목록 줄의 키는 주소가 같아도 공고마다 다르다', () => {
  assert.equal(saleItemKey({ applyhomeId: '1' }), 'applyhome-1');
  assert.equal(saleItemKey({ applyhomeId: '2' }), 'applyhome-2');
  assert.equal(saleItemKey({ catalogSlug: 'lh-1' }), 'lh-1');
});
