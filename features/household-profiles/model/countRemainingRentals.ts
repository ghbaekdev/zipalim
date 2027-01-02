import 'server-only';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { assessRentalNotices } from '@/entities/housing-notices/lib/assessRentalNotices';
import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import { type ConditionDraft, mergeConditionProfile } from '../lib/conditionDraft';

/**
 * 적용한 조건에 초안을 얹었을 때 어려움이 아닌 임대 공고 수. '내 조건'을 켠 `/housing`의 건수와 같다.
 * 답이 없거나 세지 못하면 null이다. 조건 저장을 막지 않도록 예외를 던지지 않는다.
 */
export async function countRemainingRentals(
  applied: HouseholdProfile | null,
  draft: ConditionDraft | null,
): Promise<number | null> {
  const patch = draft?.patch ?? {};
  if (!applied && !Object.keys(patch).length) return null;
  try {
    const [catalog, details] = await Promise.all([
      getMyhomeCatalog(),
      getHousingDetails().catch(() => []),
    ]);
    if (!catalog) return null;
    const { profile } = mergeConditionProfile(applied, patch);
    return assessRentalNotices(catalog.notices, details, profile, Date.now()).filter(
      ({ assessment }) => assessment?.status !== AssessmentStatus.INELIGIBLE,
    ).length;
  } catch {
    return null;
  }
}
