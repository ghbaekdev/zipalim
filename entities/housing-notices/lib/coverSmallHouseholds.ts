import type { HousingFacts } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';

type IncomeTier = HousingFacts['income'][number];

/**
 * 분양의 소득표는 첫 칸이 "3인 이하"인데 3인 금액만 저장된 상세가 있다. 그 금액을 1·2인에도 쓴다.
 * 임대는 1·2인에 가산하는 구간을 따로 적으므로 채우지 않는다. 분양도 2인 금액이 하나라도 있으면 그대로 둔다.
 */
export function coverSmallHouseholds({
  tenure,
  income,
}: Pick<HousingFacts, 'tenure' | 'income'>): IncomeTier[] {
  if (
    tenure !== HousingTenure.SALE ||
    income.some(({ monthlyLimitKrwByHouseholdSize: limits }) => limits?.['2'] !== undefined)
  )
    return income;
  return income.map((tier) => {
    const limits = tier.monthlyLimitKrwByHouseholdSize;
    const upToThree = limits?.['3'];
    if (!limits || upToThree === undefined || limits['1'] !== undefined) return tier;
    return {
      ...tier,
      monthlyLimitKrwByHouseholdSize: { '1': upToThree, '2': upToThree, ...limits },
    };
  });
}
