import { cacheLife, cacheTag, io } from 'next/cache';
import 'server-only';

import { missingTable } from '@/shared/lib/supabase/missingTable';
import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

import { mentionsRolling } from '../lib/noticeState';
import { withBirthNote } from '../lib/withBirthNote';
import { HousingCacheTag } from '../model/cacheTags';
import type { HousingDetail, HousingFacts } from '../model/housingDetail';

const UNDEFINED_COLUMN = '42703';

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

type StoredRow = HousingDetailRow & { sections: HousingDetail['sections'] | null };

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
  const client = createServerSupabase();
  const read = (columns: string) =>
    client
      .from('housing_notice_details')
      .select(columns)
      .order('organized_at', { ascending: false })
      .limit(1000)
      .overrideTypes<StoredRow[], { merge: false }>();
  const columns = [
    'notice_slug, document_version, organized_at, facts:result->facts, sections:result->sections',
    ...(forQueue
      ? [
          'tenure, first_location:result->locations->0, unresolved:result->unresolved',
          'brief_lead:result->brief->lead',
        ]
      : []),
  ].join(', ');
  let { data, error } = await read(`${columns}, schema_version`);
  // schema_version 열을 만들기 전의 DB에서는 열 없이 읽는다.
  if (error?.code === UNDEFINED_COLUMN) ({ data, error } = await read(columns));
  if (missingTable(error)) return [];
  if (error) throw new Error(`공고 상세 목록 조회 실패: ${error.message}`);
  // 본문은 크고 목록에서 쓰지 않아 필요한 값만 남긴다.
  return (data ?? []).map(({ sections, ...row }) => ({
    ...row,
    facts: withBirthNote({ facts: row.facts, sections: sections ?? [] }),
    mentionsRolling: mentionsRolling(sections ?? []),
  }));
}
