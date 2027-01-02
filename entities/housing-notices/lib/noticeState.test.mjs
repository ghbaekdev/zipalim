import assert from 'node:assert/strict';
import test from 'node:test';

import { ApplicationStatus } from '../model/applicationStatus.ts';
import { housingApplicationStatus } from './housingApplicationPeriod.ts';
import { isRollingNotice, NoticeState, noticeState } from './noticeState.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const notice = (fields) => ({
  slug: 'gh-1',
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
const detail = (application = {}, sections = []) => ({
  facts: { application: { opensAt: null, closesAt: null, methods: [], ...application } },
  sections,
});
const section = (id, ...blocks) => ({ id, title: id, blocks });
const state = (fields, extra = {}) =>
  noticeState({ notice: notice(fields), detail: null, loadFailed: false, now, ...extra });

const undated = { startsOn: null, endsOn: null };
const oldUndated = { ...undated, slug: 'sh-308944', announceDate: '2026-08-21' };

test('a cancelled or correcting notice says so before anything about its period', () => {
  const past = { startsOn: '2026-11-01', endsOn: '2026-11-02' };
  assert.equal(state({ ...past, pdfStatus: 'cancelled' }), NoticeState.CANCELLED);
  const correcting = state(
    { pdfStatus: 'correction_pending' },
    { detail: detail({ closesAt: '2026-12-01' }), loadFailed: true },
  );
  assert.equal(correcting, NoticeState.CORRECTING);
});

const correcting = { pdfStatus: 'correction_pending', endsOn: '2026-12-23' };

test('a checked correction whose saved deadline has passed is closed', () => {
  const checked = { ...correcting, checkedAt: '2026-12-24T01:00:00.000Z' };
  assert.equal(state(checked), NoticeState.CLOSED);
  assert.equal(state({ ...checked, endsOn: '2026-12-24' }), NoticeState.CORRECTING);
  assert.equal(state({ ...checked, endsOn: null }), NoticeState.CORRECTING);
});

test('a correction too old to be read is closed once its saved deadline has passed', () => {
  const old = { ...correcting, announceDate: '2026-09-07' };
  assert.equal(state(old), NoticeState.CLOSED);
  assert.equal(state({ ...old, endsOn: '2027-11-30' }), NoticeState.CORRECTING);
});

test('a correction still waiting to be read may have moved the saved deadline', () => {
  assert.equal(state(correcting), NoticeState.CORRECTING);
});

test('the application status of a closed correction is closed too', () => {
  const status = (fields) => housingApplicationStatus(notice(fields), null, now);
  assert.equal(status({ ...correcting, announceDate: '2026-09-07' }), ApplicationStatus.CLOSED);
  assert.equal(status(correcting), ApplicationStatus.UNKNOWN);
});

test('a notice past its deadline is closed even when the detail failed to load', () => {
  assert.equal(state({ endsOn: '2026-12-23' }, { loadFailed: true }), NoticeState.CLOSED);
});

test('the notice closes at the minute the document gives', () => {
  const extra = { detail: detail({ opensAt: '2026-12-10', closesAt: '2026-12-16T16:00' }) };
  const at = (time) => state({}, { ...extra, now: Date.parse(`2026-12-16T${time}:00+09:00`) });
  assert.equal(at('15:59'), NoticeState.ACTIVE);
  assert.equal(at('16:01'), NoticeState.CLOSED);
});

test('an undated notice is likely closed once its announcement is over 60 days old', () => {
  assert.equal(state(oldUndated), NoticeState.LIKELY_CLOSED);
  assert.equal(state(oldUndated, { loadFailed: true }), NoticeState.LIKELY_CLOSED);
  const earlier = Date.parse('2026-10-01T12:00:00+09:00');
  assert.equal(state(oldUndated, { now: earlier }), NoticeState.PREPARING);
});

test('the 60 days are counted in Korean dates', () => {
  // 2026-10-20은 8월 21일에서 60일째다.
  const at = (time) => state(oldUndated, { now: Date.parse(time) });
  assert.equal(at('2026-10-20T23:59:00+09:00'), NoticeState.PREPARING);
  assert.equal(at('2026-10-21T00:00:00+09:00'), NoticeState.LIKELY_CLOSED);
});

test('knowing either end of the period or the rolling rule rules out likely closed', () => {
  const opened = { ...oldUndated, startsOn: '2026-09-01' };
  assert.equal(state(opened, { detail: detail() }), NoticeState.ACTIVE);
  const rolling = { ...oldUndated, title: '선착순 분양' };
  assert.equal(state(rolling, { detail: detail() }), NoticeState.ACTIVE);
});

test('without a detail a notice is preparing only when it will be summarized', () => {
  const regional = { regions: ['부산광역시 북구'] };
  assert.equal(state(regional, { detail: detail() }), NoticeState.ACTIVE);
  assert.equal(state(regional), NoticeState.PREPARING);
  assert.equal(state({}), NoticeState.PREPARING);
  assert.equal(state({ ...regional, kind: '분양' }), NoticeState.PREPARING);
  assert.equal(state({}, { loadFailed: true }), NoticeState.LOAD_FAILED);
});

test('an old notice with no deadline is left to the official notice', () => {
  // 마감일을 모르고 시작일만 지난 오래된 공고는 정리 대상이 아니다.
  const old = { announceDate: '2026-08-21', startsOn: '2026-09-01', endsOn: null };
  assert.equal(state(old), NoticeState.CHECK_OFFICIAL);
  assert.equal(state({ ...old, regions: ['부산광역시 북구'] }), NoticeState.CHECK_OFFICIAL);
});

test('no summary is promised for a notice whose document cannot be had', () => {
  assert.equal(state({ pdfStatus: 'unavailable' }), NoticeState.CHECK_OFFICIAL);
  assert.equal(state({ pdfStatus: 'manual' }), NoticeState.CHECK_OFFICIAL);
  // 다음 동기화 때 다시 확인한다.
  assert.equal(state({ pdfStatus: 'failed' }), NoticeState.PREPARING);
  assert.equal(state({ pdfStatus: 'pending' }), NoticeState.PREPARING);
  const regional = { regions: ['부산광역시 북구'], pdfStatus: 'unavailable' };
  assert.equal(state(regional), NoticeState.CHECK_OFFICIAL);
});

test('a rolling notice has no extracted deadline and says first come first served', () => {
  const words = { type: 'text', text: '선착순으로 계약합니다' };
  assert.equal(isRollingNotice(notice({ title: '잔여세대 선착순 모집' }), detail()), true);
  assert.equal(isRollingNotice(notice({ supplyType: '선착순 분양' }), detail()), true);
  assert.equal(isRollingNotice(notice(), detail({}, [section('schedule', words)])), true);
  const steps = { type: 'steps', items: [{ label: '계약', when: '수시', how: '선착순' }] };
  assert.equal(isRollingNotice(notice(), detail({}, [section('howToApply', steps)])), true);
});

test('other sections, a deadline or a missing detail do not make a notice rolling', () => {
  const words = { type: 'text', text: '예비자는 선착순으로 정합니다' };
  assert.equal(isRollingNotice(notice(), detail({}, [section('selection', words)])), false);
  const titled = notice({ title: '선착순 모집' });
  assert.equal(isRollingNotice(titled, detail({ closesAt: '2026-12-30' })), false);
  assert.equal(isRollingNotice(titled, null), false);
  assert.equal(isRollingNotice(titled), false);
});
