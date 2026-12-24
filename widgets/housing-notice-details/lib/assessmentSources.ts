import type { HousingDetail, HousingSource } from '@/entities/housing-notices/model/housingDetail';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import { AssessmentKey } from '../../../entities/housing-notices/model/housingNotice.ts';

const moneyKeys: readonly AssessmentKey[] = [
  AssessmentKey.INCOME,
  AssessmentKey.TOTAL_ASSETS,
  AssessmentKey.CAR,
];

/** 항목마다 기준을 확인할 원문 위치. 소득·자산 섹션이 없으면 신청 자격 섹션을 쓴다. */
export function assessmentSources(
  sections: Pick<HousingDetail['sections'][number], 'id' | 'source'>[],
): Partial<Record<AssessmentKey, HousingSource>> {
  const sourceOf = (id: HousingSectionId) => sections.find((section) => section.id === id)?.source;
  const eligibility = sourceOf(HousingSectionId.ELIGIBILITY);
  const incomeAssets = sourceOf(HousingSectionId.INCOME_ASSETS) ?? eligibility;
  return Object.fromEntries(
    Object.values(AssessmentKey).flatMap((key) => {
      const source = moneyKeys.includes(key) ? incomeAssets : eligibility;
      return source ? [[key, source]] : [];
    }),
  );
}
