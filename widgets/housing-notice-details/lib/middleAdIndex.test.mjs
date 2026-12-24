import assert from 'node:assert/strict';
import test from 'node:test';

import { middleAdIndex } from './middleAdIndex.ts';
import { questionGroups } from './questionGroups.ts';

const source = { documentHash: 'a', page: 1 };
const groupsOf = (...ids) =>
  questionGroups(ids.map((id) => ({ id, title: id, source, blocks: [] }))).groups;

test('거주 기간 묶음 뒤에 둔다', () => {
  assert.equal(
    middleAdIndex(groupsOf('eligibility', 'units', 'residencePeriod', 'schedule', 'documents')),
    2,
  );
});

test('거주 기간이 없으면 서류 묶음 뒤에 둔다', () => {
  assert.equal(
    middleAdIndex(groupsOf('eligibility', 'units', 'schedule', 'documents', 'pitfalls')),
    3,
  );
});

test('묶음이 4개보다 적으면 두지 않는다', () => {
  assert.equal(middleAdIndex(groupsOf('units', 'residencePeriod', 'documents')), -1);
});

test('거주 기간과 서류가 모두 없으면 두지 않는다', () => {
  assert.equal(middleAdIndex(groupsOf('eligibility', 'units', 'schedule', 'pitfalls')), -1);
});
