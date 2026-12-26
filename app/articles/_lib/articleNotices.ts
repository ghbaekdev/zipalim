import { cacheLife, cacheTag } from 'next/cache';
import 'server-only';

import {
  pickCostNotices,
  pickIncomeNotices,
} from '@/widgets/article-notices/lib/pickArticleNotices';
import type { CostNotice, IncomeNotice } from '@/widgets/article-notices/lib/pickArticleNotices';

import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingLocations } from '@/entities/housing-notices/api/getHousingLocations';
import { getHousingMatchBriefs } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import type { HousingKindGroup } from '@/entities/housing-notices/lib/housingKindGroup';
import { HousingCacheTag } from '@/entities/housing-notices/model/cacheTags';

/** 글에 보일 소득 한도. 읽지 못하면 글은 그대로 열고 표만 비운다. */
export async function incomeNotices(groups?: HousingKindGroup[]): Promise<IncomeNotice[]> {
  'use cache';
  cacheTag(HousingCacheTag.CATALOG, HousingCacheTag.DETAILS);
  return orEmpty(async () => {
    const [source, tracks] = await Promise.all([readSource(), getHousingMatchBriefs()]);
    return pickIncomeNotices({ ...source, groups }, tracks);
  });
}

/** 글에 보일 보증금과 월세 */
export async function costNotices(groups: HousingKindGroup[]): Promise<CostNotice[]> {
  'use cache';
  cacheTag(HousingCacheTag.CATALOG, HousingCacheTag.DETAILS);
  return orEmpty(async () => {
    const [source, locations] = await Promise.all([readSource(), getHousingLocations()]);
    return pickCostNotices({ ...source, groups }, locations);
  });
}

async function readSource() {
  const [catalog, details] = await Promise.all([getMyhomeCatalog(), getHousingDetails()]);
  if (!catalog) throw new Error('공고 목록이 없어요.');
  return { notices: catalog.notices, details, now: Date.now() };
}

async function orEmpty<Row>(read: () => Promise<Row[]>): Promise<Row[]> {
  try {
    const rows = await read();
    // 접수 상태가 시간에 따라 바뀌어 한 시간마다 다시 고른다.
    cacheLife('hours');
    return rows;
  } catch (error) {
    cacheLife('minutes');
    console.error('해설 글의 공고 표를 만들지 못했어요.', error);
    return [];
  }
}
