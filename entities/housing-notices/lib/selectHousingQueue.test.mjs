import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from './housingDocuments.ts';
import {
  countRejections,
  housingDailyLimit,
  pendingHousingNotices,
  selectHousingQueue,
  submissionOutcome,
} from './selectHousingQueue.ts';

const now = Date.parse('2026-12-12T17:00:00+09:00');
const notice = (slug, fields) => ({
  slug,
  title: slug,
  kind: '임대',
  pdfStatus: 'parsed',
  pdfUrl: `https://www.gh.or.kr/${slug}.pdf`,
  pdfHash: 'a'.repeat(64),
  regions: ['경기도 구리시'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  ...fields,
});
const row = (item) => ({
  notice_slug: item.slug,
  document_version: housingDocumentVersion(item),
  schema_version: 2,
});
const input = (fields) => ({
  notices: [notice('gh-1')],
  details: [],
  rejections: [],
  now,
  publishedToday: 0,
  ...fields,
});
const slugs = (fields) => selectHousingQueue(input(fields)).map(({ slug }) => slug);

test('queues notices that have no detail for their current documents', () => {
  const current = notice('gh-1');
  const previous = notice('gh-1', { pdfHash: 'b'.repeat(64) });
  assert.deepEqual(slugs(), ['gh-1']);
  assert.deepEqual(slugs({ details: [row(current)] }), []);
  assert.deepEqual(slugs({ details: [row(previous)] }), ['gh-1']);
  assert.deepEqual(slugs({ notices: [notice('gh-1', { pdfStatus: 'pending' })] }), []);
  assert.deepEqual(slugs({ notices: [notice('gh-1', { regions: ['부산광역시'] })] }), []);
});

test('stops after three rejections of the same documents', () => {
  const current = row(notice('gh-1'));
  const previous = row(notice('gh-1', { pdfHash: 'b'.repeat(64) }));
  assert.deepEqual(slugs({ rejections: [current, current] }), ['gh-1']);
  assert.deepEqual(slugs({ rejections: [current, current, current] }), []);
  assert.deepEqual(slugs({ rejections: [previous, previous, previous] }), ['gh-1']);
});

test('hands out what is left of the daily limit, closest deadline first', () => {
  const notices = [
    notice('undated', { startsOn: null, endsOn: null }),
    ...Array.from({ length: 32 }, (_, index) =>
      notice(`gh-${index}`, {
        endsOn: new Date(Date.UTC(2027, 0, 31 - index)).toISOString().slice(0, 10),
      }),
    ),
  ];
  assert.equal(slugs({ notices }).length, 30);
  assert.deepEqual(slugs({ notices, publishedToday: 28 }), ['gh-31', 'gh-30']);
  assert.deepEqual(slugs({ notices, publishedToday: 32 }), []);
  assert.deepEqual(slugs({ notices: notices.slice(0, 2) }), ['gh-0', 'undated']);
});

test('sale notices outside the capital area wait behind the others', () => {
  const busan = notice('busan', {
    kind: '분양',
    regions: ['부산광역시 해운대구'],
    endsOn: '2026-12-13',
  });
  const rentals = Array.from({ length: 30 }, (_, index) => notice(`gh-${index}`));
  assert.ok(!slugs({ notices: [busan, ...rentals] }).includes('busan'));
  assert.deepEqual(slugs({ notices: [busan, ...rentals.slice(0, 2)] }), ['gh-0', 'gh-1', 'busan']);
});

test('hands out the whole backlog when the daily limit is lifted', () => {
  const notices = Array.from({ length: 12 }, (_, index) => notice(`gh-${index}`));
  assert.equal(slugs({ notices, publishedToday: 10, limit: Infinity }).length, 12);
});

test('a result written from other documents is neither published nor counted', () => {
  const current = notice('gh-1');
  const previous = row(notice('gh-1', { documentRevision: 'old', pdfHash: 'b'.repeat(64) }));
  assert.equal(submissionOutcome(input(), 'gh-1', previous.document_version), 'stale');
  assert.equal(submissionOutcome(input(), 'gh-1', undefined), 'stale');
  assert.equal(
    submissionOutcome(input({ details: [row(current)] }), 'gh-1', previous.document_version),
    'stale',
  );
});

test('a repeated submission of published documents is not a new attempt', () => {
  const current = notice('gh-1');
  const version = housingDocumentVersion(current);
  assert.equal(submissionOutcome(input(), 'gh-1', version), 'accept');
  assert.equal(submissionOutcome(input({ details: [row(current)] }), 'gh-1', version), 'published');
  assert.equal(submissionOutcome(input(), 'gh-404', version), 'closed');
  assert.equal(
    submissionOutcome(
      input({ notices: [notice('gh-1', { endsOn: '2026-12-01' })] }),
      'gh-1',
      version,
    ),
    'closed',
  );
  const rejected = row(current);
  assert.equal(
    submissionOutcome(input({ rejections: [rejected, rejected, rejected] }), 'gh-1', version),
    'closed',
  );
});

const schemaRow = (item, schema_version) => ({ ...row(item), schema_version });
const unversioned = (item) => ({
  notice_slug: item.notice_slug,
  document_version: item.document_version,
});

test('detail with an old schema goes back to the queue', () => {
  const a = notice('gh-1');
  const details = [schemaRow(a, 1)];
  assert.deepEqual(
    pendingHousingNotices({ notices: [a], details, rejections: [], now }).map((n) => n.slug),
    ['gh-1'],
  );
});

test('missing schema_version counts as 1', () => {
  const a = notice('gh-1');
  assert.equal(
    pendingHousingNotices({ notices: [a], details: [unversioned(row(a))], rejections: [], now })
      .length,
    1,
  );
});

test('current schema detail is published', () => {
  const a = notice('gh-1');
  const details = [schemaRow(a, 2)];
  assert.equal(
    submissionOutcome(input({ details }), 'gh-1', housingDocumentVersion(a)),
    'published',
  );
});

test('rejections are counted per schema version', () => {
  const a = notice('gh-1');
  assert.equal(countRejections(a, Array(3).fill(schemaRow(a, 1))), 0);
  assert.equal(countRejections(a, Array(3).fill(schemaRow(a, 2))), 3);
});

test('notices without a detail come before old-schema re-extraction', () => {
  const a = notice('a', { endsOn: '2026-12-15' });
  const b = notice('b', { endsOn: '2026-12-30' });
  assert.deepEqual(slugs({ notices: [a, b], details: [schemaRow(a, 1)] }), ['b', 'a']);
});

test('a current detail that left locations empty without a reason goes back to the queue', () => {
  const a = notice('gh-1');
  const pending = (detail) =>
    pendingHousingNotices({ notices: [a], details: [detail], rejections: [], now }).length;
  const current = schemaRow(a, 2);
  assert.equal(pending({ ...current, first_location: null, unresolved: [], tenure: '월세' }), 1);
  assert.equal(
    pending({ ...current, first_location: null, unresolved: ['주소가 없어요.'], tenure: '월세' }),
    0,
  );
  assert.equal(
    pending({ ...current, first_location: null, unresolved: ['주소가 없어요.'], tenure: '분양' }),
    1,
  );
  assert.equal(
    pending({ ...current, first_location: { name: 'A' }, unresolved: [], tenure: '분양' }),
    0,
  );
  // 위치 열을 읽지 않은 행은 판단하지 않는다.
  assert.equal(pending(current), 0);
});

test('daily limit can be overridden', () => {
  assert.equal(housingDailyLimit(undefined), 30);
  assert.equal(housingDailyLimit('40'), 40);
  assert.equal(housingDailyLimit('-1'), 30);
  assert.equal(housingDailyLimit('abc'), 30);
});

test('a published detail without a brief goes back behind notices without a detail', () => {
  const a = notice('a', { endsOn: '2026-12-15' });
  const b = notice('b', { endsOn: '2026-12-30' });
  const old = { ...schemaRow(a, 2), brief_lead: null };
  assert.deepEqual(slugs({ notices: [a, b], details: [old] }), ['b', 'a']);
  const version = housingDocumentVersion(a);
  assert.equal(submissionOutcome(input({ notices: [a], details: [old] }), 'a', version), 'accept');
  const done = { ...old, brief_lead: '수원당수에 짓는 집이에요.' };
  assert.equal(
    submissionOutcome(input({ notices: [a], details: [done] }), 'a', version),
    'published',
  );
  assert.deepEqual(slugs({ notices: [a], details: [schemaRow(a, 2)] }), []);
});

test('rejections before the published detail do not use up new attempts', () => {
  const a = notice('gh-1');
  const detail = { ...schemaRow(a, 2), brief_lead: null, organized_at: '2026-12-10T05:00:00Z' };
  const rejected = (submitted_at) => ({ ...schemaRow(a, 2), submitted_at });
  const before = Array(3).fill(rejected('2026-12-10T04:00:00Z'));
  assert.equal(countRejections(a, before, detail), 0);
  assert.equal(countRejections(a, [...before, rejected('2026-12-11T04:00:00Z')], detail), 1);
  assert.equal(countRejections(a, before), 3);
});

test('a notice whose published detail says the application is over is not queued again', () => {
  // 게시판 공고는 카탈로그에 접수 기간이 없고 상세의 facts에만 있다.
  const a = notice('gh-1', { startsOn: null, endsOn: null });
  const detail = (closesAt) => ({
    ...schemaRow(a, 2),
    brief_lead: null,
    facts: { application: { opensAt: '2026-12-01', closesAt } },
  });
  assert.deepEqual(slugs({ notices: [a], details: [detail('2026-12-11')] }), []);
  assert.deepEqual(slugs({ notices: [a], details: [detail('2026-12-20')] }), ['gh-1']);
  assert.equal(
    submissionOutcome(
      input({ notices: [a], details: [detail('2026-12-11')] }),
      'gh-1',
      housingDocumentVersion(a),
    ),
    'closed',
  );
});

test('notices are ordered by the closing date in their published detail', () => {
  const undated = (slug) => notice(slug, { startsOn: null, endsOn: null });
  const [a, b] = [undated('a'), undated('b')];
  const detail = (item, closesAt) => ({
    ...schemaRow(item, 2),
    brief_lead: null,
    facts: { application: { opensAt: '2026-12-01', closesAt } },
  });
  const details = [detail(a, '2026-12-20'), detail(b, '2026-12-15')];
  assert.deepEqual(slugs({ notices: [a, b], details }), ['b', 'a']);
});

test('a detail from earlier documents does not close the corrected notice', () => {
  const dates = { startsOn: null, endsOn: null };
  const corrected = notice('gh-1', dates);
  const previous = {
    ...schemaRow(notice('gh-1', { ...dates, pdfHash: 'b'.repeat(64) }), 2),
    brief_lead: null,
    facts: { application: { opensAt: '2026-12-01', closesAt: '2026-12-11' } },
  };
  assert.deepEqual(slugs({ notices: [corrected], details: [previous] }), ['gh-1']);
  assert.equal(
    submissionOutcome(
      input({ notices: [corrected], details: [previous] }),
      'gh-1',
      housingDocumentVersion(corrected),
    ),
    'accept',
  );
});
