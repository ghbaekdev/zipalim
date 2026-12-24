import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { AssessmentItem, MissingCondition } from '../model/housingNotice';
import { AssessmentStatus } from '../model/housingNotice.ts';

export type Result = Omit<AssessmentItem, 'key' | 'label'>;

export const { ELIGIBLE, UNKNOWN, INELIGIBLE } = AssessmentStatus;

export const eligible = (reason: string): Result => ({ status: ELIGIBLE, reason });
/** `missing`은 답하면 결과가 정해질 수 있는 조건일 때만 넣는다. */
export const unknown = (reason: string, missing?: MissingCondition): Result => ({
  status: UNKNOWN,
  reason,
  ...(missing && { missing }),
});
export const ineligible = (reason: string): Result => ({ status: INELIGIBLE, reason });

/** 수급자·차상위는 소득·자산 검증을 면제하는 공고가 있다. */
export const mayBeExempt = ({ housing_conditions: conditions }: HouseholdProfile) =>
  Boolean(conditions?.lowIncomeEligible);

/** 수급자·차상위에게만 해당하는 면제 항목. 다른 가구의 구간이 아니라 mayBeExempt로 다룬다. */
export const isWelfareExemption = (label: string) => /수급|차상위/.test(label);

/** 모든 구간이 '기준 없음'이고 값도 없으면 요건이 없는 공고다. 수급자만 면제하는 이름이면 아니다. */
export function hasNoRequirement<Tier extends { label: string }>(
  tiers: Tier[],
  isBlank: (tier: Tier) => boolean,
) {
  return (
    tiers.length > 0 &&
    tiers.every(
      (tier) =>
        tier.label.startsWith('기준 없음') && !isWelfareExemption(tier.label) && isBlank(tier),
    )
  );
}
