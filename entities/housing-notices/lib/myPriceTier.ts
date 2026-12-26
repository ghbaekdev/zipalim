import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { PriceTier } from '../model/housingDetail';
import type { NoticePlace } from './mergeTieredUnits';

export type MyPriceTier = {
  supplyType: string;
  label: string;
  /** 금액을 가르는 월 소득. 신청 자격의 소득 상한이 아니다. */
  limitKrw: number;
  incomeKrw: number;
  householdSize: number;
};

/** 소득·가구원 수가 있고 정확히 한 구간에만 들 때만 돌려준다 */
export function myPriceTier(
  tiers: PriceTier[],
  profile: HouseholdProfile | null,
): MyPriceTier | null {
  const incomeKrw = profile?.housing_conditions?.assessedHouseholdIncomeKrw ?? null;
  const householdSize = profile?.household_size ?? null;
  if (!profile || incomeKrw === null || householdSize === null) return null;
  // 부부에게 1인은 답이 될 수 없다. 소득 기준을 비교할 때와 같다.
  if (householdSize === 1 && hasPartner(profile.marriage_status)) return null;
  const mine = onlyTier(tiers, incomeKrw, householdSize);
  if (!mine) return null;
  // 태아를 가구원으로 세면 다른 구간이 될 수 있다.
  if (
    profile.housing_conditions?.pregnant &&
    onlyTier(tiers, incomeKrw, householdSize + 1)?.supplyType !== mine.supplyType
  )
    return null;
  return { ...mine, incomeKrw, householdSize };
}

/** 고르게 할 구간. 모든 집이 요약에 적힌 구간들로 똑같이 나뉘지 않으면 비운다. */
export function switchablePriceTiers(tiers: PriceTier[], places: NoticePlace[]): PriceTier[] {
  const names = new Set(tiers.map(({ supplyType }) => supplyType));
  const units = places.flatMap((place) => place.units);
  const isSplit =
    units.length > 0 &&
    names.size === tiers.length &&
    units.every(
      (unit) =>
        unit.tiers.length > 0 &&
        unit.tiers.length === names.size &&
        unit.tiers.every(({ supplyType }) => names.has(supplyType)),
    );
  return isSplit ? tiers : [];
}

function onlyTier(tiers: PriceTier[], incomeKrw: number, size: number) {
  const ranges = tiers.map((tier) => ({
    tier,
    over: tier.incomeOverKrwByHouseholdSize?.[size] ?? null,
    upTo: tier.incomeUpToKrwByHouseholdSize?.[size] ?? null,
  }));
  // 기준을 모르는 구간이 있으면 그 구간일 수도 있다.
  if (ranges.some(({ over, upTo }) => over === null && upTo === null)) return null;
  const [mine, ...others] = ranges.filter(
    ({ over, upTo }) => (over === null || incomeKrw > over) && (upTo === null || incomeKrw <= upTo),
  );
  const limitKrw = mine?.over ?? mine?.upTo ?? null;
  if (limitKrw === null || others.length) return null;
  const { supplyType, label } = mine.tier;
  return { supplyType, label, limitKrw };
}
