import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeListUrl } from '../../entities/housing-notices/lib/noticeListUrl.ts';
import { fetchMyhome } from './myhome-notices.mjs';
import { fetchLhNotices } from './provider-notices.mjs';

const KEY = 'secret-key';

function setup(t, relayUrl) {
  const names = { MYHOME_RELAY_URL: relayUrl, HOUSING_MUSE_TOKEN: 'test-token' };
  for (const [name, value] of Object.entries(names)) {
    const saved = process.env[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
    t.after(() => {
      if (saved === undefined) delete process.env[name];
      else process.env[name] = saved;
    });
  }
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input);
    calls.push({ url, init });
    return (url.searchParams.get('url') ?? url.href).includes('lhLeaseNoticeInfo1')
      ? Response.json([{ resHeader: [{ SS_CODE: 'Y' }], dsList: [] }])
      : Response.json({ response: { header: { resultCode: '00' }, body: { totalCount: '0' } } });
  });
  return calls;
}

async function collect() {
  for (const endpoint of ['rsdtRcritNtcList', 'ltRsdtRcritNtcList'])
    await fetchMyhome({ endpoint, prefix: 'rent', kind: '임대' }, '202606', '202612', KEY);
  await fetchLhNotices(KEY, '2026-06-28', '2026-12-25');
}

test('notice lists go through the relay without the service key', async (t) => {
  const calls = setup(t, 'https://hub.example/api/housing/muse/myhome');
  await collect();
  assert.equal(calls.length, 7);
  for (const { url, init } of calls) {
    assert.equal(url.origin, 'https://hub.example');
    assert.doesNotMatch(url.href, /secret-key|serviceKey/);
    assert.equal(init.headers.authorization, 'Bearer test-token');
    // 수집기가 보내는 주소를 중계가 그대로 받아들여야 한다.
    const address = url.searchParams.get('url');
    assert.equal(noticeListUrl(address), address);
  }
});

test('notice lists are fetched directly with the key when there is no relay', async (t) => {
  const calls = setup(t, undefined);
  await collect();
  assert.equal(calls.length, 7);
  for (const { url, init } of calls) {
    assert.equal(url.origin, 'https://apis.data.go.kr');
    assert.equal(url.searchParams.get('serviceKey'), KEY);
    assert.equal(init.headers?.authorization, undefined);
  }
});
