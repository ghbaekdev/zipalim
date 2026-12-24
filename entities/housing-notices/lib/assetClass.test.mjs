import assert from 'node:assert/strict';
import test from 'node:test';

import { labelClasses } from './assetClass.ts';

test('reads only the groups a label clearly names', () => {
  assert.deepEqual(labelClasses('신혼부부·고령자'), ['신혼부부', '고령자']);
  assert.deepEqual(labelClasses('예비신혼부부'), ['신혼부부']);
  assert.deepEqual(labelClasses('대학생 계층'), ['대학생']);
  assert.deepEqual(labelClasses('청년 소득있음'), ['청년']);
  assert.deepEqual(labelClasses('출산 자녀 2인 이상'), []);
});

test('an exclusion names no group', () => {
  for (const label of ['신혼부부 외', '그 외', '청년 제외', '대학생 이외'])
    assert.deepEqual(labelClasses(label), []);
});

test('a housing program or another group is not mistaken for young adults', () => {
  assert.deepEqual(labelClasses('청년안심주택 일반공급'), []);
  assert.deepEqual(labelClasses('자립준비청년'), []);
  assert.deepEqual(labelClasses('신혼부부 매입임대'), []);
  assert.deepEqual(labelClasses('청년안심주택 청년 특별공급'), ['청년']);
});
