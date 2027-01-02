import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { HousingCacheTag } from '../model/cacheTags';
import type { HousingLocation } from '../model/housingDetail';

const UNDEFINED_COLUMN = '42703';
/**
 * 한 번에 읽어 공용 캐시에 담는 공고 수. 전체를 한 항목에 담으면 한도(2MB)를 넘어 저장되지 않는다.
 * 2027-01-02에 잰 크기는 전체 206건 2.38MB, 20건씩 나누면 가장 큰 묶음이 0.71MB다.
 */
const CHUNK = 20;

export type HousingLocationRow = {
  notice_slug: string;
  document_version: string;
  schema_version?: number;
  /** 위치를 적기 전 형식(schema 1)의 상세는 null이다. */
  locations: HousingLocation[] | null;
};

/** 지도에 쓰는 공고별 위치. 목록과 같이 최근에 정리한 1,000건을 읽는다. */
export async function getHousingLocations(): Promise<HousingLocationRow[]> {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  const slugs = await readSharedSlugs();
  const chunks: Promise<HousingLocationRow[]>[] = [];
  for (let i = 0; i < slugs.length; i += CHUNK) {
    chunks.push(readSharedLocations(slugs.slice(i, i + CHUNK)));
  }
  return (await Promise.all(chunks)).flat();
}

async function readSharedSlugs(): Promise<string[]> {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  await io();
  const { data, error } = await createServerSupabase()
    .from('housing_notice_details')
    .select('notice_slug')
    .order('organized_at', { ascending: false })
    .limit(1000)
    .overrideTypes<{ notice_slug: string }[], { merge: false }>();
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 위치 목록 조회 실패: ${error.message}`);
  return (data ?? []).map(({ notice_slug }) => notice_slug);
}

/** 순번이 아니라 공고 주소로 나눠, 묶음마다 갱신된 때가 달라도 공고가 빠지거나 겹치지 않는다. */
async function readSharedLocations(slugs: string[]): Promise<HousingLocationRow[]> {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  await io();
  const client = createServerSupabase();
  const read = (columns: string) =>
    client
      .from('housing_notice_details')
      .select(columns)
      .in('notice_slug', slugs)
      .order('organized_at', { ascending: false })
      .overrideTypes<HousingLocationRow[], { merge: false }>();
  const columns = 'notice_slug, document_version, locations:result->locations';
  let { data, error } = await read(`${columns}, schema_version`);
  // schema_version 열을 만들기 전의 DB에서는 열 없이 읽는다.
  if (error?.code === UNDEFINED_COLUMN) ({ data, error } = await read(columns));
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 위치 조회 실패: ${error.message}`);
  return data ?? [];
}
