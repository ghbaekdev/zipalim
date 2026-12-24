import type { HousingFacts, HousingLocation } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { amountText, hasPricedHome } from '../../../entities/housing-notices/lib/figureText.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { countdownBadge } from '../../../entities/housing-notices/lib/noticePeriod.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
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
    price: facts ? priceText(facts, homes) : null,
    status: applicationStatus,
    badge: countdownBadge(notice, facts, now),
  };
}

/** 가장 낮은 금액. 공고 머리처럼 집에 적힌 금액을 먼저 쓰고, 모르는 값은 뺀다. */
function priceText({ tenure, costs }: HousingFacts, places: HousingLocation[]) {
  const units = places.flatMap((place) => place.units);
  if (tenure === HousingTenure.SALE) {
    // costs의 분양가는 마이너스옵션 금액일 수 있어, 집이 있는데 금액을 모르면 쓰지 않는다.
    if (units.length && !hasPricedHome(places)) return null;
    const sale = amountText(
      units.map((unit) => unit.salePriceKrw),
      costs.salePriceMinKrw,
      costs.salePriceMaxKrw,
    );
    return sale && `분양가 ${sale}`;
  }
  const deposit = amountText(
    units.map((unit) => unit.depositKrw),
    costs.depositMinKrw,
    costs.depositMaxKrw,
  );
  const rents = units.map((unit) => unit.monthlyRentKrw);
  const rent = amountText(rents, costs.monthlyRentMinKrw, costs.monthlyRentMaxKrw);
  // 월세가 없는 집이 있으면 월세를 적지 않는다.
  const isFree = rents.some((amount) => amount !== null)
    ? rents.includes(0)
    : costs.monthlyRentMinKrw === 0;
  const parts = [
    deposit && `${tenure === HousingTenure.JEONSE ? '전세' : '보증금'} ${deposit}`,
    rent && !isFree && `월 ${rent}`,
  ];
  return parts.filter(Boolean).join(' · ') || null;
}
