import assert from 'node:assert/strict';
import test from 'node:test';

import { toBenefitSummary } from './toBenefitSummary.ts';

test('목록에는 필터와 한 줄에 쓰는 값만 보내고 긴 글은 뺀다', () => {
  const summary = toBenefitSummary({
    service_id: 'S1',
    name: '전세 이자 지원',
    sido: '서울특별시',
    stale_suspect: false,
    summary: '긴 설명',
    eligibility: { housing_limits: '긴 조건' },
    application: { text: '긴 신청 방법' },
    review: { notes: '메모' },
  });
  assert.equal(summary.service_id, 'S1');
  assert.equal(summary.sido, '서울특별시');
  assert.equal(summary.stale_suspect, false);
  for (const key of ['summary', 'eligibility', 'application', 'review']) {
    assert.equal(key in summary, false, key);
  }
});
