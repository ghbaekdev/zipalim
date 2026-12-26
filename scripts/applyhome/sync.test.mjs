import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { archiveSales, collectFrom, collectSales, readPrevious, syncSales } from './sync.mjs';

const key = 'secret+key/==';
const now = new Date('2026-12-13T01:00:00+09:00');
const wait = async () => {};
const detail = (id, fields) => ({
  PBLANC_NO: id,
  HOUSE_NM: '안산신길2지구 B-1블록 공공분양주택',
  HOUSE_SECD: '01',
  HOUSE_DTL_SECD: '03',
  RENT_SECD: '0',
  SUBSCRPT_AREA_CODE_NM: '경기',
  HSSPLY_ADRES: '경기도 안산시 단원구 신길동',
  RCRIT_PBLANC_DE: '2026-10-30',
  RCEPT_BGNDE: '2026-11-16',
  RCEPT_ENDDE: '2026-11-18',
  ...fields,
});
/** totalCount는 조건과 관계없는 전체 건수라 정상이면 0이 아니다. */
const page = (data, matchCount = data.length, totalCount = 3000) =>
  Response.json({ data, matchCount, totalCount });

/** 상세 목록 응답만 바꿔 끼운다. 하위 엔드포인트는 빈 목록을 준다. */
function mockApi(t, respond) {
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = new URL(input);
    urls.push(url);
    return (
      respond(url, url.pathname.split('/').at(-1), urls) ??
      (url.pathname.endsWith('getAPTLttotPblancDetail')
        ? page([detail('1')])
        : url.pathname.endsWith('getAPTLttotPblancMdl')
          ? page([{ HOUSE_TY: '059.9800A', SUPLY_AR: '84.1', SUPLY_HSHLDCO: 10 }])
          : page([]))
    );
  });
  return urls;
}

async function workspace(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'applyhome-sync-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('collects the last 120 days, page by page', async (t) => {
  const urls = mockApi(t, (url, endpoint) =>
    endpoint === 'getAPTLttotPblancDetail'
      ? page([detail(url.searchParams.get('page'))], 2)
      : undefined,
  );
  const sales = await collectSales(key, now, wait);
  assert.deepEqual(
    sales.map(({ id }) => id),
    ['1', '2'],
  );
  assert.equal(urls[0].searchParams.get('cond[RCRIT_PBLANC_DE::GTE]'), '2026-08-15');
  assert.equal(urls[0].searchParams.get('serviceKey'), key);
  assert.equal(urls.filter((url) => url.searchParams.get('cond[PBLANC_NO::EQ]') === '1').length, 4);
});

test('retries when Applyhome is busy or unreachable', async (t) => {
  let calls = 0;
  mockApi(t, () => {
    calls++;
    if (calls === 1) return new Response('busy', { status: 429 });
    if (calls === 2) return new Response('error', { status: 503 });
    if (calls === 3) throw new TypeError('fetch failed');
    return undefined;
  });
  assert.equal((await collectSales(key, now, wait)).length, 1);
});

test('retries an empty answer that cannot be true', async (t) => {
  for (const [endpoint, empty] of [
    ['getAPTLttotPblancDetail', () => page([])],
    ['getAPTLttotPblancMdl', () => page([])],
    ['getAPTSpsplyReqstStus', () => page([], 0, 0)],
    ['getAPTLttotPblancCmpet', () => page([], 0, 0)],
    ['getAptLttotPblancScore', () => page([], 0, 0)],
  ]) {
    let calls = 0;
    mockApi(t, (_, name) => (name === endpoint && ++calls === 1 ? empty() : undefined));
    assert.equal((await collectSales(key, now, wait)).length, 1);
    assert.equal(calls, 2, endpoint);
    t.mock.restoreAll();
  }
});

test('fails with the counts when the answer stays empty', async (t) => {
  mockApi(t, (_, name) => (name === 'getAPTLttotPblancDetail' ? page([], 0, 0) : undefined));
  await assert.rejects(collectSales(key, now, wait), /getAPTLttotPblancDetail: 0건.*전체 0건/);
});

test('fails without exposing the service key', async (t) => {
  const bodies = [
    () => new Response(`denied ${key}`, { status: 403 }),
    () => new Response(`<html>${encodeURIComponent(key)}</html>`),
    () => Response.json({ message: key }),
    () => {
      throw new TypeError(`fetch failed ${encodeURIComponent(key)}`);
    },
  ];
  for (const body of bodies) {
    mockApi(t, body);
    await assert.rejects(collectSales(key, now, wait), (error) => {
      assert.ok(!error.message.includes('secret'), error.message);
      return true;
    });
    t.mock.restoreAll();
  }
});

test('an incomplete response never replaces the previous snapshot', async (t) => {
  const directory = await workspace(t);
  const file = path.join(directory, 'applyhome.json');
  // 읽을 수 있는 목록이어야 응답 때문에 실패한 것을 확인할 수 있다.
  const previous = JSON.stringify({ notices: [] });
  await writeFile(file, previous);
  const responses = [
    (_, endpoint) => (endpoint === 'getAPTLttotPblancDetail' ? page([]) : undefined),
    (url, endpoint) =>
      endpoint === 'getAPTLttotPblancDetail'
        ? page(url.searchParams.get('page') === '1' ? [detail('1')] : [], 5)
        : undefined,
    (_, endpoint) =>
      endpoint === 'getAptLttotPblancScore' ? new Response('', { status: 500 }) : undefined,
    // 전체가 빈 목록이면 신청·경쟁률·가점을 빈 값으로 덮어쓰지 않는다.
    (_, endpoint) => (endpoint === 'getAPTSpsplyReqstStus' ? page([], 0, 0) : undefined),
    // 주택형이 없는 APT 공고는 없다. 빈 목록은 잠깐의 오류로 본다.
    (_, endpoint) => (endpoint === 'getAPTLttotPblancMdl' ? page([]) : undefined),
  ];
  for (const respond of responses) {
    mockApi(t, respond);
    await assert.rejects(syncSales({ directory, publish: false, key, now, wait }));
    assert.equal(await readFile(file, 'utf8'), previous);
    t.mock.restoreAll();
  }
});

test('links sales to the local catalog and writes the snapshot', async (t) => {
  const directory = await workspace(t);
  await writeFile(
    path.join(directory, 'catalog.json'),
    JSON.stringify({
      notices: [
        {
          slug: 'lh-1',
          kind: '분양',
          title: '안산신길2 B-1블록 공공분양주택 입주자 모집공고',
          supplier: 'LH',
          announceDate: '2026-10-30',
        },
      ],
    }),
  );
  mockApi(t, () => undefined);
  await syncSales({ directory, publish: false, key, now, wait });
  const snapshot = JSON.parse(await readFile(path.join(directory, 'applyhome.json'), 'utf8'));
  assert.equal(snapshot.fetchedAt, now.toISOString());
  assert.deepEqual(snapshot.notices[0].catalogSlugs, ['lh-1']);
});

test('works before the catalog exists', async (t) => {
  const directory = await workspace(t);
  mockApi(t, () => undefined);
  const { notices } = await syncSales({ directory, publish: false, key, now, wait });
  assert.deepEqual(notices[0].catalogSlugs, []);
});

test('collectFrom is 120 days before today in Korea', () => {
  assert.equal(collectFrom(now), '2026-08-15');
});

test('archiveSales keeps only previous notices older than the collection window', () => {
  const old = { id: 'old', announceDate: '2026-07-01' };
  // 수집 범위 안에서 새로 받은 목록에 없으면 취소된 공고다. 되살리지 않는다.
  const cancelled = { id: 'cancelled', announceDate: '2026-11-01' };
  const both = { id: 'both', announceDate: '2026-07-02', title: 'previous' };
  const fresh = [
    { id: 'both', announceDate: '2026-07-02', title: 'fresh' },
    { id: 'new', announceDate: '2026-12-01' },
  ];
  const result = archiveSales([old, cancelled, both], fresh, '2026-08-15');
  assert.deepEqual(
    result.map(({ id }) => id),
    ['both', 'new', 'old'],
  );
  assert.equal(result[0].title, 'fresh');
});

test('syncSales carries notices older than the window from the previous snapshot', async (t) => {
  const directory = await workspace(t);
  const archived = {
    id: 'old',
    kind: '민영',
    title: '지난 분양',
    developer: '지난 시행사',
    announceDate: '2026-07-01',
    catalogSlugs: [],
  };
  await writeFile(
    path.join(directory, 'applyhome.json'),
    JSON.stringify({ fetchedAt: '2026-12-12T00:00:00.000Z', notices: [archived] }),
  );
  mockApi(t, () => undefined);
  const { notices } = await syncSales({ directory, publish: false, key, now, wait });
  assert.deepEqual(notices.map(({ id }) => id).toSorted(), ['1', 'old']);
  const written = JSON.parse(await readFile(path.join(directory, 'applyhome.json'), 'utf8'));
  assert.equal(written.notices.length, 2);
});

test('an unreadable previous snapshot fails without writing', async (t) => {
  const directory = await workspace(t);
  const file = path.join(directory, 'applyhome.json');
  await writeFile(file, '{broken');
  mockApi(t, () => undefined);
  await assert.rejects(syncSales({ directory, publish: false, key, now, wait }));
  assert.equal(await readFile(file, 'utf8'), '{broken');
});

/** applyhome_sales 한 행을 돌려주는 Supabase 클라이언트 흉내 */
const client = (result) => ({
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => result }) }) }),
});

test('readPrevious reads the published snapshot and treats a missing row as empty', async () => {
  const notices = [{ id: 'old' }];
  assert.deepEqual(await readPrevious('', client({ data: { snapshot: { notices } } })), notices);
  assert.deepEqual(await readPrevious('', client({ data: null })), []);
});

test('readPrevious fails on an error or a snapshot without a notice list', async () => {
  await assert.rejects(readPrevious('', client({ error: { message: 'down' } })));
  await assert.rejects(readPrevious('', client({ data: { snapshot: {} } })));
  await assert.rejects(readPrevious('', client({ data: { snapshot: null } })));
});
