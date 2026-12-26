import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { noticeBrief } from '../lib/noticeBrief';
import { HousingCacheTag } from '../model/cacheTags';
import type { HousingBrief, SupplyTrack } from '../model/housingDetail';

/** 지도와 캘린더가 상세와 같은 결과·일정을 보여주는 데 필요한 요약의 값 */
export type HousingMatchBriefRow = {
  notice_slug: string;
  document_version: string;
  /** AI 요약의 첫 문장 */
  lead: string;
  supplyTracks: SupplyTrack[];
  /** 직접 확인할 조건이 있는지 */
  hasSelfChecks: boolean;
} & Pick<HousingBrief, 'depositOptions' | 'homeSelection' | 'support'>;

type StoredRow = { notice_slug: string; document_version: string; brief: HousingBrief | null };

/** 지도와 캘린더에 쓰는 공고별 요약. 목록과 같이 최근에 정리한 1,000건을 읽는다. */
export async function getHousingMatchBriefs(): Promise<HousingMatchBriefRow[]> {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  return readSharedMatchBriefs();
}

async function readSharedMatchBriefs(): Promise<HousingMatchBriefRow[]> {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  await io();
  const { data, error } = await createServerSupabase()
    .from('housing_notice_details')
    .select('notice_slug, document_version, brief:result->brief')
    .not('result->brief->>lead', 'is', null)
    .order('organized_at', { ascending: false })
    .limit(1000)
    .overrideTypes<StoredRow[], { merge: false }>();
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 비교 자료 조회 실패: ${error.message}`);
  return (data ?? []).flatMap(({ brief: stored, ...row }) => {
    const brief = noticeBrief({ brief: stored ?? undefined });
    if (!brief) return [];
    return [
      {
        ...row,
        lead: brief.lead,
        supplyTracks: brief.supplyTracks,
        hasSelfChecks: brief.selfChecks.length > 0,
        depositOptions: brief.depositOptions,
        homeSelection: brief.homeSelection,
        support: brief.support,
      },
    ];
  });
}
