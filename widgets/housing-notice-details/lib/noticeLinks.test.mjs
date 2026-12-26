import assert from 'node:assert/strict';
import test from 'node:test';

import { NoticeState } from '../../../entities/housing-notices/lib/noticeState.ts';
import { noticeLinks, takesApplicants } from './noticeLinks.ts';

const officialUrl = 'https://example.com/notice';
const pdf = { url: 'https://example.com/notice.pdf', converted: false };
const links = (state, fields = {}) =>
  noticeLinks({ state, officialUrl, pdf, online: false, listPath: '/housing', ...fields });
const labels = ({ main, side, bar }) => [main, side, bar].map((link) => link?.label ?? null);

test('an open notice leads to the official page, and the bottom bar to the document', () => {
  assert.deepEqual(labels(links(NoticeState.ACTIVE, { online: true })), [
    '온라인 신청',
    null,
    '원문 보기',
  ]);
  assert.equal(links(NoticeState.ACTIVE, { pdf: null }).bar.label, '공식 공고 보기');
  assert.equal(
    links(NoticeState.ACTIVE, { pdf: { ...pdf, converted: true } }).bar.label,
    'PDF 변환본 보기',
  );
  assert.deepEqual(labels(links(NoticeState.ACTIVE, { pdf: null, officialUrl: null })), [
    null,
    null,
    null,
  ]);
});

test('says when the bottom bar really opens the document', () => {
  assert.equal(links(NoticeState.ACTIVE).originalInBar, true);
  assert.equal(links(NoticeState.ACTIVE, { pdf: null }).originalInBar, false);
  for (const state of [NoticeState.CANCELLED, NoticeState.CLOSED, NoticeState.LIKELY_CLOSED])
    assert.equal(links(state).originalInBar, false, state);
});

test('the official page is there for viewers whose main button leads elsewhere', () => {
  assert.equal(links(NoticeState.ACTIVE, { online: true }).official.label, '공식 공고 보기');
  assert.equal(links(NoticeState.ACTIVE, { officialUrl: null }).official, null);
});

test('a closed notice leads to the open ones and keeps the official page beside', () => {
  const closed = links(NoticeState.CLOSED, { listPath: '/housing/sales' });
  assert.deepEqual(labels(closed), [
    '지금 신청할 수 있는 공고',
    '공식 공고 보기',
    '지금 신청할 수 있는 공고',
  ]);
  assert.deepEqual([closed.main.href, closed.main.external], ['/housing/sales', false]);
});

test('a notice that probably closed leads to the official page without offering to apply', () => {
  assert.deepEqual(labels(links(NoticeState.LIKELY_CLOSED, { online: true })), [
    '공식 공고 보기',
    null,
    '공식 공고 보기',
  ]);
  assert.equal(
    links(NoticeState.LIKELY_CLOSED, { officialUrl: null }).main.label,
    '지금 신청할 수 있는 공고',
  );
});

test('a cancelled notice sends the bottom bar to other notices', () => {
  assert.deepEqual(labels(links(NoticeState.CANCELLED)), [
    '공식 공고 보기',
    null,
    '다른 공고 보기',
  ]);
});

test('sale-1534: nobody can apply between the preliminary winners and the special supply', () => {
  const track = (name, opensAt, closesAt, requiresAny = []) => ({
    name,
    opensAt,
    closesAt,
    requiresAny,
  });
  const tracks = [
    track('사전청약 당첨자', '2026-12-21T10:00', '2026-12-22T17:00'),
    track('기관추천 특별공급', '2027-01-04T10:00', '2027-01-04T17:00', ['기관 추천']),
    track('신혼부부 특별공급', '2027-01-04T10:00', '2027-01-04T17:00', ['신혼부부']),
    track('일반공급', '2027-01-05T10:00', '2027-01-05T17:00'),
  ];
  const at = (time, list = tracks) => takesApplicants(list, Date.parse(`${time}:00+09:00`));
  // 사전청약 당첨자만 신청하는 동안에도 다른 사람은 신청할 수 없다.
  assert.equal(at('2026-12-21T12:00'), false);
  assert.equal(at('2026-12-25T12:00'), false);
  assert.equal(at('2027-01-04T09:59'), false);
  assert.equal(at('2027-01-04T10:00'), true);
  assert.equal(at('2027-01-04T18:00'), false);
  assert.equal(at('2027-01-05T17:00'), true);
  assert.equal(at('2027-01-04T12:00', tracks.slice(0, 2)), false);
  const either = track('특별공급', '2026-12-21T10:00', null, ['기관 추천', '신혼부부']);
  assert.equal(at('2026-12-25T12:00', [either]), true);
});

test('a notice with no tracks, or a track with unknown dates, is not held back', () => {
  const now = Date.parse('2026-12-25T12:00:00+09:00');
  const track = { name: '일반공급', opensAt: null, closesAt: null, requiresAny: [] };
  assert.equal(takesApplicants([], now), true);
  assert.equal(takesApplicants([track], now), true);
  assert.equal(takesApplicants([{ ...track, closesAt: '2026-12-31' }], now), true);
  assert.equal(takesApplicants([{ ...track, closesAt: '2026-12-24' }], now), false);
});
