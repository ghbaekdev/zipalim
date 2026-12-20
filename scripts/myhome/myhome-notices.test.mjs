import assert from 'node:assert/strict';
import test from 'node:test';

import { fetchMyhome } from './myhome-notices.mjs';

const KIND = { endpoint: 'rsdtRcritNtcList', prefix: 'rent', kind: '임대' };
const wait = async () => {};
const load = () => fetchMyhome(KIND, '202607', '202612', 'secret-key', wait);
const page = () =>
  Response.json({
    response: {
      header: { resultCode: '00' },
      body: { totalCount: '1', item: [{ pblancId: '1', pblancNm: '공고' }] },
    },
  });
const connectTimeout = () =>
  Object.assign(new TypeError('fetch failed'), { cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } });

/** 응답을 차례로 내준다. 오류는 던진다. */
function respond(t, ...results) {
  return t.mock.method(globalThis, 'fetch', async () => {
    const result = results.shift();
    if (result instanceof Error) throw result;
    return result;
  }).mock;
}

test('a dropped connection is retried once', async (t) => {
  const mock = respond(t, connectTimeout(), page());
  assert.deepEqual(
    (await load()).map(({ slug }) => slug),
    ['rent-1'],
  );
  assert.equal(mock.callCount(), 2);
});

test('a second dropped connection fails with its cause and without the service key', async (t) => {
  const mock = respond(t, connectTimeout(), connectTimeout(), page());
  await assert.rejects(load(), (error) => {
    assert.match(error.message, /요청 실패 \(페이지 1, UND_ERR_CONNECT_TIMEOUT\)/);
    assert.doesNotMatch(error.message, /secret-key/);
    return true;
  });
  assert.equal(mock.callCount(), 2);
});

test('server errors and rate limits are retried once', async (t) => {
  for (const status of [429, 503]) {
    const mock = respond(t, new Response('', { status }), page());
    assert.equal((await load()).length, 1);
    assert.equal(mock.callCount(), 2);
    t.mock.restoreAll();
  }
});

test('a rejected request is not retried', async (t) => {
  const mock = respond(t, new Response('', { status: 401 }), page());
  await assert.rejects(load(), /HTTP 401/);
  assert.equal(mock.callCount(), 1);
});
