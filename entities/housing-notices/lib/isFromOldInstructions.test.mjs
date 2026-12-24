import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from './housingDocuments.ts';
import { isFromOldInstructions } from './isFromOldInstructions.ts';
import { SubmissionOutcome, submissionOutcome } from './selectHousingQueue.ts';

test('only an acceptable result without a brief key is from old instructions', () => {
  assert.equal(isFromOldInstructions(SubmissionOutcome.ACCEPT, { slug: 'gh-1' }), true);
  // 틀린 brief는 거절로 기록해 고치게 한다.
  for (const brief of [null, {}, [], '', { lead: '집이에요.' }])
    assert.equal(isFromOldInstructions(SubmissionOutcome.ACCEPT, { slug: 'gh-1', brief }), false);
  for (const outcome of [
    SubmissionOutcome.PUBLISHED,
    SubmissionOutcome.CLOSED,
    SubmissionOutcome.STALE,
  ])
    assert.equal(isFromOldInstructions(outcome, { slug: 'gh-1' }), false);
});

test('a published result sent again without a brief is still published', () => {
  const notice = {
    slug: 'gh-1',
    kind: '임대',
    pdfStatus: 'parsed',
    pdfUrl: 'https://www.gh.or.kr/gh-1.pdf',
    pdfHash: 'a'.repeat(64),
    regions: ['경기도 구리시'],
    announceDate: '2026-12-01',
    startsOn: '2026-12-10',
    endsOn: '2026-12-20',
  };
  const document_version = housingDocumentVersion(notice);
  const outcome = (brief_lead) =>
    submissionOutcome(
      {
        notices: [notice],
        details: [{ notice_slug: 'gh-1', document_version, schema_version: 2, brief_lead }],
        rejections: [],
        now: Date.parse('2026-12-12T17:00:00+09:00'),
      },
      'gh-1',
      document_version,
    );
  assert.equal(outcome('집이에요.'), SubmissionOutcome.PUBLISHED);
  assert.equal(isFromOldInstructions(outcome('집이에요.'), { slug: 'gh-1' }), false);
  // 옛 상세만 있으면 새 결과를 기다리는 중이다.
  assert.equal(isFromOldInstructions(outcome(null), { slug: 'gh-1' }), true);
});
