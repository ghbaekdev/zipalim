import type { HousingConversion } from '../model/housingDetail';

export type ConvertibleUnit = {
  depositKrw: number;
  monthlyRentKrw: number;
  /** 공고 표에 적힌 전환 한도. 없으면 null */
  minDepositKrw: number | null;
  maxDepositKrw: number | null;
};
export type ConversionTerms = Pick<HousingConversion, 'increase' | 'decrease' | 'stepKrw'>;

/** 공고문에 전환 단위가 없을 때 쓰는 단위 */
export const DEFAULT_STEP_KRW = 1_000_000;
const RENT_UNIT_KRW = 10;

/** 단위 아래를 버린다. 나누어떨어지는 값이 부동소수점 때문에 한 칸 모자라지 않게 조금 더한다. */
const floorTo = (value: number, unit: number) => Math.floor(value / unit + 1e-6) * unit;

/** 움직일 수 있는 보증금 범위. 움직일 수 없는 방향의 끝은 기본 보증금과 같다. */
export function depositRange(unit: ConvertibleUnit, terms: ConversionTerms) {
  const { depositKrw, monthlyRentKrw } = unit;
  const { increase, decrease } = terms;
  const stepKrw = terms.stepKrw ?? DEFAULT_STEP_KRW;
  let minKrw = depositKrw;
  let maxKrw = depositKrw;
  if (increase) {
    const { ratePercent, maxRentShare } = increase;
    maxKrw =
      unit.maxDepositKrw ??
      depositKrw + floorTo((monthlyRentKrw * (maxRentShare ?? 0) * 1200) / ratePercent, stepKrw);
  }
  if (decrease)
    minKrw =
      unit.minDepositKrw ??
      depositKrw - floorTo(depositKrw * (decrease.maxDepositShare ?? 0), stepKrw);
  const minAddedKrw = increase?.minAddedKrw;
  return { minKrw, maxKrw, stepKrw, ...(minAddedKrw && { minAddedKrw }) };
}

/** 보증금을 바꿨을 때의 월세. 공고 표처럼 10원 미만은 버린다. */
export function convertedRent(unit: ConvertibleUnit, terms: ConversionTerms, depositKrw: number) {
  const added = depositKrw - unit.depositKrw;
  const rate = (added > 0 ? terms.increase : terms.decrease)?.ratePercent;
  if (added === 0 || rate === undefined) return unit.monthlyRentKrw;
  return Math.max(0, floorTo(unit.monthlyRentKrw - (added * rate) / 1200, RENT_UNIT_KRW));
}
