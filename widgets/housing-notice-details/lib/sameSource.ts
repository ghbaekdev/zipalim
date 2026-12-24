import type { HousingSource } from '@/entities/housing-notices/model/housingDetail';

/** 같은 문서의 같은 쪽·시트인지 */
export function sameSource(a: HousingSource, b: HousingSource) {
  return a.documentHash === b.documentHash && a.page === b.page && a.sheet === b.sheet;
}
