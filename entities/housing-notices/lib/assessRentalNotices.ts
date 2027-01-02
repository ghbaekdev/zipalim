import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HousingNoticeSummary } from '../model/housingNotice';
import { assessHousingNotice } from './assessHousingNotice.ts';
import { listRentalNotices } from './listRentalNotices.ts';

type ListArguments = Parameters<typeof listRentalNotices>;

/** 임대 목록의 공고에 내 조건과 비교한 결과를 붙인다. 조건이 없으면 비교하지 않는다. */
export function assessRentalNotices(
  notices: ListArguments[0],
  details: ListArguments[1],
  household: HouseholdProfile | null | undefined,
  now: number,
): HousingNoticeSummary[] {
  return listRentalNotices(notices, details, now).map(({ notice, facts, summary }) => ({
    ...summary,
    assessment: household
      ? assessHousingNotice(
          facts,
          household,
          notice.announceDate ?? koreanToday(now),
          notice.regions,
        )
      : undefined,
  }));
}
