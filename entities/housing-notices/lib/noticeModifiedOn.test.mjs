import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeModifiedOn } from './noticeModifiedOn.ts';

test('a notice changes on the Korean day it was organized', () => {
  assert.equal(
    noticeModifiedOn({ announceDate: '2026-12-20' }, '2026-12-23T16:30:00+00:00'),
    '2026-12-24',
  );
});

test('a notice that is not organized keeps its announcement day', () => {
  assert.equal(noticeModifiedOn({ announceDate: '2026-12-20' }, undefined), '2026-12-20');
});

test('an announcement after the organized day wins', () => {
  assert.equal(
    noticeModifiedOn({ announceDate: '2026-12-26' }, '2026-12-23T01:00:00+00:00'),
    '2026-12-26',
  );
});

test('unreadable days are left out', () => {
  assert.equal(noticeModifiedOn({ announceDate: null }, undefined), null);
  assert.equal(noticeModifiedOn({ announceDate: '상시' }, 'unknown'), null);
});
