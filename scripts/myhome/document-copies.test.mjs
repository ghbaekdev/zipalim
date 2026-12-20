import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { housingDocumentVersion } from '../../entities/housing-notices/lib/housingDocuments.ts';
import { HOUSING_DETAIL_SCHEMA } from '../../entities/housing-notices/model/housingDetail.ts';
import { copyMyhomeDocuments } from './document-copies.mjs';

const base = 'https://project.supabase.co/storage/v1/object/public/housing-documents/';
const pdf = Buffer.from('%PDF-myhome');
const hash = createHash('sha256').update(pdf).digest('hex');
const now = new Date('2026-12-20T05:00:00Z');
const notice = (fields) => ({
  slug: 'sale-1',
  kind: '분양',
  title: '모집공고',
  regions: ['강원 정선군'],
  announceDate: '2026-12-15',
  startsOn: null,
  endsOn: '2026-12-31',
  pdfStatus: 'parsed',
  pdfUrl: 'https://www.myhome.go.kr/hws/com/fms/cvplFileDownload.do?atchFileId=1&fileSn=1',
  pdfHash: hash,
  pdfPageCount: 1,
  ...fields,
});

async function setup(t, bytes = pdf) {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-copies-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const relay = process.env.MYHOME_RELAY_URL;
  delete process.env.MYHOME_RELAY_URL;
  t.after(() => relay !== undefined && (process.env.MYHOME_RELAY_URL = relay));
  const fetched = t.mock.method(globalThis, 'fetch', async () => new Response(bytes)).mock;
  const uploads = [];
  const details = [];
  const copy = (notices, options) =>
    copyMyhomeDocuments(notices, {
      base,
      directory,
      now,
      readDetails: async () => details,
      upload: async (file, body) => uploads.push([file, body.toString()]),
      ...options,
    });
  return { directory, fetched, uploads, details, copy };
}

test('a pending Myhome PDF is copied once under its hash', async (t) => {
  const { uploads, copy } = await setup(t);
  const item = notice();
  assert.deepEqual(await copy([item]), { copied: 1, failed: 0 });
  assert.deepEqual(uploads, [[`${hash}.pdf`, '%PDF-myhome']]);
  assert.deepEqual(item.pdfCopies, { [hash]: `${base}${hash}.pdf` });
  assert.deepEqual(await copy([item]), { copied: 0, failed: 0 });
  assert.equal(uploads.length, 1);
});

test('the original kept by this run is used instead of downloading again', async (t) => {
  const { directory, fetched, copy } = await setup(t);
  await mkdir(path.join(directory, 'pdfs', hash), { recursive: true });
  await writeFile(path.join(directory, 'pdfs', hash, 'original.pdf'), pdf);
  assert.equal((await copy([notice()])).copied, 1);
  assert.equal(fetched.callCount(), 0);
});

test('other agencies, closed notices and unverified files are not copied', async (t) => {
  const { fetched, uploads, copy } = await setup(t);
  await copy([
    notice({ pdfUrl: 'https://apply.lh.or.kr/main.pdf' }),
    notice({ endsOn: '2026-12-01' }),
    notice({ pdfStatus: 'linked' }),
  ]);
  assert.equal(fetched.callCount(), 0);
  assert.equal(uploads.length, 0);
});

test('a notice that is already organized is not copied', async (t) => {
  const { uploads, details, copy } = await setup(t);
  const item = notice();
  details.push({
    notice_slug: item.slug,
    document_version: housingDocumentVersion(item),
    schema_version: HOUSING_DETAIL_SCHEMA,
  });
  await copy([item]);
  assert.equal(uploads.length, 0);
});

test('a changed file or a failed upload leaves the official address in use', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const changed = await setup(t, Buffer.from('%PDF-other'));
  const item = notice();
  assert.deepEqual(await changed.copy([item]), { copied: 0, failed: 1 });
  assert.equal(changed.uploads.length, 0);
  t.mock.restoreAll();
  t.mock.method(console, 'warn', () => {});
  const { copy } = await setup(t);
  const upload = async () => {
    throw new Error('Storage 503');
  };
  assert.deepEqual(await copy([item], { upload }), { copied: 0, failed: 1 });
  assert.equal(item.pdfCopies, undefined);
});
