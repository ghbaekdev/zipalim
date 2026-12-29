import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  rent21693,
  sale1534,
} from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { judgeQuickMatch, nextQuickStep, quickPatch } from './judgeQuickMatch.ts';

const notice = {
  announceDate: '2026-12-22',
  regions: ['서울특별시 노원구'],
  pdfStatus: 'parsed',
  kind: '임대',
  supplyType: '행복주택',
  title: '행복주택 예비입주자 모집',
};
const rent = {
  notice,
  ...rent21693,
  now: Date.parse('2026-12-28T12:00:00+09:00'),
  hasSelfChecks: false,
};
const judge = (answers, { base = null, restarted = false, input = rent } = {}) =>
  judgeQuickMatch(input, base, answers, quickPatch(answers), restarted);

test('questions follow one another until the notice needs no more', () => {
  assert.deepEqual(nextQuickStep(rent, null), { question: 'home', remaining: 3 });
  assert.equal(judge({ home: 'none' }).step.question, 'marriage');
  assert.equal(judge({ home: 'none', marriage: 'other' }).step.question, 'age');
  const { result } = judge({ home: 'none', marriage: 'other', age: 1997 });
  assert.equal(result.tone, 'check');
  assert.equal(result.hasMore, true);
  assert.deepEqual(
    result.items.map(({ label }) => label),
    ['무주택', '혼인', '나이'].slice(0, result.items.length),
  );
});

test('the number of questions never grows along the way', () => {
  // 나이를 알아야 혼인이 필요해지는 공고. 청년안심주택 soco-6947과 같은 구조다.
  const track = { ...rent21693.tracks.find(({ name }) => name === '청년 계층') };
  const input = { ...rent, tracks: [track] };
  let left = nextQuickStep(input, null).remaining;
  const answers = {};
  for (const [question, value] of Object.entries({ home: 'none', marriage: 'other' })) {
    answers[question] = value;
    const { step } = judge(answers, { input });
    if (!step) break;
    assert.ok(step.remaining < left, question);
    left = step.remaining;
  }
});

test('an own home ends the questions at once', () => {
  const { result } = judge({ home: 'mine' });
  assert.equal(result.tone, 'blocked');
  assert.equal(result.description, '무주택 조건이 맞지 않아요.');
  assert.ok(result.items.every(({ status }) => status === '부적합'));
});

test('a family home keeps youth going and is explained at the end', () => {
  assert.ok(judge({ home: 'family' }).step);
  const { result } = judge({ home: 'family', marriage: 'other', age: 1997 });
  assert.equal(result.tone, 'check');
  assert.match(result.description, /본인 집만 보는 공고도 있어요/);
});

test('answers already saved are not asked again', () => {
  const base = {
    desired_regions: [],
    marriage_status: 'other',
    housing_conditions: { householdHomeOwnership: 'unknown', applicantHomeOwnership: 'unknown' },
  };
  assert.deepEqual(nextQuickStep(rent, base), { question: 'age', remaining: 1 });
  // 예전에 세대에 집이 있다고만 답했으면 누구 집인지 묻는다.
  const legacy = { ...base, housing_conditions: { householdHomeOwnership: 'owned' } };
  assert.equal(nextQuickStep(rent, legacy).question, 'home');
});

test('starting over ignores the saved answers until they are given again', () => {
  const base = {
    desired_regions: [],
    marriage_status: 'other',
    housing_conditions: {
      householdHomeOwnership: 'owned',
      applicantHomeOwnership: 'owned',
      applicantBirthYear: 1997,
    },
  };
  assert.equal(judge({ home: 'none' }, { base, restarted: true }).step.question, 'marriage');
  assert.equal(
    judge({ home: 'none', marriage: 'other' }, { base, restarted: true }).step.question,
    'age',
  );
});

test('private sales and notices without details are not asked about', () => {
  const sale = { ...sale1534, notice: { ...notice, kind: '분양', supplyType: '민영' } };
  assert.equal(nextQuickStep({ ...rent, ...sale }, null), null);
  assert.equal(nextQuickStep({ ...rent, facts: undefined, tracks: [] }, null), null);
});

test('an answer that is not an option is refused', () => {
  for (const answers of [{ home: 'yes' }, { marriage: 'single' }, { age: 96 }, { age: '1996' }])
    assert.equal(quickPatch(answers), null, JSON.stringify(answers));
  assert.deepEqual(quickPatch({}), {});
});

test('an age that only decides the target group is still shown in the result', () => {
  const facts = { ...rent21693.facts, ageRange: null, targetGroups: ['청년', '대학생'] };
  const input = { ...rent, facts, tracks: [] };
  const ageItem = (age) =>
    judge({ home: 'none', marriage: 'other', age }, { input }).result.items.find(
      ({ label }) => label === '나이',
    );
  assert.equal(ageItem(1997)?.status, '적합');
  assert.equal(ageItem(2010)?.status, '확인 필요');
});

test('a target group anyone fits does not hide an age that does not fit', () => {
  const facts = { ...rent21693.facts, ageRange: { min: 19, max: 39 }, targetGroups: ['일반'] };
  const input = { ...rent, facts, tracks: [] };
  const { result } = judge({ home: 'none', marriage: 'other', age: 1950 }, { input });
  assert.equal(result.tone, 'blocked');
  assert.deepEqual(
    result.items.map(({ label, status }) => [label, status]),
    [['나이', '부적합']],
  );
});
