import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { withBirthNote } from '../lib/withBirthNote';
import { HousingCacheTag } from '../model/cacheTags';
import type { HousingBlock, HousingFacts } from '../model/housingDetail';

export type HousingDetailRow = {
  notice_slug: string;
  document_version: string;
  schema_version?: number;
  facts: HousingFacts;
  /** 본문의 일정이나 신청 방법에 선착순이 적혀 있는지 */
  mentionsRolling?: boolean;
  /** Muse 경로(fresh)에서만 읽는다. 비운 위치를 다시 정리할지 판단한다. */
  first_location?: unknown;
  unresolved?: unknown;
  tenure?: unknown;
  /** Muse 경로(fresh)에서만 읽는다. null이면 `brief`가 없어 다시 정리한다. */
  brief_lead?: unknown;
  organized_at: string;
};

type StoredRow = Omit<HousingDetailRow, 'mentionsRolling'> & {
  mentions_rolling: boolean;
  birth_blocks: HousingBlock[];
};

/**
 * 목록에 쓰는 검색용 값. 최근에 정리한 1,000건이면 접수 중·예정 공고를 모두 덮는다.
 * 화면에는 캐시한 값을 쓰고, 게시 여부를 판단하는 Muse 경로만 fresh로 새로 읽는다.
 */
export async function getHousingDetails(fresh = false): Promise<HousingDetailRow[]> {
  return fresh ? readDetails(true) : readCachedDetails();
}

async function readCachedDetails() {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  return readSharedDetails();
}

async function readSharedDetails() {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.DETAILS);
  return readDetails();
}

async function readDetails(forQueue = false) {
  await io();
  // 본문을 포함한 result는 커서 읽지 않는다. 필요한 값은 DB가 result에서 꺼내 둔 열에 있다.
  const columns = [
    'notice_slug, document_version, schema_version, organized_at',
    'facts, mentions_rolling, birth_blocks',
    ...(forQueue
      ? ['tenure, first_location:locations->0, unresolved, brief_lead:brief->lead']
      : []),
  ].join(', ');
  const { data, error } = await createServerSupabase()
    .from('housing_notice_details')
    .select(columns)
    .order('organized_at', { ascending: false })
    .limit(1000)
    .overrideTypes<StoredRow[], { merge: false }>();
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 상세 목록 조회 실패: ${error.message}`);
  return (data ?? []).map(({ mentions_rolling, birth_blocks, ...row }) => ({
    ...row,
    facts: withBirthNote({ facts: row.facts, sections: [{ blocks: birth_blocks }] }),
    mentionsRolling: mentions_rolling,
  }));
}
