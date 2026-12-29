import assert from 'node:assert/strict';
import test from 'node:test';

import { alertMessage } from './alertMessage.ts';

const today = '2026-12-16';
const item = (targetOn, key = 'rent-1', title = '고양장항 A-2 행복주택') => ({
  key,
  targetOn,
  notice: { key, title, href: `/housing/${key}` },
});
const message = (kind, ...items) => alertMessage({ kind, items }, today);

test('writes one notice per kind', () => {
  assert.deepEqual(message('opens', item('2026-12-16')), {
    title: '접수 시작 · 고양장항 A-2 행복주택',
    body: '12월 16일(수)부터 접수해요',
    url: '/housing/rent-1?utm_source=push&utm_medium=push',
    tag: 'opens-2026-12-16',
  });
  assert.deepEqual(message('closes', item('2026-12-19')), {
    title: '마감 3일 전 · 고양장항 A-2 행복주택',
    body: '12월 19일(토) 접수 마감',
    url: '/housing/rent-1?utm_source=push&utm_medium=push',
    tag: 'closes-2026-12-16',
  });
  assert.equal(message('closes', item('2026-12-17')).title, '내일 마감 · 고양장항 A-2 행복주택');
  assert.equal(
    message('winners', item('2026-12-16')).body,
    '12월 16일(수) 발표예요. 청약홈에서 확인해 주세요',
  );
  const match = message('matches', item('1970-01-01'));
  assert.equal(match.title, '새 공고 · 고양장항 A-2 행복주택');
  assert.equal(match.body, '내 조건과 맞는지 확인해 보세요');
});

test('bundles several notices and opens the matching list', () => {
  const three = [item('2026-12-17'), item('2026-12-18', 'b'), item('2026-12-19', 'c')];
  const closes = message('closes', ...three);
  assert.equal(closes.title, '내일 마감 · 고양장항 A-2 행복주택 외 2건');
  assert.equal(closes.body, '관심 공고에서 확인해 주세요');
  assert.equal(closes.url, '/my-page?tab=saved&utm_source=push&utm_medium=push');
  const matches = message('matches', item('1970-01-01'), item('1970-01-01', 'b'));
  assert.equal(matches.title, '새 공고 · 고양장항 A-2 행복주택 외 1건');
  assert.equal(matches.body, '캘린더에서 확인해 주세요');
  assert.equal(matches.url, '/calendar?conditions=on&utm_source=push&utm_medium=push');
});
