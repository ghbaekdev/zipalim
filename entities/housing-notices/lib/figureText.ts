import type { HousingFacts, HousingLocationUnit } from '../model/housingDetail';
import { formatKrw } from './formatHousingFacts.ts';
import type { NoticeUnit } from './mergeTieredUnits';

type Amounts = Pick<HousingLocationUnit, 'depositKrw' | 'monthlyRentKrw' | 'salePriceKrw'>;

/** 금액을 하나라도 아는 집이 있는지 */
export const hasPricedHome = (places: { units: Amounts[] }[]) =>
  places.some(({ units }) =>
    units.some(({ depositKrw, monthlyRentKrw, salePriceKrw }) =>
      [depositKrw, monthlyRentKrw, salePriceKrw].some((amount) => amount !== null),
    ),
  );

type Range = { min: number; max: number | null };

/** 소득 구간·순위로 금액이 갈리는 집은 구간마다의 값을 모두 돌려준다. */
export function unitAmounts(
  unit: Pick<NoticeUnit, 'depositKrw' | 'monthlyRentKrw' | 'tiers'>,
  key: 'depositKrw' | 'monthlyRentKrw',
) {
  return unit.tiers.length ? unit.tiers.map((tier) => tier[key]) : [unit[key]];
}

/**
 * 전세형과 월세형을 함께 모집하면 월세가 없는 줄을 뺀다. 최저가를 섞어 고르면
 * '보증금 666만원, 월세 0원'처럼 없는 집이 된다. 월세를 내는 줄이 없으면 그대로 둔다.
 */
export function payingRows<T extends { monthlyRentKrw: number | null }>(rows: T[]): T[] {
  const mixed = rows.some(({ monthlyRentKrw }) => (monthlyRentKrw ?? 0) > 0);
  return mixed ? rows.filter(({ monthlyRentKrw }) => monthlyRentKrw !== 0) : rows;
}

/** 소득 구간·순위로 금액이 갈리는 집을 구간마다 한 줄로 편다. */
export const amountRows = (
  units: Pick<NoticeUnit, 'depositKrw' | 'monthlyRentKrw' | 'tiers'>[],
): Pick<NoticeUnit, 'depositKrw' | 'monthlyRentKrw'>[] =>
  units.flatMap<Pick<NoticeUnit, 'depositKrw' | 'monthlyRentKrw'>>((unit) =>
    unit.tiers.length ? unit.tiers : [unit],
  );

/** 단지의 값 중 아는 것. 하나도 모르면 facts의 값. 가장 낮은 값을 모르면 null */
function amountRange(values: (number | null)[], costMin: number | null, costMax: number | null) {
  const known = values.filter((value) => value !== null);
  if (!known.length) {
    return costMin === null ? null : { range: { min: costMin, max: costMax }, complete: true };
  }
  const range: Range = { min: Math.min(...known), max: Math.max(...known) };
  return { range, complete: known.length === values.length };
}

/** '1억 143만원부터'. 금액이 하나면 '부터'를 뺀다. 하나도 모르면 null */
export function amountText(
  values: (number | null)[],
  costMin: number | null = null,
  costMax: number | null = null,
  format = formatKrw,
) {
  const amount = amountRange(values, costMin, costMax);
  if (!amount) return null;
  const { min, max } = amount.range;
  return `${format(min)}${amount.complete && min === max ? '' : '부터'}`;
}

type SaleUnits = Pick<HousingLocationUnit, 'salePriceKrw'>[];
type SaleCosts = Partial<HousingFacts['costs']>;

/**
 * 분양에서 층마다 다른 금액 중 가장 싼 것만 집에 적었는지. 공고의 최고가가 집에 적힌 금액보다 높다.
 * 임대의 최고 보증금은 전환한 금액일 수 있어 분양에만 쓴다.
 */
export function listsLowestOnly(units: SaleUnits, { salePriceMaxKrw }: SaleCosts) {
  const known = units.flatMap((unit) => unit.salePriceKrw ?? []);
  return known.length > 0 && (salePriceMaxKrw ?? 0) > Math.max(...known);
}

/** 분양가의 최저. 집에 적힌 금액을 먼저 쓰고, 더 비싼 집이 있으면 '부터'를 붙인다. */
export function saleText(units: SaleUnits, costs: SaleCosts, format = formatKrw) {
  const values = units.map((unit) => unit.salePriceKrw);
  // 모르는 값이 섞인 것처럼 다뤄 금액이 하나여도 '부터'를 붙인다.
  if (listsLowestOnly(units, costs)) return amountText([...values, null], null, null, format);
  return amountText(values, costs.salePriceMinKrw, costs.salePriceMaxKrw, format);
}

export function rentText(
  values: (number | null)[],
  costMin: number | null = null,
  costMax: number | null = null,
) {
  const amount = amountRange(values, costMin, costMax);
  // 아는 값이 모두 0원이어도 모르는 값이 있으면 없다고 말하지 않는다.
  if (amount?.range.max === 0) return amount.complete ? '없음' : null;
  return amountText(values, costMin, costMax);
}

/** 면적을 모르는 줄이 있으면 공고 전체 면적을 쓴다. 소수점 아래는 버린다. */
export function areaText(
  areas: (number | null)[],
  notice: HousingFacts['exclusiveAreaM2'] = { min: null, max: null },
) {
  const known = areas.filter((area) => area !== null);
  const { min, max } =
    known.length && known.length === areas.length
      ? { min: Math.min(...known), max: Math.max(...known) }
      : notice;
  if (min === null) return null;
  if (max === null) return `${Math.floor(min)}㎡부터`;
  const [low, high] = [Math.floor(min), Math.floor(max)];
  return low === high ? `${low}㎡` : `${low}~${high}㎡`;
}
