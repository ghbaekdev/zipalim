import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { HousingCacheTag } from '../model/cacheTags';

export type HousingBriefRow = { notice_slug: string; document_version: string };

/** `brief`까지 정리한 상세가 있는 공고. 내용은 읽지 않는다. 목록과 같이 최근에 정리한 1,000건을 본다. */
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
    .select('notice_slug, document_version')
    .not('result->brief->>lead', 'is', null)
    .order('organized_at', { ascending: false })
    .limit(1000)
    .overrideTypes<HousingBriefRow[], { merge: false }>();
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 요약 유무 조회 실패: ${error.message}`);
  return data ?? [];
}
