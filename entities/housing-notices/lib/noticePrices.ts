import type { HousingFacts, HousingLocationUnit } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';
import { amountText, hasPricedHome, saleText } from './figureText.ts';
import { formatKrw } from './formatHousingFacts.ts';

type Amounts = Pick<HousingLocationUnit, 'depositKrw' | 'monthlyRentKrw' | 'salePriceKrw'>;

export const PriceLabel = {
  SALE: '분양가',
  JEONSE: '전세',
  DEPOSIT: '보증금',
  RENT: '월세',
} as const;
export type PriceLabel = (typeof PriceLabel)[keyof typeof PriceLabel];

/** amount는 '5,000만원부터'처럼 읽히는 문구 */
export type NoticePrice = { label: PriceLabel; amount: string };

/**
 * 공고에서 가장 낮은 금액을 항목별로 나눈다. 모르는 값은 빼고, 하나도 모르면 빈 목록이다.
 * 공고 전체의 최저가는 서로 다른 납부 방식의 보증금과 월세가 섞일 수 있어 집에 적힌 금액을 먼저 쓴다.
 */
export function noticePrices(
  /** 전세인지 모르면 null. 보증금이라고 적는다. */
  tenure: HousingTenure | null,
  costs: Partial<HousingFacts['costs']>,
  places: { units: Amounts[] }[],
  format: (krw: number) => string = formatKrw,
): NoticePrice[] {
  const units = places.flatMap((place) => place.units);
  if (tenure === HousingTenure.SALE) {
    // costs의 분양가는 마이너스옵션 금액일 수 있어, 집이 있는데 금액을 모르면 쓰지 않는다.
    if (units.length && !hasPricedHome(places)) return [];
    return priced(PriceLabel.SALE, saleText(units, costs, format));
  }
  // 전세형과 월세형을 함께 모집하면 월세를 내는 집끼리 본다. 섞으면 '보증금 666만원, 월세 0원'처럼 없는 집이 된다.
  const paying = units.filter((unit) => (unit.monthlyRentKrw ?? 0) > 0);
  const homes = paying.length ? paying : units;
  const deposit = amountText(
    homes.map((unit) => unit.depositKrw),
    costs.depositMinKrw,
    costs.depositMaxKrw,
    format,
  );
  const rents = homes.map((unit) => unit.monthlyRentKrw);
  const rent = amountText(rents, costs.monthlyRentMinKrw, costs.monthlyRentMaxKrw, format);
  const isFree = rents.some((amount) => amount !== null)
    ? !paying.length
    : costs.monthlyRentMinKrw === 0;
  const paysRent = rent !== null && !isFree;
  // 전세형인데 월세도 받는 집은 전세라고 적지 않는다.
  const isJeonse = tenure === HousingTenure.JEONSE && !paysRent;
  return [
    ...priced(isJeonse ? PriceLabel.JEONSE : PriceLabel.DEPOSIT, deposit),
    ...priced(PriceLabel.RENT, paysRent ? rent : null),
  ];
}

const priced = (label: PriceLabel, amount: string | null): NoticePrice[] =>
  amount ? [{ label, amount }] : [];
