import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { marriageLabels } from '../../household-profiles/lib/conditionChips.ts';

/** 맞춤 혜택을 고르는 데 쓴 조건을 짧은 칩으로 줄인다. 지역 혜택이 달라지므로 빈 거주지는 알린다. */
export function benefitConditionChips(profile: HouseholdProfile) {
  const address = [profile.applicant_residence_province, profile.applicant_residence_district]
    .filter(Boolean)
    .join(' ');
  return [
    address ? `${address} 거주` : '거주지 미입력',
    profile.marriage_status && marriageLabels[profile.marriage_status],
    profile.household_size && `${profile.household_size}인 가구`,
  ].filter((chip): chip is string => Boolean(chip));
}
