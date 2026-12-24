import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { amountText, rentText } from '../../../entities/housing-notices/lib/figureText.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { countdownBadge } from '../../../entities/housing-notices/lib/noticePeriod.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import type { SimilarNotice } from '../model/similarNotice';

export function toSimilarNotice(
  notice: MyhomeCatalogItem,
  facts: HousingFacts | undefined,
  now: number,
): SimilarNotice {
  const { regions, applicationStatus } = toHousingNoticeSummary(notice, facts, now);
  const { summary: region } = formatHousingLocations(regions);
  return {
    href: `/housing/${notice.slug}`,
    title: notice.title,
    meta: [notice.supplier, region].filter(Boolean).join(' · '),
    price: facts ? priceText(facts) : null,
    status: applicationStatus,
    badge: countdownBadge(notice, facts, now),
  };
}

/** 가장 낮은 금액. 모르는 값은 뺀다. */
function priceText({ tenure, costs }: HousingFacts) {
  const deposit = amountText([], costs.depositMinKrw, costs.depositMaxKrw);
  const rent = costs.monthlyRentMinKrw
    ? rentText([], costs.monthlyRentMinKrw, costs.monthlyRentMaxKrw)
    : null;
  const sale = amountText([], costs.salePriceMinKrw, costs.salePriceMaxKrw);
  const parts =
    tenure === HousingTenure.SALE
      ? [sale && `분양가 ${sale}`]
      : [
          deposit && `${tenure === HousingTenure.JEONSE ? '전세' : '보증금'} ${deposit}`,
          rent && `월 ${rent}`,
        ];
  return parts.filter(Boolean).join(' · ') || null;
}
