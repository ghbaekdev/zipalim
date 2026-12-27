import assert from 'node:assert/strict';
import test from 'node:test';

import { isThinNotice } from './isThinNotice.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const notice = (fields) => ({
  slug: 'lh-1',
  kind: '임대',
  title: '행복주택 입주자 모집',
  supplyType: '행복주택',
  pdfStatus: 'parsed',
  regions: ['경기도 남양주시'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-30',
  ...fields,
});
const facts = { application: { opensAt: null, closesAt: null, methods: [] } };
const thin = (fields, extra = {}) =>
  isThinNotice({
    notice: notice(fields),
    facts: undefined,
    organizedBefore: false,
    loadFailed: false,
    now,
    ...extra,
  });

const closed = { startsOn: '2026-11-01', endsOn: '2026-11-02' };
const oldUndated = { startsOn: null, endsOn: null, announceDate: '2026-08-21' };

test('an ended notice without an organized document is thin', () => {
  assert.equal(thin(closed), true);
  assert.equal(thin(oldUndated), true);
});

test('an ended notice keeps its place in search when its document is organized', () => {
  assert.equal(thin(closed, { facts }), false);
  assert.equal(thin(oldUndated, { facts }), false);
});

test('an open notice is thin until its document is organized', () => {
  assert.equal(thin({}), true);
  assert.equal(thin({ pdfStatus: 'correction_pending' }), true);
  assert.equal(thin({}, { facts }), false);
});

test('a corrected notice stays in search while it is organized again', () => {
  assert.equal(thin({}, { organizedBefore: true }), false);
  assert.equal(thin({ pdfStatus: 'correction_pending' }, { organizedBefore: true }), false);
});

test('an ended or cancelled notice without a current document is thin', () => {
  assert.equal(thin(closed, { organizedBefore: true }), true);
  assert.equal(thin({ pdfStatus: 'cancelled' }, { organizedBefore: true }), true);
});

test('a failed read never takes a notice out of search', () => {
  assert.equal(thin(closed, { loadFailed: true }), false);
});
