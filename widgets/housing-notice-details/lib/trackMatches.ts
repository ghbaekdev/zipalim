import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingFacts, SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

import { assessSupplyTracks } from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import { openSelfChecks } from '../../../entities/housing-notices/lib/trackRequirements.ts';
import { keepAskableConditions } from '../../../features/household-profiles/lib/keepAskableConditions.ts';
import { homeUnit } from './noticeFigures.ts';
import type { TrackMatch } from './trackTexts';
import { trackChecks } from './trackTexts.ts';
import { trackUnitTexts } from './trackUnits.ts';

type Input = {
  facts: HousingFacts;
  tracks: SupplyTrack[];
  profile: HouseholdProfile;
  asOf: string;
  now: number;
  /** 정정 중인 공고의 접수일은 옛 값일 수 있어 false다. 날짜를 빼고 끝났는지도 따지지 않는다. */
  hasReliableDates: boolean;
  /** 출생 자녀가 있으면 소득 기준을 올리는 공고인지 */
  raisesIncome?: boolean;
};

/** 내 조건 카드에 보여줄 공급 유형마다의 결과 */
export function trackMatches({
  facts,
  tracks,
  profile,
  asOf,
  now,
  hasReliableDates,
  raisesIncome,
}: Input): TrackMatch[] {
  const shown = hasReliableDates
    ? tracks
    : tracks.map((track) => ({ ...track, opensAt: null, closesAt: null }));
  const units = trackUnitTexts(shown, facts.recruitUnits, homeUnit(facts.tenure));
  const known = hasReliableDates ? now : null;
  return assessSupplyTracks(facts, shown, profile, asOf, known, raisesIncome).map((result) => {
    const { track, items } = result;
    return {
      ...keepAskableConditions(result, profile),
      checks: trackChecks(track, openSelfChecks(track, items, profile, asOf), facts, shown),
      units: units[shown.indexOf(track)],
    };
  });
}
