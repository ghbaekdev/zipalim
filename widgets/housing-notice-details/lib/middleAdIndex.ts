import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import type { DetailExtras } from './detailExtras';
import { placeExtras } from './detailExtras.ts';

const MIN_SECTIONS = 5;
const FIRST_INDEX = 2;

/** 지도와 신청 안내 바로 아래는 잘못 누르기 쉬워 피한다. */
const AVOIDED: readonly string[] = [HousingSectionId.OVERVIEW, HousingSectionId.HOW_TO_APPLY];

/**
 * 본문 중간 광고를 뒤에 붙일 섹션 순서. 본문이 짧거나 마땅한 곳이 없으면 -1.
 * 집 찾기나 전환 계산기가 뒤에 붙는 섹션도 피한다.
 */
export function middleAdIndex(
  sections: Pick<HousingDetail['sections'][number], 'id'>[],
  extras: Partial<DetailExtras> = {},
) {
  const { after } = placeExtras(sections, extras);
  if (sections.length < MIN_SECTIONS) return -1;
  return sections.findIndex(
    ({ id }, index) =>
      index >= FIRST_INDEX && index < sections.length - 1 && !AVOIDED.includes(id) && !after[id],
  );
}
