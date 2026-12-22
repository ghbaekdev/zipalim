import type { HousingDetail } from '../../../entities/housing-notices/model/housingDetail';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { homePrice, priceBasis } from '../model/homeFinder.ts';

/** 단지가 이보다 적으면 상세의 표로 충분하다. */
const MIN_LOCATIONS = 5;

/** 카드와 목차가 함께 쓰는 표시 조건. 규격 2 이전에 정리한 상세에는 locations가 없다. */
export function isHomeFinderTarget({
  facts,
  locations,
}: Pick<HousingDetail, 'facts' | 'locations'>): boolean {
  if (facts.tenure === HousingTenure.SALE || !locations || locations.length < MIN_LOCATIONS)
    return false;
  const basis = priceBasis(facts.tenure);
  return locations.some(({ units }) => units.some((unit) => homePrice(unit, basis) !== null));
}
