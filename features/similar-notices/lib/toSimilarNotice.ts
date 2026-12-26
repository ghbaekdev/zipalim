import type { HousingFacts, HousingLocation } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { lacksDeadline } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { countdownBadge } from '../../../entities/housing-notices/lib/noticePeriod.ts';
import { noticePriceText } from '../../../entities/housing-notices/lib/noticePriceText.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { isSplitBySupply } from '../../home-finder/lib/isSplitBySupply.ts';
import type { SimilarNotice } from '../model/similarNotice';

export function toSimilarNotice(
  notice: MyhomeCatalogItem,
  facts: HousingFacts | undefined,
  /** 지금 원문에 적힌 집 */
  homes: HousingLocation[],
  now: number,
): SimilarNotice {
  const { regions, applicationStatus } = toHousingNoticeSummary(notice, facts, now);
  const { summary: region } = formatHousingLocations(regions);
  return {
    href: `/housing/${notice.slug}`,
    title: notice.title,
    meta: [notice.supplier, region].filter(Boolean).join(' · '),
    // 공급 유형마다 금액이 다르면 가장 낮은 금액이 보는 사람의 것이 아닐 수 있다.
    price:
      facts && !isSplitBySupply(facts, homes)
        ? noticePriceText(facts.tenure, facts.costs, homes)
        : null,
    status: applicationStatus,
    // 접수 중인 공고의 배지는 마감일까지 남은 날이다.
    badge:
      applicationStatus === ApplicationStatus.OPEN && lacksDeadline(facts)
        ? null
        : countdownBadge(notice, facts, now),
  };
}
