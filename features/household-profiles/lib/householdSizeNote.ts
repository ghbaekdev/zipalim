import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { hasPartner } from '../../../entities/household-profiles/lib/hasPartner.ts';
import { MarriageStatus } from '../../../entities/household-profiles/model/types.ts';

/** 가구원 수 칸에 적은 글자. 폼이 받지 않는 값이면 null */
export function readHouseholdSize(text: string) {
  return /^\d+$/.test(text) ? Number(text) : null;
}

/** 부부가 가구원 수를 1명으로 적었을 때의 안내. 소득 비교가 이 값을 쓰지 않는다(`assessIncome`). */
export function householdSizeNote(
  status: HouseholdProfile['marriage_status'] | null | undefined,
  size: number | null,
) {
  if (size !== 1 || !hasPartner(status)) return null;
  const partner = status === MarriageStatus.PROSPECTIVE ? '결혼할 사람을' : '배우자를';
  return `${partner} 포함한 수인지 확인해 주세요. 1명으로 두면 소득 기준은 비교하지 않아요.`;
}
