import assert from 'node:assert/strict';
import test from 'node:test';

import { CoupleAccess, coupleAccess } from './coupleAccess.ts';

const facts = (unmarriedRequired) => ({
  marriage: { maxYears: null, includesEngaged: null, unmarriedRequired },
});
const profile = (marriage_status) => ({ marriage_status });

test('a singles-only notice blocks a married viewer and warns an engaged one', () => {
  assert.equal(coupleAccess(facts(true), profile('married')), CoupleAccess.BLOCKED);
  assert.equal(coupleAccess(facts(true), profile('prospective')), CoupleAccess.ENGAGED);
});

test('without conditions a singles-only notice only gets a note', () => {
  assert.equal(coupleAccess(facts(true), null), CoupleAccess.NOTE);
});

test('a single viewer, or one who did not say, sees the notice as it is', () => {
  assert.equal(coupleAccess(facts(true), profile('other')), null);
  assert.equal(coupleAccess(facts(true), profile(null)), null);
});

test('nothing is said unless the notice certainly requires being unmarried', () => {
  for (const viewer of [profile('married'), profile('prospective'), null]) {
    assert.equal(coupleAccess(facts(null), viewer), null);
    assert.equal(coupleAccess(facts(false), viewer), null);
    assert.equal(coupleAccess(facts(undefined), viewer), null);
    assert.equal(coupleAccess({ marriage: null }, viewer), null);
    assert.equal(coupleAccess(undefined, viewer), null);
  }
});
