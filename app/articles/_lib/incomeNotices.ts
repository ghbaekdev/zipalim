import { cacheLife, cacheTag } from 'next/cache';
import 'server-only';

import { pickIncomeNotices } from '@/widgets/article-notices/lib/pickIncomeNotices';
import type { IncomeNotice } from '@/widgets/article-notices/lib/pickIncomeNotices';

import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingMatchBriefs } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { HousingCacheTag } from '@/entities/housing-notices/model/cacheTags';

/** 소득 기준 글의 공고 표. 읽지 못하면 글은 그대로 열고 표만 비운다. */
export async function incomeNotices(): Promise<IncomeNotice[]> {
  'use cache';
  cacheTag(HousingCacheTag.CATALOG, HousingCacheTag.DETAILS);
  try {
    const [catalog, details, tracks] = await Promise.all([
      getMyhomeCatalog(),
      getHousingDetails(),
      getHousingMatchBriefs(),
    ]);
    if (!catalog) throw new Error('공고 목록이 없어요.');
    // 접수 상태가 시간에 따라 바뀌어 한 시간마다 다시 고른다.
    cacheLife('hours');
    return pickIncomeNotices({ notices: catalog.notices, details, tracks, now: Date.now() });
  } catch (error) {
    cacheLife('minutes');
    console.error('해설 글의 공고 표를 만들지 못했어요.', error);
    return [];
  }
}
