import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDetailToc } from './housingDetailToc.ts';
import { questionGroups } from './questionGroups.ts';

const source = { documentHash: 'a', page: 1 };
const groupsOf = (...ids) =>
  questionGroups(ids.map((id) => ({ id, title: id, source, blocks: [] }))).groups;
const labels = (groups, homeFinder = false) =>
  housingDetailToc(groups, { homeFinder }).map(({ label }) => label);

const all = groupsOf(
  'pitfalls',
  'documents',
  'schedule',
  'residencePeriod',
  'units',
  'eligibility',
);

test('탭은 화면에 나오는 순서이고 집 찾기는 요약 바로 뒤다', () => {
  assert.deepEqual(labels(all, true), [
    '요약',
    '집 찾기',
    '자격 기준',
    '집과 금액',
    '거주 기간',
    '일정',
    '서류',
    '주의할 점',
  ]);
});

test('없는 묶음과 집 찾기는 뺀다', () => {
  assert.deepEqual(labels(groupsOf('units', 'schedule')), ['요약', '집과 금액', '일정']);
  assert.deepEqual(labels([]), ['요약']);
});

test('각 탭은 화면의 카드로 이동한다', () => {
  assert.deepEqual(
    housingDetailToc(groupsOf('eligibility'), { homeFinder: true }).map(({ id }) => id),
    ['detail-summary', 'home-finder', 'question-who'],
  );
});
