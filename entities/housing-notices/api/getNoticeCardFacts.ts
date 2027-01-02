import { cacheLife, cacheTag } from 'next/cache';
import 'server-only';

import { type NoticeCardFacts, noticeCardFacts } from '../lib/noticeCardFacts';
import { HousingCacheTag } from '../model/cacheTags';
import { getHousingDetails } from './getHousingDetails';
import { getHousingLocations } from './getHousingLocations';
import { getMyhomeCatalog } from './getMyhomeCatalog';

/** 첫 화면 카드의 금액·면적. 집별 금액(약 2MB)을 요청마다 읽지 않게, 뽑아낸 값만 캐시한다. */
export async function getNoticeCardFacts(): Promise<Record<string, NoticeCardFacts>> {
  'use cache';
  cacheLife('days');
  cacheTag(HousingCacheTag.CATALOG, HousingCacheTag.DETAILS);
  return readSharedCardFacts();
}

async function readSharedCardFacts() {
  'use cache: remote';
  cacheLife('days');
  cacheTag(HousingCacheTag.CATALOG, HousingCacheTag.DETAILS);
  const [catalog, details, locations] = await Promise.all([
    getMyhomeCatalog(),
    getHousingDetails(),
    getHousingLocations(),
  ]);
  return noticeCardFacts({ catalog: catalog?.notices ?? [], details, locations });
}
