import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingAssessment } from '@/entities/housing-notices/model/housingNotice';

import { conditionSteps } from './conditionDraft.ts';
import { conditionStepOf } from './conditionStepOf.ts';

/** 이 가구의 조건 입력 화면에 나오지 않는 질문은 `missing`에서 뺀다. 결과는 바꾸지 않는다. */
export function keepAskableConditions(
  assessment: HousingAssessment,
  profile: HouseholdProfile,
): HousingAssessment {
  const steps = conditionSteps(profile);
  return {
    ...assessment,
    items: assessment.items.map((item) => {
      const step = item.missing && conditionStepOf(item.missing);
      return step !== undefined && steps.includes(step) ? item : { ...item, missing: undefined };
    }),
  };
}
