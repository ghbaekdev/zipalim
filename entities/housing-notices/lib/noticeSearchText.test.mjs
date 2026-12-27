import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeSearchDescription, noticeSearchTitle } from './noticeSearchText.ts';

const now = Date.parse('2026-12-27T12:00:00+09:00');
const notice = {
  slug: 'sh-2',
  kind: '임대',
  title: '옥류서원 입주자 모집',
  supplier: 'SH',
  supplyType: '사회주택',
  pdfStatus: 'parsed',
  regions: ['서울특별시'],
  announceDate: '2026-12-17',
  startsOn: '2026-12-17',
  endsOn: '2026-12-23',
};
const detail = {
  summary: ['종로구 옥류서원 2세대를 모집해요.'],
  sections: [],
  facts: { application: { opensAt: null, closesAt: null, methods: [] } },
};
const describe = (extra) =>
  noticeSearchDescription({ notice, detail, state: 'closed', now, ...extra });

test('notices with the same title are told apart by the announce date', () => {
  const other = { slug: 'sh-1', title: notice.title };
  assert.equal(noticeSearchTitle(notice, [notice]), notice.title);
  assert.equal(
    noticeSearchTitle(notice, [notice, other]),
    '옥류서원 입주자 모집 (2026.12.17 공고)',
  );
  assert.equal(
    noticeSearchTitle(notice, [notice, { ...other, duplicateOf: 'sh-2' }]),
    notice.title,
  );
});

test('an organized notice is described by its own summary and period', () => {
  assert.equal(
    describe({}),
    '종로구 옥류서원 2세대를 모집해요. 신청 기간 2026.12.17(목) ~ 12.23(수)',
  );
});

test('the period is not repeated when the summary already gives the dates', () => {
  for (const lead of ['12월 17일부터 23일까지 신청해요.', '12월 17~23일에 신청해요.'])
    assert.equal(describe({ detail: { ...detail, summary: [lead] } }), lead);
});

test('a notice without a summary is described by the catalog', () => {
  assert.equal(
    describe({ detail: undefined }),
    '서울특별시 · SH · 사회주택 · 신청 기간 2026.12.17(목) ~ 12.23(수)',
  );
});

test('the period is left out when it may be outdated or is unknown', () => {
  assert.equal(describe({ state: 'correcting' }), detail.summary[0]);
  assert.equal(
    describe({ notice: { ...notice, startsOn: null, endsOn: null } }),
    detail.summary[0],
  );
});
