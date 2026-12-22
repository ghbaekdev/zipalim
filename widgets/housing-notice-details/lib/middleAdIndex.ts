import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';

const MIN_SECTIONS = 5;
const FIRST_INDEX = 2;

/** 지도와 신청 안내 바로 아래는 잘못 누르기 쉬워 피한다. */
const AVOIDED: readonly string[] = [HousingSectionId.OVERVIEW, HousingSectionId.HOW_TO_APPLY];

/**
 * 본문 중간 광고를 뒤에 붙일 섹션 순서. 본문이 짧거나 마땅한 곳이 없으면 -1.
 * 전환 계산기는 비용 섹션 뒤에 붙으므로, 있으면 그 자리도 피한다.
 */
export function middleAdIndex(
  sections: Pick<HousingDetail['sections'][number], 'id'>[],
  hasRentConversion = false,
) {
  const avoided = hasRentConversion ? [...AVOIDED, HousingSectionId.COSTS] : AVOIDED;
  if (sections.length < MIN_SECTIONS) return -1;
  return sections.findIndex(
    ({ id }, index) => index >= FIRST_INDEX && index < sections.length - 1 && !avoided.includes(id),
  );
}
