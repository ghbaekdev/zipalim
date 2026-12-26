import type { HousingFacts, HousingLocationUnit } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';
import { amountText, hasPricedHome, saleText } from './figureText.ts';

type Amounts = Pick<HousingLocationUnit, 'depositKrw' | 'monthlyRentKrw' | 'salePriceKrw'>;

/**
 * 목록에 쓰는 가장 낮은 금액. '보증금 5,000만원부터 · 월 25만원부터'
 * 공고 머리처럼 집에 적힌 금액을 먼저 쓰고, 모르는 값은 뺀다. 하나도 모르면 null
 */
export function noticePriceText(
  /** 전세인지 모르면 null. 보증금이라고 적는다. */
  tenure: HousingTenure | null,
  costs: Partial<HousingFacts['costs']>,
  places: { units: Amounts[] }[],
): string | null {
  const units = places.flatMap((place) => place.units);
  if (tenure === HousingTenure.SALE) {
    // costs의 분양가는 마이너스옵션 금액일 수 있어, 집이 있는데 금액을 모르면 쓰지 않는다.
    if (units.length && !hasPricedHome(places)) return null;
    const sale = saleText(units, costs);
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
  const paysRent = rent !== null && !isFree;
  // 전세형인데 월세도 받는 집은 전세라고 적지 않는다.
  const isJeonse = tenure === HousingTenure.JEONSE && !paysRent;
  const parts = [deposit && `${isJeonse ? '전세' : '보증금'} ${deposit}`, paysRent && `월 ${rent}`];
  return parts.filter(Boolean).join(' · ') || null;
}
