import assert from 'node:assert/strict';
import test from 'node:test';

import { matchNoticeRegions } from './matchNoticeRegions.ts';

test('distinguishes exact, approximate and out-of-area supply regions', () => {
  const desired = ['서울특별시', '경기도|고양시', '경기도|파주시'];
  assert.deepEqual(
    matchNoticeRegions(desired, ['서울 강남구', '경기 고양시 덕양구', '경기 북부', '경기 수원시']),
    {
      matched: ['서울 강남구', '경기 고양시 덕양구'],
      approximate: ['경기 북부'],
    },
  );
});

test('a notice written with an old province name still matches', () => {
  const written = ['전라남도 순천시', '광주광역시 북구'];
  assert.deepEqual(matchNoticeRegions(['전남광주통합특별시'], written).matched, written);
  assert.deepEqual(matchNoticeRegions(['전북특별자치도'], ['전라북도 전주시']).matched, [
    '전라북도 전주시',
  ]);
});
