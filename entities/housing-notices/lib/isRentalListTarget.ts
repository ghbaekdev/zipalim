import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomeKind } from '../model/types.ts';
import { isClosedCorrection } from './housingApplicationPeriod.ts';
import { isHousingDetailTarget } from './isHousingDetailTarget.ts';

/** 임대 목록에 보여줄 공고: 접수 중·예정인 전국 임대 */
export function isRentalListTarget(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application'> | null | undefined,
  now: number,
) {
  return (
    notice.kind === MyhomeKind.RENT &&
    isHousingDetailTarget(notice, facts, now) &&
    !isClosedCorrection(notice, now)
  );
}
