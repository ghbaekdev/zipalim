import assert from 'node:assert/strict';
import test from 'node:test';

import { HomeAnswer, homeAnswerOf, toHomeOwnership } from './homeAnswer.ts';
import { parseHousingConditions } from './parseHousingConditions.ts';

test('each home answer is stored as two values and read back', () => {
  const stored = {
    [HomeAnswer.NONE]: ['not_owned', 'not_owned'],
    [HomeAnswer.FAMILY]: ['not_owned', 'owned'],
    [HomeAnswer.MINE]: ['owned', 'owned'],
    [HomeAnswer.UNKNOWN]: ['unknown', 'unknown'],
  };
  for (const answer of Object.values(HomeAnswer)) {
    const conditions = toHomeOwnership(answer);
    const [applicantHomeOwnership, householdHomeOwnership] = stored[answer];
    assert.deepEqual(conditions, { applicantHomeOwnership, householdHomeOwnership });
    assert.deepEqual(parseHousingConditions(conditions), conditions);
    assert.equal(homeAnswerOf(conditions), answer);
  }
});

test('an answer saved before the split is only settled when nobody owns a home', () => {
  assert.equal(homeAnswerOf({ householdHomeOwnership: 'not_owned' }), HomeAnswer.NONE);
  assert.equal(homeAnswerOf({ householdHomeOwnership: 'unknown' }), HomeAnswer.UNKNOWN);
  assert.equal(homeAnswerOf({ householdHomeOwnership: 'owned' }), null);
  assert.equal(homeAnswerOf({}), null);
  assert.equal(homeAnswerOf(null), null);
});

test('an unknown home value is refused', () => {
  assert.equal(parseHousingConditions({ applicantHomeOwnership: 'maybe' }), undefined);
});
