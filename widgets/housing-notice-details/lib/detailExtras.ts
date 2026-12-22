import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import { HOME_FINDER_SECTION } from '../../../features/home-finder/model/homeFinder.ts';
import { RENT_CONVERSION_SECTION } from '../../../features/rent-conversions/model/rentConversion.ts';

/** 공고 섹션 사이에 끼우는 카드가 있는지 */
export type DetailExtras = { homeFinder: boolean; rentConversion: boolean };
export type DetailExtra = typeof HOME_FINDER_SECTION | typeof RENT_CONVERSION_SECTION;

const PLACES = [
  { name: 'homeFinder', extra: HOME_FINDER_SECTION, follows: HousingSectionId.UNITS },
  { name: 'rentConversion', extra: RENT_CONVERSION_SECTION, follows: HousingSectionId.COSTS },
] as const;

/** 끼우는 카드의 자리. 목차, 본문, 광고 자리가 함께 쓴다. 따라갈 섹션이 없으면 섹션들 앞(lead)에 둔다. */
export function placeExtras(
  sections: Pick<HousingDetail['sections'][number], 'id'>[],
  extras: Partial<DetailExtras>,
): { lead: DetailExtra[]; after: Partial<Record<HousingSectionId, DetailExtra>> } {
  const lead: DetailExtra[] = [];
  const after: Partial<Record<HousingSectionId, DetailExtra>> = {};
  for (const { name, extra, follows } of PLACES) {
    if (!extras[name]) continue;
    if (sections.some(({ id }) => id === follows)) after[follows] = extra;
    else lead.push(extra);
  }
  return { lead, after };
}
