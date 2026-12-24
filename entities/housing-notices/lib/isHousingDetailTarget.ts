import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import { MyhomeKind } from '../model/types.ts';
import { housingApplicationPeriod } from './housingApplicationPeriod.ts';

/** 마감을 모르는 공고를 접수 중으로 볼 수 있는 공고일 이후 날수 */
export const UNDATED_DAYS = 60;

export function isCapitalArea(notice: Pick<MyhomeCatalogItem, 'regions'>) {
  return notice.regions.some((region) => /^(서울|경기|인천)/.test(region.trim()));
}

/** 공고문을 정리할 공고: 접수 중·예정인 수도권 임대와 전국 분양 */
export function isHousingDetailTarget(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application'> | null | undefined,
  now: number,
) {
  if (notice.duplicateOf || notice.pdfStatus === MyhomePdfStatus.CANCELLED) return false;
  if (notice.kind !== MyhomeKind.SALE && !isCapitalArea(notice)) return false;

  const { opensAt, closesAt } = housingApplicationPeriod(notice, facts);
  if (closesAt !== null) return closesAt >= now;
  if (opensAt !== null && opensAt > now) return true;

  // 마감을 모르는 공고는 공고일로 판단한다. 날짜끼리 비교하도록 한국 날짜로 자른다.
  const today = koreanToday(now);
  return (
    notice.announceDate !== null &&
    Date.parse(today) - Date.parse(notice.announceDate) <= UNDATED_DAYS * DAY_MS
  );
}
