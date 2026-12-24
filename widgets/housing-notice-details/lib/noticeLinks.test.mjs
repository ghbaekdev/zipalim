import assert from 'node:assert/strict';
import test from 'node:test';

import { NoticeState } from '../../../entities/housing-notices/lib/noticeState.ts';
import { noticeLinks } from './noticeLinks.ts';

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
