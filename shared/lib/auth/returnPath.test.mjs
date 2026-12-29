import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getReturnPath } from './returnPath.ts';

test('preserves public and account destinations, including catalog filters', () => {
  for (const path of [
    '/',
    '/my-page',
    '/my-page/conditions?q=rent',
    '/benefits/raw?q=a%2Fb',
    '/benefits/personalized?group=housing',
    '/housing?type=rent',
    '/housing/rent-123',
    '/housing/sales?sort=deadline',
    '/housing/sales/2026000589',
  ]) {
    assert.equal(getReturnPath(path), path);
  }
});

test('encodes Unicode before writing a redirect header', () => {
  assert.equal(getReturnPath('/benefits?region=서울'), '/benefits?region=%EC%84%9C%EC%9A%B8');
});

test('falls back for external, ambiguous, and unlisted destinations', () => {
  for (const path of [
    null,
    'https://example.org',
    '//example.org',
    '/\\example.org',
    '/housing/%2Fexample.org',
    '/housing/../benefits',
    '/housing/item\n',
    '/housing/rent-1/x',
    '/housing/sales/1/x',
    '/auth/sign-out',
    '/login',
    '/housing?search=' + 'a'.repeat(2048),
  ]) {
    assert.equal(getReturnPath(path), '/my-page');
  }
});

test('캘린더로 돌아갈 수 있다', () => {
  assert.equal(
    getReturnPath('/calendar?month=2027-01&saved=on'),
    '/calendar?month=2027-01&saved=on',
  );
  assert.equal(getReturnPath('/calendar/x'), '/my-page');
});

test('returns to every public page that offers a login', () => {
  for (const path of [
    '/map?region=%EB%B6%80%EC%82%B0&notice=rent-1',
    '/articles',
    '/articles/question-pitfalls',
    '/guide',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
  ]) {
    assert.equal(getReturnPath(path), path);
  }
  for (const path of ['/map/x', '/articles/a/b', '/guide/x']) {
    assert.equal(getReturnPath(path), '/my-page');
  }
});
