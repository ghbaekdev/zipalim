import assert from 'node:assert/strict';
import test from 'node:test';

import { feedEvents } from './feedEvents.ts';

const notice = (key, opensOn, closesOn, extra = {}) => ({
  key,
  opensOn,
  closesOn,
  saved: false,
  stages: [],
  ...extra,
});

const utm = '?utm_source=calendar&utm_medium=feed';

test('저장한 공고만, 사이트 캘린더의 내 관심 공고 줄과 같게 낸다', () => {
  const events = feedEvents(
    [
      notice('rent', '2026-12-14', '2026-12-16', {
        saved: true,
        title: '행복주택',
        href: '/housing/rent',
        location: '서울 강남구',
      }),
      notice('other', '2026-12-14', '2026-12-16'),
      notice('sale', '2026-12-10', '2026-12-12', {
        saved: true,
        title: '분양',
        href: '/housing/sales/1',
        location: '',
        stages: [
          { label: '특별공급', on: '2026-12-10' },
          { label: '당첨자 발표', on: '2026-12-20' },
        ],
      }),
    ],
    'https://zipalim.app',
  );
  assert.deepEqual(
    events.map(({ on, summary }) => [on, summary]),
    [
      ['2026-12-10', '특별공급 · 분양'],
      ['2026-12-14', '접수 시작 · 행복주택'],
      ['2026-12-16', '접수 마감 · 행복주택'],
      ['2026-12-20', '당첨자 발표 · 분양'],
    ],
  );
  assert.equal(events[1].url, `https://zipalim.app/housing/rent${utm}`);
  assert.equal(events[1].description, `서울 강남구\nhttps://zipalim.app/housing/rent${utm}`);
  assert.equal(events[0].description, `https://zipalim.app/housing/sales/1${utm}`);
});
test('날짜가 바뀌어도 UID는 같고, 한 공고의 일정끼리는 겹치지 않는다', () => {
  const at = (closesOn) =>
    feedEvents(
      [notice('a', '2026-12-14', closesOn, { saved: true, title: 't', href: '/h', location: '' })],
      'https://zipalim.app',
    );
  assert.equal(at('2026-12-16')[1].uid, at('2026-12-18')[1].uid);
  const same = feedEvents(
    [
      notice('a', null, null, {
        saved: true,
        title: 't',
        href: '/h',
        location: '',
        stages: [
          { label: '계약', on: '2026-12-01' },
          { label: '계약', on: '2026-12-02' },
        ],
      }),
    ],
    'https://zipalim.app',
  );
  assert.notEqual(same[0].uid, same[1].uid);
  assert.match(same[0].uid, /^[0-9a-f]{40}@zipalim\.app$/);
});
test('저장한 공고가 없으면 빈 목록', () =>
  assert.deepEqual(feedEvents([notice('a', '2026-12-14', null)], 'https://zipalim.app'), []));
