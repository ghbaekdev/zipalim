import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { marriageLabels } from '../../household-profiles/lib/conditionChips.ts';

const addressOf = (province: string | null, district: string | null) =>
  [province, district].filter(Boolean).join(' ');

/**
 * 맞춤 혜택을 고르는 데 쓴 조건을 짧은 칩으로 줄인다. 혜택은 두 사람의 거주지로 찾으므로
 * 배우자 거주지가 다르면 함께 보여주고, 빈 거주지는 알린다.
 */
export function benefitConditionChips(profile: HouseholdProfile) {
  const own = addressOf(profile.applicant_residence_province, profile.applicant_residence_district);
  const partner = addressOf(profile.partner_residence_province, profile.partner_residence_district);
  return [
    own ? `${own} 거주` : partner ? '본인 거주지 미입력' : '거주지 미입력',
    partner && partner !== own && `배우자 ${partner} 거주`,
    profile.marriage_status && marriageLabels[profile.marriage_status],
    profile.household_size && `${profile.household_size}인 가구`,
  ].filter((chip): chip is string => Boolean(chip));
}
