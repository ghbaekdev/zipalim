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
) {
  const amount = amountRange(values, costMin, costMax);
  if (!amount) return null;
  const { min, max } = amount.range;
  return `${formatKrw(min)}${amount.complete && min === max ? '' : '부터'}`;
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
