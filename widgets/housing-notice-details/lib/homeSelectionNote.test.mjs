import assert from 'node:assert/strict';
import test from 'node:test';

import { homeSelectionNote } from './homeSelectionNote.ts';

const NO_HOMES = '공고문에 집 목록이 없어요';
const unit = (fields = {}) => ({
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...fields,
});
const note = (...units) => homeSelectionNote({ locations: [{ units }] });

test('집이 하나도 없으면 집 목록이 없다고 알린다', () => {
  assert.equal(homeSelectionNote({ locations: [] }), NO_HOMES);
  // 규격 2 이전에 정리한 상세
  assert.equal(homeSelectionNote({}), NO_HOMES);
  assert.equal(note(), NO_HOMES);
});

test('집은 있는데 금액을 하나도 모르면 공고문을 보라고 한다', () => {
  // sale-1536: 층마다 분양가가 달라 집에 금액을 적지 않았다.
  assert.equal(note(unit(), unit()), '금액은 공고문에서 확인해 주세요');
});

test('금액을 하나라도 알면 알리지 않는다', () => {
  assert.equal(note(unit(), unit({ depositKrw: 1_000_000 })), null);
  assert.equal(note(unit({ salePriceKrw: 400_000_000 })), null);
  // 월세 0원도 아는 금액이다.
  assert.equal(note(unit({ monthlyRentKrw: 0 })), null);
});
