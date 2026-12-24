import 'server-only';

import { DAY_MS } from '@/shared/lib/calendarDate';
import { koreanToday } from '@/shared/lib/koreanToday';
import { createAdminClient } from '@/shared/lib/supabase/createAdminClient';

import type { DocumentRow } from '../lib/selectHousingQueue';

const REJECTION_DAYS = 90;
const UNDEFINED_COLUMN = '42703';

/** 재시도 제한에 쓰는 거절 기록과 오늘(한국 날짜) 게시한 건수 */
export async function getHousingSubmissions(now: number) {
  const today = koreanToday(now);
  const client = createAdminClient();
  const since = new Date(now - REJECTION_DAYS * DAY_MS).toISOString();
  const readRejections = (columns: string) =>
    client
      .from('housing_detail_submissions')
      .select(columns)
      .eq('accepted', false)
      .gte('submitted_at', since)
      .order('submitted_at', { ascending: false })
      .limit(1000)
      .overrideTypes<DocumentRow[], { merge: false }>();
  const [rejections, published] = await Promise.all([
    readRejections('notice_slug, document_version, schema_version, submitted_at').then((result) =>
      // schema_version 열을 만들기 전의 DB에서는 열 없이 읽는다.
      result.error?.code === UNDEFINED_COLUMN
        ? readRejections('notice_slug, document_version, submitted_at')
        : result,
    ),
    client
      .from('housing_detail_submissions')
      .select('id', { count: 'exact', head: true })
      .eq('accepted', true)
      .gte('submitted_at', `${today}T00:00:00+09:00`),
  ]);
  const error = rejections.error ?? published.error;
  if (error) throw new Error(`상세 제출 기록 조회 실패: ${error.message}`);
  return { rejections: rejections.data ?? [], publishedToday: published.count ?? 0 };
}
