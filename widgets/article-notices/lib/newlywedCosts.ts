import type { HousingFacts, HousingLocation } from '@/entities/housing-notices/model/housingDetail';

import {
  HousingTarget,
  HousingTenure,
} from '../../../entities/housing-notices/model/housingDetail.ts';
import { isOnlyForCouples } from './coupleTargets.ts';
import type { AmountRange } from './newlywedIncomeLimits.ts';

export type NewlywedCosts = {
  deposit: AmountRange;
  /** 공고문에서 직접 확인해야 하면 null */
  rent: AmountRange | null;
};

type Location = {
  units: Pick<HousingLocation['units'][number], 'supplyType' | 'depositKrw' | 'monthlyRentKrw'>[];
};

const rangeOf = (amounts: number[]): AmountRange | null =>
  amounts.length ? { min: Math.min(...amounts), max: Math.max(...amounts) } : null;

/** 주거약자만 신청하거나 수급자에게만 적용하는 금액 */
const isForOthers = (supplyType: string) => /주거약자|^수급자|주거급여/.test(supplyType);

/** 신혼부부에게 공급하는 집의 기본 보증금과 월세. 보증금을 알 수 없으면 null이다. */
export function newlywedCosts(
  { tenure, targetGroups }: Pick<HousingFacts, 'tenure' | 'targetGroups'>,
  locations: Location[] | null,
): NewlywedCosts | null {
  if (!targetGroups.includes(HousingTarget.NEWLYWED)) return null;
  const units = (locations ?? [])
    .flatMap((location) => location.units)
    .filter(({ supplyType }) => !isForOthers(supplyType));
  const named = units.filter(({ supplyType }) => supplyType.includes('신혼'));
  const ours = named.length || !isOnlyForCouples(targetGroups) ? named : units;
  const deposit = rangeOf(ours.flatMap(({ depositKrw }) => depositKrw ?? []));
  if (!deposit) return null;
  // 준전세형은 월세가 있는데도 0으로 정리된 공고가 있다.
  const rents = ours.flatMap(({ monthlyRentKrw }) => monthlyRentKrw ?? []);
  const isUnclear = tenure === HousingTenure.JEONSE && rents.every((rent) => rent === 0);
  return { deposit, rent: isUnclear ? null : rangeOf(rents) };
}
