import assert from 'node:assert/strict';
import test from 'node:test';

import {
  downloadableHousingDocuments,
  housingDocuments,
  housingDocumentVersion,
} from './housingDocuments.ts';

const hash = (letter) => letter.repeat(64);
const notice = (fields) => ({
  slug: 'lh-1',
  title: '모집공고',
  pdfStatus: 'parsed',
  pdfUrl: 'https://apply.lh.or.kr/main.pdf',
  pdfHash: hash('a'),
  pdfPageCount: 26,
  pdfAnnexes: [
    {
      title: '주택목록.xlsx',
      pdfUrl: 'https://apply.lh.or.kr/1',
      pdfHash: hash('b'),
      format: 'xlsx',
    },
    { title: '별첨.pdf', pdfUrl: 'https://apply.lh.or.kr/2', pdfHash: hash('c'), pageCount: 3 },
  ],
  ...fields,
});

test('lists the notice body first and keeps the page count of each PDF', () => {
  assert.deepEqual(housingDocuments(notice()), [
    {
      title: '모집공고',
      main: true,
      format: 'pdf',
      url: 'https://apply.lh.or.kr/main.pdf',
      documentHash: hash('a'),
      pageCount: 26,
    },
    {
      title: '주택목록.xlsx',
      main: false,
      format: 'xlsx',
      url: 'https://apply.lh.or.kr/1',
      documentHash: hash('b'),
      pageCount: null,
    },
    {
      title: '별첨.pdf',
      main: false,
      format: 'pdf',
      url: 'https://apply.lh.or.kr/2',
      documentHash: hash('c'),
      pageCount: 3,
    },
  ]);
  assert.equal(housingDocuments(notice({ pdfPageCount: undefined }))[0].pageCount, null);
  for (const pdfStatus of ['no_text', 'linked'])
    assert.equal(housingDocuments(notice({ pdfStatus })).length, 3, pdfStatus);
});

test('a stored copy replaces only the download address of the matching file', () => {
  const copied = notice({
    pdfCopies: { [hash('a')]: 'https://storage.example/a.pdf', [hash('z')]: 'https://old.example' },
  });
  assert.deepEqual(
    downloadableHousingDocuments(copied).map(({ url }) => url),
    ['https://storage.example/a.pdf', 'https://apply.lh.or.kr/1', 'https://apply.lh.or.kr/2'],
  );
  assert.equal(housingDocuments(copied)[0].url, 'https://apply.lh.or.kr/main.pdf');
  assert.equal(housingDocumentVersion(copied), housingDocumentVersion(notice()));
});

test('a notice whose official documents are not settled has no documents and no version', () => {
  for (const fields of [
    { pdfStatus: 'pending' },
    { pdfStatus: 'correction_pending' },
    { pdfStatus: 'cancelled' },
    { pdfStatus: 'failed' },
    { pdfUrl: null },
    { pdfHash: null },
    { duplicateOf: 'lh-2' },
    { pdfAnnexPending: true },
    { pdfOriginalPending: true },
  ]) {
    assert.deepEqual(housingDocuments(notice(fields)), [], JSON.stringify(fields));
    assert.equal(housingDocumentVersion(notice(fields)), null, JSON.stringify(fields));
  }
});

test('the version follows document contents, not links or attachment order', () => {
  const version = housingDocumentVersion(notice());
  const [sheet, annex] = notice().pdfAnnexes;
  assert.equal(
    housingDocumentVersion(
      notice({ pdfUrl: 'https://apply.lh.or.kr/moved.pdf', pdfAnnexes: [annex, sheet, sheet] }),
    ),
    version,
  );
  for (const fields of [
    { pdfHash: hash('d') },
    { pdfAnnexes: [sheet] },
    { documentRevision: 'lh:2' },
  ])
    assert.notEqual(housingDocumentVersion(notice(fields)), version, JSON.stringify(fields));
});
