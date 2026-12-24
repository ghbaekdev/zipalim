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

test('a tier open to general or first-time applicants is not limited to a group', () => {
  // sh-312005, sale-1539, soco-6943
  for (const label of [
    '신혼부부·생애최초·신생아·일반공급 세대 총자산',
    '부동산 기준(다자녀·신혼부부·생애최초·노부모부양·신생아 특별공급, 일반공급 전용면적 60㎡ 이하) 부동산 215,500천원 이하',
    '청년 일반공급 자동차가액',
  ])
    assert.deepEqual(labelClasses(label), [], label);
  assert.deepEqual(labelClasses('청년 특별공급 신청자 본인 총자산'), ['청년']);
  assert.deepEqual(labelClasses('(예비)신혼부부 특별공급 자산기준표'), ['신혼부부']);
});

test('a program named after a group does not name the group', () => {
  // rent-21658
  assert.deepEqual(labelClasses('3순위 행복주택(청년) 자산기준'), []);
});
