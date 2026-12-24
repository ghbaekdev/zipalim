import assert from 'node:assert/strict';
import test from 'node:test';

import { homeSelectionNote } from './homeSelectionNote.ts';

const NOTE = '공고문에 집 목록이 없어요';
const unit = (fields = {}) => ({
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...fields,
});
const note = (...units) => homeSelectionNote({ locations: [{ units }] });

test('집 목록이 없거나 모든 집의 금액을 모르면 알린다', () => {
  assert.equal(homeSelectionNote({ locations: [] }), NOTE);
  // 규격 2 이전에 정리한 상세
  assert.equal(homeSelectionNote({}), NOTE);
  assert.equal(note(), NOTE);
  assert.equal(note(unit(), unit()), NOTE);
});

test('금액을 하나라도 알면 알리지 않는다', () => {
  assert.equal(note(unit(), unit({ depositKrw: 1_000_000 })), null);
  assert.equal(note(unit({ salePriceKrw: 400_000_000 })), null);
  // 월세 0원도 아는 금액이다.
  assert.equal(note(unit({ monthlyRentKrw: 0 })), null);
});
