import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import {
  housingApplicationPeriod,
  isOldAnnouncement,
  koreanTime,
} from './housingApplicationPeriod.ts';

export function isCapitalArea(notice: Pick<MyhomeCatalogItem, 'regions'>) {
  return notice.regions.some((region) => /^(서울|경기|인천)/.test(region.trim()));
}

/** 공고문을 정리할 공고: 접수 중·예정인 전국 임대와 분양 */
export function isHousingDetailTarget(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application'> | null | undefined,
  now: number,
) {
  if (notice.duplicateOf || notice.pdfStatus === MyhomePdfStatus.CANCELLED) return false;

  const { opensAt, closesAt } = housingApplicationPeriod(notice, facts);
  if (closesAt !== null) return closesAt >= now;
  if (opensAt !== null && opensAt > now) return true;

  // 정정 중인 공고의 마감일은 화면에 쓰지 않지만, 남아 있으면 정정본을 계속 읽는다.
  const savedClosesAt = koreanTime(notice.endsOn, '23:59:59');
  if (savedClosesAt !== null && savedClosesAt >= now) return true;

  // 마감을 모르는 공고는 공고일로 판단한다.
  return isOldAnnouncement(notice, now) === false;
}
