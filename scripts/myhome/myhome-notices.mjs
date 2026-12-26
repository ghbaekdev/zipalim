import { setTimeout as delay } from 'node:timers/promises';

import { noticeListRequest } from './relay.mjs';

const MYHOME = 'https://apis.data.go.kr/1613000/HWSPR02/';
const RETRIES = 1;
const RETRY_DELAY = 3_000;

/** 연결이 끊기거나 서버가 바쁘면 한 번 더 받는다. 주소에 서비스 키가 있어 오류에는 원인 코드만 남긴다. */
async function fetchPage({ url, headers }, name, page, wait) {
  for (let attempt = 0; ; attempt++) {
    let failure;
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(25_000) });
      if (response.ok) return response;
      failure = `마이홈 ${name} HTTP ${response.status}`;
      if (response.status !== 429 && response.status < 500) throw new Error(failure);
    } catch (error) {
      if (failure) throw error;
      failure = `마이홈 ${name} 요청 실패 (페이지 ${page}, ${error.cause?.code ?? error.name})`;
    }
    if (attempt >= RETRIES) throw new Error(failure);
    console.warn(`${failure} · 다시 시도`);
    await wait(RETRY_DELAY);
  }
}

export async function fetchMyhome(kind, startMonth, endMonth, key, wait = delay) {
  const grouped = new Map();
  const pageSize = 100;
  for (let page = 1; ; page++) {
    const url = new URL(kind.endpoint, MYHOME);
    url.search = new URLSearchParams({
      yearMtBegin: startMonth,
      yearMtEnd: endMonth,
      pageNo: String(page),
      numOfRows: String(pageSize),
    }).toString();

    const response = await fetchPage(noticeListRequest(url, key), kind.endpoint, page, wait);
    const { response: result } = await response.json();
    const code = String(result?.header?.resultCode);
    const body = result?.body;
    if (!['0', '00', '0000'].includes(code) || !body || !Number.isFinite(Number(body.totalCount))) {
      throw new Error(`마이홈 ${kind.endpoint} 응답 오류 (코드 ${code})`);
    }
    const rows = body.item ? [body.item].flat() : [];
    for (const row of rows) {
      const id = String(row.pblancId ?? '');
      if (!/^\d+$/.test(id)) throw new Error('마이홈 공고 식별자가 누락됐습니다.');
      const slug = `${kind.prefix}-${id}`;
      const region = [row.brtcNm, row.signguNm].filter(Boolean).join(' ').trim();
      const existing = grouped.get(slug);
      if (existing) {
        if (region && !existing.regions.includes(region)) existing.regions.push(region);
        continue;
      }
      grouped.set(slug, {
        slug,
        kind: kind.kind,
        title: row.pblancNm,
        supplier: row.suplyInsttNm ?? '',
        supplyType: row.suplyTyNm ?? '',
        noticeStatus: row.sttusNm ?? '',
        regions: region ? [region] : [],
        announceDate: isoDate(row.rcritPblancDe),
        startsOn: isoDate(row.beginDe),
        endsOn: isoDate(row.endDe),
        officialUrl: validPublicUrl(row.url || row.pcUrl) ?? validPublicUrl(row.pcUrl),
      });
    }
    if (page * pageSize >= Number(body.totalCount)) return [...grouped.values()];
    if (!rows.length) throw new Error(`마이홈 ${kind.endpoint} 페이지 ${page}가 비어 있습니다.`);
  }
}

function validPublicUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function isoDate(value) {
  const compact = String(value ?? '').replace(/[-.]/g, '');
  return /^\d{8}$/.test(compact)
    ? `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6)}`
    : null;
}
