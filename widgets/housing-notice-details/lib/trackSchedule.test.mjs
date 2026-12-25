import assert from 'node:assert/strict';
import { test } from 'node:test';

import { trackPeriodText, trackSchedule } from './trackSchedule.ts';

const at = (time) => Date.parse(`${time}:00+09:00`);
const track = (name, opensAt, closesAt) => ({ name, opensAt, closesAt });

test('하루만 받으면 날짜를 한 번만 적고, 모르는 쪽은 뺀다', () => {
  const text = (opensAt, closesAt) => trackPeriodText({ opensAt, closesAt });
  assert.equal(text('2026-12-28T10:00', '2026-12-28T17:00'), '12.28(월) 10:00 ~ 17:00');
  assert.equal(text('2026-12-29T10:00', '2026-12-30T17:00'), '12.29(화) 10:00 ~ 12.30(수) 17:00');
  assert.equal(text('2026-12-28', '2026-12-28'), '12.28(월)');
  assert.equal(text('2026-12-28', null), '12.28(월)부터');
  assert.equal(text(null, '2026-12-28T17:00'), '12.28(월) 17:00까지');
  assert.equal(text(null, null), null);
});

test('접수일이 같은 유형을 묶어 이른 순서로 적고 끝난 유형을 표시한다', () => {
  const tracks = [
    track('일반공급', '2027-01-05T10:00', '2027-01-05T17:00'),
    track('사전청약 당첨자', '2026-12-21T10:00', '2026-12-22T17:00'),
    track('신혼부부 특별공급', '2027-01-04T10:00', '2027-01-04T17:00'),
    track('신생아 특별공급', '2027-01-04T10:00', '2027-01-04T17:00'),
    track('날짜 모름', null, null),
  ];
  assert.deepEqual(trackSchedule(tracks, at('2027-01-04T17:01')), [
    { period: '12.21(월) 10:00 ~ 12.22(화) 17:00', names: ['사전청약 당첨자'], closed: true },
    {
      period: '01.04(월) 10:00 ~ 17:00',
      names: ['신혼부부 특별공급', '신생아 특별공급'],
      closed: true,
    },
    { period: '01.05(화) 10:00 ~ 17:00', names: ['일반공급'], closed: false },
  ]);
});

test('모든 유형의 접수일이 같으면 신청 기간을 되풀이하지 않는다', () => {
  const same = ['대학생', '청년'].map((name) => track(name, '2027-01-04', '2027-01-06'));
  assert.deepEqual(trackSchedule(same, at('2026-12-25T10:00')), []);
});
