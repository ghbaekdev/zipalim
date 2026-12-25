import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingFacts, PriceTier } from '../model/housingDetail';
import { AssessmentKey } from '../model/housingNotice.ts';
import { assessHousingNotice } from './assessHousingNotice.ts';
import { INELIGIBLE, isWelfareExemption, UNKNOWN } from './assessmentResult.ts';
import type { MyPriceTier } from './myPriceTier';
import { myPriceTier } from './myPriceTier.ts';

/**
 * 우리 집의 금액이라고 말해도 되는 구간. 공고 전체가 부적합이거나, 신청 자격의 소득 상한을
 * 넘을 수 있으면 그 구간의 집을 신청하지 못할 수 있어 null이다.
 */
export function viewerPriceTier(
  tiers: PriceTier[],
  facts: HousingFacts,
  profile: HouseholdProfile | null,
  asOf: string,
): MyPriceTier | null {
  const mine = myPriceTier(tiers, profile);
  if (!mine || !profile) return null;
  // 희망 지역은 신청 자격이 아니라 빼고 비교한다.
  const anywhere = { ...profile, desired_regions: [] };
  const { status, items } = assessHousingNotice(facts, anywhere, asOf);
  if (status === INELIGIBLE) return null;
  const income = items.find(({ key }) => key === AssessmentKey.INCOME);
  return income?.status === UNKNOWN && !isWithinEveryCap(facts, mine) ? null : mine;
}

/** 어느 상한이 적용되어도 소득이 그 안인지. 내 가구원 수의 금액이 없는 상한이 있으면 알 수 없다. */
function isWithinEveryCap(
  { income }: HousingFacts,
  { limitKrw, incomeKrw, householdSize }: MyPriceTier,
) {
  const limits = income
    .filter(
      ({ label, monthlyLimitKrwByHouseholdSize: bySize }) =>
        !label.includes('배점') && (bySize || !isWelfareExemption(label)),
    )
    .map(({ monthlyLimitKrwByHouseholdSize: bySize }) => bySize?.[householdSize] ?? null);
  // 초과 구간에서는 금액을 가르는 기준과 그 아래의 금액이 상한일 수 없다.
  const caps = limits.filter(
    (limit) => limit === null || incomeKrw <= limitKrw || limit > limitKrw,
  );
  return caps.length > 0 && caps.every((cap) => cap !== null && incomeKrw <= cap);
}
