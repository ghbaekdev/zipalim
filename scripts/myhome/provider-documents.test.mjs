import assert from 'node:assert/strict';
import test from 'node:test';

import { discoverBoardPdf, documentProvider, fetchDocument } from './provider-documents.mjs';

const notice = 'https://www.myhome.go.kr/hws/portal/sch/selectRsdtRcritNtcDetailView.do?pblancId=1';

function capture(t, response = () => new Response('ok')) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    calls.push({ url: new URL(input), init });
    return response();
  });
  return calls;
}

function relay(t, url, token) {
  const names = { MYHOME_RELAY_URL: url, HOUSING_MUSE_TOKEN: token };
  for (const [name, value] of Object.entries(names)) {
    const saved = process.env[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
    t.after(() => {
      if (saved === undefined) delete process.env[name];
      else process.env[name] = saved;
    });
  }
}

test('Myhome sources go through the relay when it is configured', async (t) => {
  relay(t, 'https://hub.example/api/housing/muse/myhome', 'test-token');
  const calls = capture(t);
  assert.equal(await (await fetchDocument(notice, 'myhome')).text(), 'ok');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.origin, 'https://hub.example');
  assert.equal(calls[0].url.searchParams.get('url'), notice);
  assert.equal(calls[0].init.headers.authorization, 'Bearer test-token');
});

test('other providers never receive the relay token', async (t) => {
  relay(t, 'https://hub.example/api/housing/muse/myhome', 'test-token');
  const calls = capture(t);
  const url = 'https://apply.lh.or.kr/detail?panId=1';
  await fetchDocument(url, 'lh');
  assert.equal(calls[0].url.href, url);
  assert.equal(calls[0].init.headers.authorization, undefined);
});

test('Myhome is fetched directly without a relay', async (t) => {
  relay(t, undefined, 'test-token');
  const calls = capture(t);
  await fetchDocument(notice, 'myhome');
  assert.equal(calls[0].url.href, notice);
  assert.equal(calls[0].init.headers.authorization, undefined);
});

test('a relay without a token is a configuration error, not a missing document', async (t) => {
  relay(t, 'https://hub.example/api/housing/muse/myhome', undefined);
  const calls = capture(t);
  await assert.rejects(fetchDocument(notice, 'myhome'), /HOUSING_MUSE_TOKEN/);
  assert.equal(calls.length, 0);
});

test('a relay failure is reported with its status', async (t) => {
  relay(t, 'https://hub.example/api/housing/muse/myhome', 'test-token');
  capture(t, () => new Response('{}', { status: 502 }));
  await assert.rejects(fetchDocument(notice, 'myhome'), /502/);
});

test('youth safe housing notices use the attached PDF from the official file address only', () => {
  const page = 'https://soco.seoul.go.kr/youth/bbs/BMSR00015/view.do?boardId=6945&menuNo=400008';
  const file = '/coHouse/cmmn/file/fileDown.do?atchFileId=11ae1832f83c&fileSn=1';
  const title = '민간_261217_상봉역_상봉동양엔파트_청년안심주택 추가모집공고문.pdf';
  const html = `<a href="${file}">${title}</a>
    <a href="javascript:void(0);" onclick="previewAjax('${file}','${title}')">바로보기</a>
    <a href="https://untrusted.example${file}">${title}</a>
    <a href="/youth/main/main.do">모집공고문.pdf</a>`;
  assert.equal(documentProvider(page), 'soco');
  assert.deepEqual(discoverBoardPdf(page, html, 'soco'), {
    pdfUrl: `https://soco.seoul.go.kr${file}`,
    annexes: [],
  });
});

test('Applyhome offers the notice behind its own button only', () => {
  const page =
    'https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancDetail.do?houseManageNo=1&pblancNo=1';
  const file = (id) =>
    `https://static.applyhome.co.kr/ai/aia/getAtchmnfl.do?houseManageNo=${id}&pblancNo=${id}&atchmnflSeqNo=7&atchmnflSn=10`;
  const link = (href) => `<a href="${href.replaceAll('&', '&amp;')}">모집공고문 보기</a>`;
  const found = (html) => discoverBoardPdf(page, html, 'applyhome').pdfUrl;
  assert.equal(found(link(file(1))), file(1));
  assert.equal(found(link(file(2))), null);
  assert.equal(found(link(file(1).replace('static.applyhome.co.kr', 'example.com'))), null);
});
