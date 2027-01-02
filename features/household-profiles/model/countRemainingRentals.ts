import 'server-only';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { assessRentalNotices } from '@/entities/housing-notices/lib/assessRentalNotices';
import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import { withinTime } from '@/shared/lib/withinTime';

import { type ConditionDraft, mergeConditionProfile } from '../lib/conditionDraft';

/** 이보다 늦으면 건수 없이 다음 질문으로 넘어간다. */
const COUNT_LIMIT_MS = 1_500;

/**
 * 적용한 조건에 초안을 얹었을 때 어려움이 아닌 임대 공고 수. '내 조건'을 켠 `/housing`의 건수와 같다.
 * 답이 없거나, 적용한 조건을 읽지 못했거나(undefined), 제때 세지 못하면 null이다. 조건 저장을 막지 않도록 예외를 던지지 않는다.
 */
export async function countRemainingRentals(
  applied: HouseholdProfile | null | undefined,
  draft: ConditionDraft | null,
): Promise<number | null> {
  const patch = draft?.patch ?? {};
  if (applied === undefined) return null;
  if (!applied && !Object.keys(patch).length) return null;
  try {
    const notices = await withinTime(
      Promise.all([getMyhomeCatalog(), getHousingDetails().catch(() => [])]),
      COUNT_LIMIT_MS,
    );
    if (!notices) return null;
    const [catalog, details] = notices;
    if (!catalog) return null;
    const { profile } = mergeConditionProfile(applied, patch);
    return assessRentalNotices(catalog.notices, details, profile, Date.now()).filter(
      ({ assessment }) => assessment?.status !== AssessmentStatus.INELIGIBLE,
    ).length;
  } catch {
    return null;
  }
}
