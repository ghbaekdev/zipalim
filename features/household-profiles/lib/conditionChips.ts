import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { HomeAnswer, homeAnswerOf } from '../../../entities/household-profiles/lib/homeAnswer.ts';
import { HomeOwnership, MarriageStatus } from '../../../entities/household-profiles/model/types.ts';

/** 칩으로 보여주는 희망 지역 수. 나머지는 '외 n곳'으로 줄인다. */
const REGION_LIMIT = 2;

export const marriageLabels: Record<MarriageStatus, string> = {
  [MarriageStatus.MARRIED]: '기혼',
  [MarriageStatus.PROSPECTIVE]: '예비부부',
  [MarriageStatus.OTHER]: '미혼',
};

const ownershipLabels: Partial<Record<HomeOwnership, string>> = {
  [HomeOwnership.NOT_OWNED]: '무주택',
  [HomeOwnership.OWNED]: '주택 소유',
};

/** 저장한 조건을 홈 카드의 짧은 칩 몇 개로 줄인다. 입력하지 않은 답은 뺀다. */
export function conditionChips(profile: HouseholdProfile) {
  const regions = profile.desired_regions.map((region) => region.replace('|', ' '));
  const children = profile.housing_conditions?.children;
  const ownership = profile.housing_conditions?.householdHomeOwnership;
  return [
    ...regions.slice(0, REGION_LIMIT),
    regions.length > REGION_LIMIT && `외 ${regions.length - REGION_LIMIT}곳`,
    profile.marriage_status && marriageLabels[profile.marriage_status],
    children && (children.length ? `자녀 ${children.length}명` : '자녀 없음'),
    homeAnswerOf(profile.housing_conditions) === HomeAnswer.FAMILY
      ? '가족 집 있음'
      : ownership && ownershipLabels[ownership],
  ].filter((chip): chip is string => Boolean(chip));
}
