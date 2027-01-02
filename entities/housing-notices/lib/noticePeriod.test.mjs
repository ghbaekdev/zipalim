import assert from 'node:assert/strict';
import test from 'node:test';

import { endedPeriod, noticePeriod } from './noticePeriod.ts';
import { NoticeState } from './noticeState.ts';

const notice = (fields) => ({
  slug: 'gh-1',
  kind: '임대',
  title: '행복주택 입주자 모집',
  supplyType: '행복주택',
  pdfStatus: 'parsed',
  startsOn: '2026-12-10',
  endsOn: '2026-12-16',
  ...fields,
});
const detail = (application = {}) => ({
  facts: { application: { opensAt: null, closesAt: null, methods: [], ...application } },
  sections: [],
});
const at = (time) => Date.parse(`${time}:00+09:00`);
const badge = (fields, time, extra = null) => noticePeriod(notice(fields), extra, at(time)).badge;

test('before opening the badge counts down to the start date', () => {
  assert.deepEqual(noticePeriod(notice(), null, at('2026-12-06T12:00')), {
    text: '2026.12.10(목) ~ 12.16(수)',
    badge: 'D-4',
  });
});

test('while open the badge counts Korean days to the deadline', () => {
  assert.equal(badge({}, '2026-12-12T00:00'), 'D-4');
  assert.equal(badge({}, '2026-12-12T23:59'), 'D-4');
  assert.equal(badge({}, '2026-12-16T23:00'), 'D-DAY');
});

test('the deadline time from the document ends the badge', () => {
  const extracted = detail({ opensAt: '2026-12-10', closesAt: '2026-12-16T16:00' });
  assert.equal(badge({}, '2026-12-16T15:59', extracted), 'D-DAY');
  assert.equal(badge({}, '2026-12-16T16:01', extracted), null);
});

test('a period with one end unknown only counts down to a known start', () => {
  assert.equal(badge({ endsOn: null }, '2026-12-06T12:00'), 'D-4');
  assert.equal(badge({ endsOn: null }, '2026-12-12T12:00'), null);
  assert.equal(badge({ startsOn: null }, '2026-12-12T12:00'), null);
});

test('an unknown period asks to check and has no badge', () => {
  const unknown = noticePeriod(
    notice({ startsOn: null, endsOn: null }),
    detail(),
    at('2026-12-12T12:00'),
  );
  assert.deepEqual(unknown, { text: '확인 필요', badge: null });
});

test('a rolling notice ignores the catalog end date', () => {
  // sale-1434의 2027-04-30은 목록 게시 기한일 수 있다.
  const sale = notice({ title: '선착순 분양', startsOn: '2026-08-12', endsOn: '2027-04-30' });
  assert.deepEqual(noticePeriod(sale, detail(), at('2026-12-24T12:00')), {
    text: '2026.08.12(수)부터 · 마감일 없음',
    badge: '선착순',
  });
});

test('a rolling notice with no start date only says it has no deadline', () => {
  const sale = notice({ title: '선착순 분양', startsOn: null, endsOn: null });
  assert.deepEqual(noticePeriod(sale, detail(), at('2026-12-24T12:00')), {
    text: '마감일 없음',
    badge: '선착순',
  });
});

test('a closed rolling notice no longer says it takes applications without a deadline', () => {
  const sale = notice({ title: '선착순 분양', startsOn: '2026-08-12', endsOn: '2026-12-20' });
  assert.deepEqual(noticePeriod(sale, detail(), at('2026-12-24T12:00')), {
    text: '2026.08.12(수) ~ 12.20(일)',
    badge: null,
  });
});

test('a closed notice says so with its past period and no badge', () => {
  assert.deepEqual(endedPeriod(notice(), detail(), NoticeState.CLOSED), {
    title: '신청이 끝난 공고예요',
    text: '신청 기간 2026.12.10(목) ~ 12.16(수)',
    badge: null,
  });
  // 상세가 없거나 선착순이던 공고도 같다.
  assert.equal(endedPeriod(notice(), null, NoticeState.CLOSED).text.includes('12.16(수)'), true);
  // 시작일을 모르면 끝난 날만 적는다.
  const undated = notice({ startsOn: null });
  assert.equal(endedPeriod(undated, null, NoticeState.CLOSED).text, '신청 기간 2026.12.16(수)까지');
  const rolling = notice({ title: '선착순 분양', startsOn: null });
  assert.doesNotMatch(
    JSON.stringify(endedPeriod(rolling, detail(), NoticeState.CLOSED)),
    /선착순|마감일 없음/,
  );
});

test('a closed correction shows the saved period that closed it', () => {
  const corrected = notice({ pdfStatus: 'correction_pending' });
  assert.equal(
    endedPeriod(corrected, null, NoticeState.CLOSED).text,
    '신청 기간 2026.12.10(목) ~ 12.16(수)',
  );
});

test('an old notice without dates does not claim that it is closed', () => {
  const old = notice({ announceDate: '2026-08-21', startsOn: null, endsOn: null });
  assert.deepEqual(endedPeriod(old, null, NoticeState.LIKELY_CLOSED), {
    title: '신청이 끝났을 가능성이 커요',
    text: '2026.8.21에 나온 공고예요. 정확한 접수일은 공식 공고에서 확인하세요.',
    badge: null,
  });
});

// sale-1539의 특별공급과 일반공급, sale-1534의 사전청약
const track = (opensAt, closesAt, name = '특별공급') => ({ name, opensAt, closesAt });
const sale = detail({ opensAt: '2026-12-28T10:00', closesAt: '2026-12-30T17:00' });
const special = track('2026-12-28T10:00', '2026-12-28T17:00');
const general = track('2026-12-29T10:00', '2026-12-30T17:00', '일반공급');
const trackBadge = (time, tracks, extra = sale) =>
  noticePeriod(notice(), extra, at(time), tracks).badge;

test('the badge follows the supply tracks that are still open', () => {
  assert.equal(trackBadge('2026-12-25T12:00', [special, general]), 'D-3');
  assert.equal(trackBadge('2026-12-28T12:00', [special, general]), 'D-DAY');
  assert.equal(trackBadge('2026-12-28T18:00', [special, general]), 'D-1');
  assert.equal(trackBadge('2026-12-29T12:00', [special, general]), 'D-1');
  assert.equal(trackBadge('2026-12-30T18:00', [special, general]), null);
  const early = detail({ opensAt: '2026-12-21T10:00', closesAt: '2027-01-05T17:00' });
  const preorder = track('2026-12-21T10:00', '2026-12-22T17:00');
  const later = track('2027-01-04T10:00', '2027-01-04T17:00');
  assert.equal(trackBadge('2026-12-25T12:00', [preorder, later], early), 'D-10');
  assert.equal(noticePeriod(notice(), early, at('2026-12-25T12:00')).badge, 'D-11');
});

test('tracks without dates leave the badge to the whole notice', () => {
  const undated = track(null, null);
  assert.equal(trackBadge('2026-12-25T12:00', []), 'D-3');
  assert.equal(trackBadge('2026-12-25T12:00', [undated]), 'D-3');
  assert.equal(trackBadge('2026-12-28T18:00', [special, undated]), 'D-2');
});

const early = detail({ opensAt: '2026-12-21T10:00', closesAt: '2027-01-05T17:00' });
const earlyTracks = [
  track('2026-12-21T10:00', '2026-12-22T17:00', '사전청약 당첨자'),
  track('2027-01-04T10:00', '2027-01-04T17:00', '생애최초 특별공급'),
  track('2027-01-04T10:00', '2027-01-04T17:00', '신혼부부 특별공급'),
  track('2027-01-05T10:00', '2027-01-05T17:00', '일반공급'),
];
const labelAt = (time, tracks, extra = sale) => {
  const { badge: days, badgeLabel, status } = noticePeriod(notice(), extra, at(time), tracks);
  return [badgeLabel, days, status];
};

test('a badge decided by tracks says what it counts to', () => {
  const specials = ['기관추천 특별공급', '신혼부부 특별공급'].map((name) => ({ ...special, name }));
  const areas = ['60㎡ 이하', '60㎡ 초과'].map((area) => ({
    ...general,
    name: `일반공급 · ${area}`,
  }));
  const all = [...specials, ...areas];
  assert.deepEqual(labelAt('2026-12-25T12:00', all), ['특별공급 시작', 'D-3', undefined]);
  assert.deepEqual(labelAt('2026-12-28T12:00', all), ['특별공급 마감', 'D-DAY', undefined]);
  assert.deepEqual(labelAt('2026-12-29T12:00', all), ['일반공급 마감', 'D-1', undefined]);
  // 하나뿐이면 그 유형의 이름을 쓴다.
  assert.equal(labelAt('2026-12-28T12:00', [specials[1], general])[0], '신혼부부 특별공급 마감');
  const mixed = [special, { ...special, name: '일반공급' }, general];
  assert.equal(labelAt('2026-12-25T12:00', mixed)[0], '다음 접수');
  assert.equal(labelAt('2026-12-28T12:00', mixed)[0], '접수 마감');
});

test('between tracks the notice says when the next one opens, not that it is open', () => {
  assert.deepEqual(labelAt('2026-12-25T12:00', earlyTracks, early), [
    '특별공급 시작',
    'D-10',
    '다음 접수 01.04(월)',
  ]);
  assert.deepEqual(labelAt('2026-12-28T17:01', [special, general]), [
    '일반공급 시작',
    'D-1',
    '다음 접수 12.29(화)',
  ]);
  // 날짜를 모르는 유형이 접수 중일 수 있으면 단정하지 않는다.
  assert.equal(
    labelAt('2026-12-28T17:01', [special, general, track(null, null, '기타')])[2],
    undefined,
  );
});

test('tracks that share the dates of the notice keep the plain badge', () => {
  const same = ['대학생', '청년'].map((name) =>
    track('2026-12-28T10:00', '2026-12-30T17:00', name),
  );
  for (const time of ['2026-12-25T12:00', '2026-12-28T12:00'])
    assert.deepEqual(
      noticePeriod(notice(), sale, at(time), same),
      noticePeriod(notice(), sale, at(time)),
    );
});
