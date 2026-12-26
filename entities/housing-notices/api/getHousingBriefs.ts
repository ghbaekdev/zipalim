import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { HousingCacheTag } from '../model/cacheTags';
import type { SupplyTrack } from '../model/housingDetail';

export type HousingBriefRow = {
  notice_slug: string;
  document_version: string;
  /** 공고문의 가장 낮은 분양가. 분양이 아니거나 적혀 있지 않으면 null */
  min_sale_price_krw?: number | null;
  /** 공급 유형마다의 접수일 */
  tracks?: Pick<SupplyTrack, 'name' | 'opensAt' | 'closesAt'>[] | null;
};

/** `brief`까지 정리한 상세가 있는 공고와, 목록을 상세와 맞추는 데 쓰는 값. 목록과 같이 최근에 정리한 1,000건을 본다. */
export async function getHousingBriefs(): Promise<HousingBriefRow[]> {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  return readSharedBriefs();
}

async function readSharedBriefs(): Promise<HousingBriefRow[]> {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  await io();
  const { data, error } = await createServerSupabase()
    .from('housing_notice_details')
    .select(
      'notice_slug, document_version, min_sale_price_krw:result->facts->costs->salePriceMinKrw, tracks:result->brief->supplyTracks',
    )
    .not('result->brief->>lead', 'is', null)
    .order('organized_at', { ascending: false })
    .limit(1000)
    .overrideTypes<HousingBriefRow[], { merge: false }>();
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 요약 유무 조회 실패: ${error.message}`);
  // 유형의 자격 조건까지는 쓰지 않아 접수일만 남긴다.
  return (data ?? []).map((row) => ({
    ...row,
    tracks: row.tracks?.map(({ name, opensAt, closesAt }) => ({ name, opensAt, closesAt })),
  }));
}
