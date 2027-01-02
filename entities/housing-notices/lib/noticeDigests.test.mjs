import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from './housingDocuments.ts';
import { dateCountdown } from './noticeCountdown.ts';
import { noticeDigests } from './noticeDigests.ts';

const now = Date.parse('2026-12-25T12:00:00+09:00');
const notice = {
  slug: 'gh-1',
  kind: '임대',
  title: '행복주택 입주자 모집',
  supplyType: '행복주택',
  regions: ['경기도 김포시'],
  pdfStatus: 'parsed',
  pdfUrl: 'https://gh.or.kr/a.pdf',
  pdfHash: 'a'.repeat(64),
  startsOn: '2026-12-20',
  endsOn: '2026-12-28',
};
const digest = (fields = {}, application = {}, row = {}, brief = undefined) => {
  const item = { ...notice, ...fields };
  const version = { notice_slug: item.slug, document_version: housingDocumentVersion(item) };
  const facts = {
    tenure: '월세',
    application: { opensAt: '2026-12-20', closesAt: '2026-12-28', methods: [], ...application },
    costs: { depositMinKrw: 50_000_000, monthlyRentMinKrw: 250_000 },
  };
  return noticeDigests({
    catalog: [item],
    facts: [{ ...version, facts, organized_at: '', ...row }],
    briefs: brief ? [{ ...version, hasSelfChecks: false, ...brief }] : [],
    locations: [{ ...version, locations: null }],
    now,
  }).get('/housing/gh-1');
};

test('접수 중이면 마감까지 남은 날과 금액, 요약 첫 문장을 준다', () => {
  assert.deepEqual(digest({}, {}, {}, { lead: '신혼부부 집이 있어요.', supplyTracks: [] }), {
    price: '보증금 5,000만원부터 · 월 25만원부터',
    prices: [
      { label: '보증금', amount: '5,000만원부터' },
      { label: '월세', amount: '25만원부터' },
    ],
    countdown: { text: 'D-3', urgent: true },
    period: '2026.12.20(일) ~ 12.28(월)',
    statusText: null,
    rolling: false,
    trackStarts: [],
    lead: '신혼부부 집이 있어요.',
  });
});

test('접수 전이면 시작까지 남은 날이고 마감 색을 쓰지 않는다', () => {
  assert.deepEqual(digest({}, { opensAt: '2026-12-27', closesAt: '2026-12-28' }).countdown, {
    text: 'D-2',
    label: '시작',
    urgent: false,
  });
});

test('유형마다 접수일이 다르면 유형 이름과 다음 접수를 적는다', () => {
  const tracks = [
    { name: '생애최초 특별공급', opensAt: '2026-12-20', closesAt: '2026-12-26' },
    { name: '신혼부부 특별공급', opensAt: '2026-12-20', closesAt: '2026-12-26' },
    { name: '일반공급 1순위', opensAt: '2026-12-27', closesAt: '2026-12-28' },
  ];
  const { countdown, trackStarts } = digest({}, {}, {}, { lead: '', supplyTracks: tracks });
  assert.deepEqual(countdown, { text: 'D-1', label: '특별공급 마감', urgent: true });
  assert.deepEqual(trackStarts, [{ label: '일반공급 1순위', on: '2026-12-27' }]);
});

test('본문에 선착순이 있고 마감일이 없으면 선착순이다', () => {
  const rolling = digest({}, { closesAt: null }, { mentionsRolling: true });
  assert.equal(rolling.rolling, true);
  assert.equal(rolling.countdown.text, '선착순');
  assert.equal(digest({}, { closesAt: null }).rolling, false);
});

test('끝났거나 취소·정정 중이거나 원문이 바뀐 공고는 없다', () => {
  assert.equal(digest({}, { closesAt: '2026-12-24' }), undefined);
  assert.equal(digest({ pdfStatus: 'cancelled' }), undefined);
  assert.equal(digest({ pdfStatus: 'correction_pending' }), undefined);
  assert.equal(digest({}, {}, { document_version: 'old' }), undefined);
});

test('접수일만 알 때의 남은 날', () => {
  const dates = { opensOn: '2026-12-20', closesOn: '2026-12-25' };
  assert.deepEqual(dateCountdown('접수 중', dates, '2026-12-25'), { text: 'D-DAY', urgent: true });
  assert.deepEqual(dateCountdown('접수 예정', dates, '2026-12-10'), {
    text: 'D-10',
    label: '시작',
    urgent: false,
  });
  assert.equal(dateCountdown('접수 종료', dates, '2026-12-30'), null);
  assert.equal(dateCountdown('접수 중', { ...dates, closesOn: null }, '2026-12-22'), null);
});
