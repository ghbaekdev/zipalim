import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { currentHousingDetail } from '../lib/currentHousingDetail';
import { withBirthNote } from '../lib/withBirthNote';
import { HousingCacheTag, housingDetailTag } from '../model/cacheTags';
import type { HousingDetail } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';

type Row = { document_version: string; result: HousingDetail; organized_at: string };

/** 공고의 현재 원문으로 정리한 상세. 없거나 원문이 바뀌었으면 undefined */
export async function getHousingDetail(notice: MyhomeCatalogItem) {
  return currentHousingDetail(notice, await readDetail(notice.slug));
}

/** 캐시 키를 공고 전체가 아니라 주소로 잡는다. */
async function readDetail(slug: string) {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAIL_BODIES, housingDetailTag(slug));
  return readSharedDetail(slug);
}

async function readSharedDetail(slug: string) {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAIL_BODIES, housingDetailTag(slug));
  await io();
  const { data, error } = await createServerSupabase()
    .from('housing_notice_details')
    .select('document_version, result, organized_at')
    .eq('notice_slug', slug)
    .maybeSingle<Row>();
  if (missingTable(error)) return undefined;
  if (error) throw new Error(`공고 상세 조회 실패: ${error.message}`);
  return data
    ? { ...data, result: { ...data.result, facts: withBirthNote(data.result) } }
    : undefined;
}
