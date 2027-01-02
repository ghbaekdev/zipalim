#!/usr/bin/env node
// 게시된 임대 상세와 청약홈 분양 스냅샷의 주소를 좌표로 바꿔 주소 사전(geocoded_addresses)에 채운다.
//   node --env-file=.env.local scripts/geocode/sync.mjs            # 조회하고 저장
//   node --env-file=.env.local scripts/geocode/sync.mjs --dry-run  # 조회만 하고 저장하지 않는다
// 필요 env: KAKAO_RESTAPI_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY. 선택: VWORLD_API_KEY
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

import { geocodeAddress } from '../../entities/geocoded-addresses/lib/geocodeAddress.ts';
import { geocodeAddresses } from '../../entities/geocoded-addresses/lib/geocodeAddresses.ts';
import { HOUSING_DETAIL_SCHEMA } from '../../entities/housing-notices/model/housingDetail.ts';
import { missingTable } from '../../shared/lib/supabase/missingTable.ts';
import { createPublicationClient } from '../myhome/publication-client.mjs';

const PAGE_SIZE = 1000;
const UNDEFINED_COLUMN = '42703';
/** 카카오 로컬 API 요청 사이 간격. 동시성 2(geocodeAddresses)와 합쳐 초당 20건 안쪽이다. */
const REQUEST_GAP_MS = 100;
const UPSERT_CHUNK = 500;

/** Supabase 기본 상한(1,000행)을 넘는 표를 끝까지 읽는다. 표가 없으면 빈 배열이다. */
async function readAll(build, label) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await build().range(from, from + PAGE_SIZE - 1);
    if (missingTable(error)) {
      console.log(`${label} 표가 아직 없어요.`);
      return rows;
    }
    // schema_version 열을 만들기 전의 DB다. 위치를 적은 새 형식 상세가 아직 없다.
    if (error?.code === UNDEFINED_COLUMN) {
      console.log(`${label}: ${error.message} — 건너뛰어요.`);
      return rows;
    }
    if (error) throw new Error(`${label} 조회 실패: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function collectTargets(client) {
  const details = await readAll(
    () =>
      client
        .from('housing_notice_details')
        .select('notice_slug, locations')
        .eq('schema_version', HOUSING_DETAIL_SCHEMA)
        .order('notice_slug'),
    '임대 상세',
  );
  const rent = details.flatMap(({ locations }) =>
    (Array.isArray(locations) ? locations : []).map(({ address, name }) => ({ address, name })),
  );

  const { data: sales, error } = await client
    .from('applyhome_sales')
    .select('snapshot')
    .eq('id', 1)
    .maybeSingle();
  if (error && !missingTable(error)) throw new Error(`청약홈 분양 조회 실패: ${error.message}`);
  const sale = (sales?.snapshot?.notices ?? []).map(({ address, title }) => ({
    address,
    name: title,
  }));
  console.log(
    `대상: 임대 상세 ${details.length}건의 주소 ${rent.length}개, 분양 공고 주소 ${sale.length}개`,
  );
  return [...rent, ...sale].filter(({ address }) => typeof address === 'string' && address.trim());
}

async function readKnown(client) {
  const rows = await readAll(
    () =>
      client
        .from('geocoded_addresses')
        .select(
          'address, status, precision, lat, lng, station_name, station_distance_m, attempts, updated_at',
        )
        .order('address'),
    '주소 사전',
  );
  return rows.map((row) => ({
    address: row.address,
    status: row.status,
    precision: row.precision,
    lat: row.lat,
    lng: row.lng,
    stationName: row.station_name,
    stationDistanceM: row.station_distance_m,
    attempts: row.attempts,
    updatedAt: row.updated_at,
  }));
}

const toColumns = (row) => ({
  address: row.address,
  status: row.status,
  precision: row.precision,
  lat: row.lat,
  lng: row.lng,
  station_name: row.stationName,
  station_distance_m: row.stationDistanceM,
  attempts: row.attempts,
  updated_at: row.updatedAt,
});

/** 요청마다 간격을 두고 시간 제한을 건다. */
async function throttledFetch(input, init) {
  await delay(REQUEST_GAP_MS);
  return fetch(input, { ...init, signal: AbortSignal.timeout(15_000) });
}

async function syncGeocodes({ client, kakaoKey, vworldKey, dryRun, now }) {
  const targets = await collectTargets(client);
  const known = await readKnown(client);
  /** 실패 이유. 오류 문구에는 키가 들어가지 않는다(geocodeAddress가 주소의 경로까지만 적는다). */
  const reasons = new Map();
  const deps = { kakaoKey, vworldKey, fetch: throttledFetch };
  const { rows, failed } = await geocodeAddresses({
    targets,
    known,
    now,
    geocode: async (target) => {
      try {
        return await geocodeAddress(target, deps);
      } catch (error) {
        reasons.set(target.address, error instanceof Error ? error.message : String(error));
        throw error;
      }
    },
  });

  if (!dryRun) {
    for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
      const { error } = await client
        .from('geocoded_addresses')
        .upsert(rows.slice(i, i + UPSERT_CHUNK).map(toColumns));
      if (error) throw new Error(`주소 사전 저장 실패: ${error.message}`);
    }
  }

  const found = rows.filter(({ status }) => status === 'found');
  const approximate = found.filter(({ precision }) => precision === 'approximate');
  const notFound = rows.filter(({ status }) => status === 'not_found');
  console.log(
    dryRun ? '\n저장하지 않았어요(--dry-run).' : `\n주소 사전에 ${rows.length}건 저장했어요.`,
  );
  console.table({
    조회: { 건수: rows.length + failed.length },
    found: { 건수: found.length },
    'found (approximate)': { 건수: approximate.length },
    not_found: { 건수: notFound.length },
    failed: { 건수: failed.length },
  });
  if (notFound.length > 0) {
    console.log('못 찾은 주소');
    console.table(notFound.map(({ address, attempts }) => ({ 주소: address, 시도: attempts })));
  }
  if (failed.length > 0) {
    console.log('조회 실패(다음 실행에 다시 조회)');
    console.table(failed.map((address) => ({ 주소: address, 이유: reasons.get(address) ?? '-' })));
  }
  return { rows, failed };
}

async function main() {
  const kakaoKey = process.env.KAKAO_RESTAPI_KEY?.trim();
  if (!kakaoKey) {
    console.log('KAKAO_RESTAPI_KEY가 없어 주소 좌표 동기화를 건너뛰어요.');
    return;
  }
  const { rows, failed } = await syncGeocodes({
    client: createPublicationClient(),
    kakaoKey,
    vworldKey: process.env.VWORLD_API_KEY?.trim() || undefined,
    dryRun: process.argv.includes('--dry-run'),
    now: Date.now(),
  });
  // 한 건도 조회하지 못했으면 키·서비스 설정 문제다. 실행 기록에 실패로 남긴다.
  if (failed.length > 0 && rows.length === 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
