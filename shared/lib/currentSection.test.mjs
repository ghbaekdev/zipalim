import assert from 'node:assert/strict';
import test from 'node:test';

import { currentSection } from './currentSection.ts';

/** 높이 300인 섹션 네 개를 scroll만큼 내린 상태 */
const sections = (scroll) =>
  ['a', 'b', 'c', 'd'].map((id, index) => ({
    id,
    top: index * 300 - scroll,
  }));
const viewport = (fields) => ({ height: 700, remaining: 500, hash: '', ...fields });

test('맨 위에서는 첫 항목이 현재 위치다', () => {
  assert.equal(currentSection(sections(-200), viewport()), 'a');
});

test('위쪽 기준선을 지난 마지막 섹션이 현재 위치다', () => {
  assert.equal(currentSection(sections(150), viewport()), 'a');
  assert.equal(currentSection(sections(290), viewport()), 'b');
});

test('위에 고정된 막대가 있으면 기준선을 그만큼 내린다', () => {
  assert.equal(currentSection(sections(180), viewport()), 'a');
  assert.equal(currentSection(sections(180), viewport({ offset: 120 })), 'b');
});

test('끝까지 내리면 마지막 항목이 현재 위치다', () => {
  assert.equal(currentSection(sections(500), viewport({ remaining: 0 })), 'd');
});

test('끝에서는 방금 누른 항목이 보이면 그 항목을 고른다', () => {
  assert.equal(currentSection(sections(500), viewport({ remaining: 0, hash: 'c' })), 'c');
  assert.equal(currentSection(sections(500), viewport({ remaining: 0, hash: 'a' })), 'd');
});

test('끝이 아니면 주소의 항목보다 스크롤 위치를 따른다', () => {
  assert.equal(currentSection(sections(290), viewport({ hash: 'c' })), 'b');
});

test('섹션이 없으면 현재 위치도 없다', () => {
  assert.equal(currentSection([], viewport()), undefined);
});
