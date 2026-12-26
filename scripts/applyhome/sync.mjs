import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

import { linkSaleNotices } from '../../entities/sale-notices/lib/linkSaleNotices.ts';
import { toSaleNotice } from '../../entities/sale-notices/lib/toSaleNotice.ts';
import { koreanToday } from '../../shared/lib/koreanToday.ts';
import { mapLimit } from '../../shared/lib/mapLimit.ts';
import { createPublicationClient } from '../myhome/publication-client.mjs';

const API = 'https://api.odcloud.kr/api/';
const DETAIL = 'ApplyhomeInfoDetailSvc/v1/getAPTLttotPblancDetail';
const MODELS = 'ApplyhomeInfoDetailSvc/v1/getAPTLttotPblancMdl';
const SPECIAL = 'ApplyhomeInfoCmpetRtSvc/v1/getAPTSpsplyReqstStus';
const RATES = 'ApplyhomeInfoCmpetRtSvc/v1/getAPTLttotPblancCmpet';
const SCORES = 'ApplyhomeInfoCmpetRtSvc/v1/getAptLttotPblancScore';

/** 조건에 맞는 행이 0건일 수 없는 목록. 최근 분양과 공고의 주택형은 늘 있다. */
const NEVER_EMPTY = new Set([DETAIL, MODELS]);

const COLLECT_DAYS = 120;
const PAGE_SIZE = 500;
const RETRIES = 5;
/** 한꺼번에 몰리면 429가 온다. */
const CONCURRENT_NOTICES = 3;
const DAY = 86_400_000;

/**
 * 청약홈은 가끔 정상 응답(200)으로 빈 목록을 준다. 그대로 쓰면 물량·경쟁률을 빈 값으로 덮어쓴다.
 * totalCount는 조건과 관계없는 전체 건수라 정상이면 0이 아니다.
 */
function isFalselyEmpty(endpoint, { matchCount, totalCount }) {
  return totalCount === 0 || (matchCount === 0 && NEVER_EMPTY.has(endpoint));
}

/** 오류 문구에는 주소와 응답 본문을 넣지 않는다. 둘 다 서비스 키를 담을 수 있다. */
async function fetchPage(endpoint, params, wait) {
  const name = endpoint.split('/').at(-1);
  for (let attempt = 0; ; attempt++) {
    let failure;
    try {
      const response = await fetch(`${API}${endpoint}?${params}`, {
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) {
        const body = await response.json().catch(() => null);
        if (!Array.isArray(body?.data) || !Number.isFinite(body.matchCount)) {
          failure = '응답 형식이 달라요';
        } else if (isFalselyEmpty(endpoint, body)) {
          failure = `0건이에요 (전체 ${Number(body.totalCount)}건)`;
        } else {
          return body;
        }
      } else {
        failure = `HTTP ${response.status}`;
        if (response.status !== 429 && response.status < 500) attempt = RETRIES;
      }
    } catch {
      failure = '요청 실패';
    }
    if (attempt >= RETRIES) throw new Error(`청약홈 ${name}: ${failure}`);
    await wait(500 * 2 ** attempt);
  }
}

async function fetchRows(endpoint, condition, key, wait) {
  const rows = [];
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ serviceKey: key, page, perPage: PAGE_SIZE, ...condition });
    const { data, matchCount } = await fetchPage(endpoint, params, wait);
    rows.push(...data);
    if (rows.length >= matchCount) return rows;
    if (!data.length) throw new Error(`청약홈 ${endpoint.split('/').at(-1)}: 일부만 받았어요`);
  }
}

/** 수집 범위의 첫날(한국 날짜). 이날부터 모집공고한 공고를 새로 받는다. */
export function collectFrom(now) {
  return koreanToday(now.getTime() - COLLECT_DAYS * DAY);
}

/**
 * 새로 받은 공고 뒤에, 이전 스냅샷에서 수집 범위보다 먼저 모집공고한 공고를 이어 붙인다.
 * 범위 안의 공고는 새로 받은 것만 쓴다. 범위 안에서 사라진 공고는 취소된 것이라 되살리지 않는다.
 */
export function archiveSales(previous, fresh, from) {
  const ids = new Set(fresh.map(({ id }) => id));
  return [
    ...fresh,
    ...previous.filter(({ id, announceDate }) => announceDate < from && !ids.has(id)),
  ];
}

/** 최근 120일에 모집공고한 청약홈 APT 분양. 하나라도 받지 못하면 실패한다. */
export async function collectSales(key, now, wait = delay) {
  const details = await fetchRows(
    DETAIL,
    { 'cond[RCRIT_PBLANC_DE::GTE]': collectFrom(now) },
    key,
    wait,
  );
  const sales = await mapLimit(details, CONCURRENT_NOTICES, async (detail) => {
    const condition = { 'cond[PBLANC_NO::EQ]': String(detail.PBLANC_NO) };
    const [models, special, rates, scores] = await Promise.all(
      [MODELS, SPECIAL, RATES, SCORES].map((endpoint) => fetchRows(endpoint, condition, key, wait)),
    );
    return toSaleNotice(detail, { models, special, rates, scores });
  });
  const collected = sales.filter(Boolean);
  console.log(
    `청약홈 ${details.length}건 조회 · 임대이거나 날짜가 없어 뺀 공고 ${details.length - collected.length}건`,
  );
  return collected;
}

async function readCatalog(directory, client) {
  if (client) {
    const { data, error } = await client
      .from('myhome_catalog')
      .select('snapshot')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw new Error(`마이홈 게시 목록 조회 실패: ${error.message}`);
    return data?.snapshot.notices ?? [];
  }
  try {
    return JSON.parse(await readFile(path.join(directory, 'catalog.json'), 'utf8')).notices;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

/**
 * 지난 스냅샷의 공고. 없으면 빈 목록이다. 읽지 못하면 실패한다.
 * 읽지 못한 채 쓰면 수집 범위 밖의 공고를 모두 잃는다.
 */
export async function readPrevious(directory, client) {
  if (client) {
    const { data, error } = await client
      .from('applyhome_sales')
      .select('snapshot')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw new Error(`이전 청약홈 분양 조회 실패: ${error.message}`);
    return data ? previousNotices(data.snapshot) : [];
  }
  let text;
  try {
    text = await readFile(path.join(directory, 'applyhome.json'), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
  return previousNotices(JSON.parse(text));
}

/** 공고 목록이 없는 스냅샷은 빈 목록으로 보지 않는다. 그대로 쓰면 보관한 공고를 모두 잃는다. */
function previousNotices(snapshot) {
  if (!Array.isArray(snapshot?.notices))
    throw new Error('이전 청약홈 분양 스냅샷에 공고 목록이 없어요.');
  return snapshot.notices;
}

export async function syncSales({ directory, publish, key, now, wait }) {
  const client = publish ? createPublicationClient() : undefined;
  const [sales, catalog, previous] = await Promise.all([
    collectSales(key, now, wait),
    readCatalog(directory, client),
    readPrevious(directory, client),
  ]);
  const notices = linkSaleNotices(archiveSales(previous, sales, collectFrom(now)), catalog).sort(
    (a, b) => b.announceDate.localeCompare(a.announceDate) || a.id.localeCompare(b.id),
  );
  const snapshot = { fetchedAt: now.toISOString(), notices };
  if (client) {
    const { error } = await client.from('applyhome_sales').upsert({ id: 1, snapshot });
    if (error) throw new Error(`청약홈 분양 게시 실패: ${error.message}`);
  }
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const file = path.join(directory, 'applyhome.json');
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(snapshot), { mode: 0o600 });
  await rename(temp, file);
  report(notices);
  return snapshot;
}

function report(notices) {
  const kinds = {};
  for (const { kind, catalogSlugs } of notices) {
    const count = (kinds[kind] ??= { total: 0, linked: 0 });
    count.total++;
    if (catalogSlugs.length) count.linked++;
  }
  console.table(kinds);
  const unlinked = notices.filter(
    ({ developer, catalogSlugs }) => developer.includes('한국토지주택공사') && !catalogSlugs.length,
  );
  if (unlinked.length) {
    console.log('카탈로그와 묶지 못한 LH 공고');
    console.table(unlinked.map(({ announceDate, title }) => ({ announceDate, title })));
  }
}

async function main() {
  const configured = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!configured) throw new Error('DATA_GO_KR_SERVICE_KEY가 필요합니다.');
  await syncSales({
    directory: path.resolve(process.env.MYHOME_DATA_DIR || '.cache/myhome'),
    publish: process.argv.includes('--publish'),
    key: decodeURIComponent(configured),
    now: new Date(),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
