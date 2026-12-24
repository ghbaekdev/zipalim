import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { editionLabel, nextEdition, withDocumentDates } from './nextEdition.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const notice = (slug, title, fields = {}) => ({
  slug,
  title,
  supplier: 'SH',
  announceDate: '2026-12-21',
  startsOn: '2027-01-04',
  endsOn: '2027-01-06',
  pdfStatus: 'parsed',
  ...fields,
});
const eighth = notice('8', '제8차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 8. 21.)', {
  announceDate: '2026-08-21',
  startsOn: null,
  endsOn: null,
});
const ninthTitle = '제9차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 12. 21.)';
const ninth = notice('9', ninthTitle);
const next = (current, others) => nextEdition(current, [current, ...others], now)?.slug ?? null;

test('finds the one newer edition of the same notice', () => {
  assert.equal(next(eighth, [ninth, notice('52', '제52차 장기전세주택 입주자 모집공고')]), '9');
});

test('reads the ways titles write a year and an edition', () => {
  const pairs = [
    [
      '[서울지역본부] 26년 4차 청년 매입임대 모집공고',
      '[서울지역본부] 27년 1차 청년 매입임대 모집 공고',
    ],
    ["'26년 희망하우징(2차) 모집공고", '2027년 희망하우징(1차) 모집공고'],
    ['2026-2차 의료안심주택 모집공고(26. 11. 30.)', '2027-1차 의료안심주택 모집공고(’27.1.5)'],
    [
      '제51차 장기전세주택 모집공고(2026.08.31.공고)',
      '제52차 장기전세주택 모집공고(2026.12.21. 공고)',
    ],
  ];
  for (const [before, after] of pairs)
    assert.equal(next({ ...eighth, title: before }, [notice('next', after)]), 'next', after);
});

test('keeps a lease length apart from a year', () => {
  const lease = (years, edition) => `${years}년 공공임대주택 ${edition}차 모집공고`;
  const tenYears = { ...eighth, title: lease(10, 2) };
  assert.equal(next(tenYears, [notice('50', lease(50, 3))]), null);
  assert.equal(next(tenYears, [notice('10', lease(10, 3))]), '10');
  const short = { ...eighth, title: '26년4차 청년 매입임대 모집공고' };
  assert.equal(next(short, [notice('27', '27년 1차 청년 매입임대 모집공고')]), '27');
  assert.equal(editionLabel(short), '4차');
});

test('connects nothing when it is not certain', () => {
  assert.equal(next(eighth, [ninth, notice('10', ninthTitle.replace('9', '10'))]), null);
  assert.equal(next(eighth, [{ ...ninth, supplier: 'GH' }]), null);
  assert.equal(next(eighth, [{ ...ninth, title: '제9차 장기전세주택2 입주자 모집 공고' }]), null);
  assert.equal(next(eighth, [{ ...ninth, announceDate: '2026-08-21' }]), null);
  assert.equal(next(eighth, [{ ...ninth, announceDate: null }]), null);
  assert.equal(next({ ...eighth, announceDate: null }, [ninth]), null);
});

test('connects only to a notice that is open or about to open', () => {
  assert.equal(next(eighth, [{ ...ninth, startsOn: '2026-12-22', endsOn: '2026-12-23' }]), null);
  assert.equal(next(eighth, [{ ...ninth, startsOn: null, endsOn: null }]), null);
  assert.equal(next(eighth, [{ ...ninth, pdfStatus: 'cancelled' }]), null);
  assert.equal(next(eighth, [{ ...ninth, duplicateOf: 'x' }]), null);
});

test('does not connect titles without an edition', () => {
  const plain = { ...eighth, title: '2026년 행복주택 모집공고' };
  assert.equal(next(plain, [notice('n', '2027년 행복주택 모집공고')]), null);
  // 단지 이름의 차수는 회차가 아니다.
  const complex = { ...eighth, title: '행복주택 모집공고(삼신6차)' };
  assert.equal(next(complex, [notice('n', '행복주택 모집공고(삼신7차)')]), null);
});

test('names the edition for the button', () => {
  assert.equal(editionLabel(ninth), '9차');
  assert.equal(editionLabel({ ...ninth, title: '행복주택 모집공고(삼신6차)' }), null);
});

test('fills the dates from the document the notice was organized from', () => {
  const undated = notice('9', ninthTitle, {
    startsOn: null,
    endsOn: null,
    pdfUrl: 'https://example.com/9.pdf',
    pdfHash: '9'.repeat(64),
  });
  const row = {
    notice_slug: '9',
    document_version: housingDocumentVersion(undated),
    facts: { application: { opensAt: '2027-01-04T10:00', closesAt: '2027-01-06T17:00' } },
  };
  assert.equal(nextEdition(eighth, withDocumentDates([undated], [row]), now)?.slug, '9');
  const stale = { ...row, document_version: 'old' };
  assert.equal(nextEdition(eighth, withDocumentDates([undated], [stale]), now), null);
});
