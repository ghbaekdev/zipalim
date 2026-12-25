import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingFacts, SupplyTrack } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';

import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { CoupleAccess, coupleAccess } from '../../../entities/housing-notices/lib/coupleAccess.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import { keepAskableConditions } from '../../../features/household-profiles/lib/keepAskableConditions.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import { BLOCKED_HEADLINE, matchSummary } from './matchSummary.ts';
import { trackMatches } from './trackMatches.ts';
import { trackSummary } from './trackSummary.ts';
import type { TrackMatch } from './trackTexts';

export type ViewerMatchInput = {
  notice: MyhomeCatalogItem;
  /** 공고문을 정리한 상세가 없으면 undefined */
  facts: HousingFacts | undefined;
  tracks: SupplyTrack[];
  now: number;
};

/** 자격을 따지는 날. 공고일을 모르면 오늘 */
export const assessedOn = ({ announceDate }: MyhomeCatalogItem, now: number) =>
  announceDate ?? koreanToday(now);

/** 정정 중인 공고의 접수일은 옛 값일 수 있다. */
export const hasReliableDates = ({ pdfStatus }: MyhomeCatalogItem) =>
  pdfStatus !== MyhomePdfStatus.CORRECTION_PENDING;

export function assessForViewer(
  { notice, facts, now }: Omit<ViewerMatchInput, 'tracks'>,
  profile: HouseholdProfile,
) {
  return keepAskableConditions(
    assessHousingNotice(facts, profile, assessedOn(notice, now), notice.regions),
    profile,
  );
}

/** 공급 유형마다 비교한 결과. 유형이나 조건이 없으면 비어 있어 공고 전체로 비교한다. */
export function tracksForViewer(
  { notice, facts, tracks, now }: ViewerMatchInput,
  profile: HouseholdProfile | null,
): TrackMatch[] {
  if (!facts || !profile) return [];
  return trackMatches({
    facts,
    tracks,
    profile,
    asOf: assessedOn(notice, now),
    now,
    hasReliableDates: hasReliableDates(notice),
    raisesIncome: facts.raisesIncomeForBirths,
  });
}

type Options = {
  upcoming: boolean;
  /** 직접 확인할 조건이 있는지 */
  hasSelfChecks: boolean;
};

/** 내 조건과 비교한 결과 한 줄. 공급 유형이 있으면 유형마다의 결과가 공고 전체의 결과를 대신한다. */
export function viewerMatch(
  { upcoming, hasSelfChecks, ...input }: ViewerMatchInput & Options,
  profile: HouseholdProfile,
): NoticeMatch {
  if (coupleAccess(input.facts, profile) === CoupleAccess.BLOCKED)
    return { tone: MatchTone.BLOCKED, headline: BLOCKED_HEADLINE };
  const tracks = tracksForViewer(input, profile);
  const { tone, headline } = tracks.length
    ? trackSummary(tracks, { hasSelfChecks })
    : matchSummary(assessForViewer(input, profile), { upcoming, hasSelfChecks });
  return { tone, headline };
}
