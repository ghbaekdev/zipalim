import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { HousingLocation } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';

/** 지금 원문에 적힌 집. 없거나 원문이 바뀌었으면 빈 목록 */
export function currentHomes(
  notice: MyhomeCatalogItem,
  locations: HousingLocationRow[],
): HousingLocation[] {
  const row = locations.find(({ notice_slug: slug }) => slug === notice.slug);
  return currentHousingDetail(notice, row)?.locations ?? [];
}
