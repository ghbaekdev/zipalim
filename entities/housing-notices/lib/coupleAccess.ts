import type { HouseholdProfile } from '../../household-profiles/model/types';
import { MarriageStatus } from '../../household-profiles/model/types.ts';
import type { HousingFacts } from '../model/housingDetail';

/** 미혼만 신청하는 공고를 보는 사람에게 할 일 */
export const CoupleAccess = {
  /** 기혼: 신청할 수 없다고 알리고 다른 공고를 권한다. */
  BLOCKED: 'blocked',
  /** 예비부부: 공고일 현재 미혼일 수 있어 단정하지 않는다. */
  ENGAGED: 'engaged',
  /** 조건 없음: 한 줄로만 알린다. */
  NOTE: 'note',
} as const;
export type CoupleAccess = (typeof CoupleAccess)[keyof typeof CoupleAccess];

/** 미혼만 신청하는 것이 확실한 공고에서만 값이 있다. */
export function coupleAccess(
  facts: Pick<HousingFacts, 'marriage'> | undefined,
  profile: Pick<HouseholdProfile, 'marriage_status'> | null,
): CoupleAccess | null {
  if (facts?.marriage?.unmarriedRequired !== true) return null;
  if (!profile) return CoupleAccess.NOTE;
  switch (profile.marriage_status) {
    case MarriageStatus.MARRIED:
      return CoupleAccess.BLOCKED;
    case MarriageStatus.PROSPECTIVE:
      return CoupleAccess.ENGAGED;
    default:
      return null;
  }
}
