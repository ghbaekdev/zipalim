import type { MapGroup, MapNoticeDetails } from '@/features/housing-map/model/types';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { HousingMatchBriefRow } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { AssetClass, labelClasses } from '../../../entities/housing-notices/lib/assetClass.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { housingApplicationStatus } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { HOUSING_DETAIL_SCHEMA } from '../../../entities/housing-notices/model/housingDetail.ts';
import { isHomeFinderTarget } from '../../../features/home-finder/lib/isHomeFinderTarget.ts';
import {
  finderPlan,
  groupFigures,
  hasYouthIncome,
  mySupplyGroup,
} from '../../../features/home-finder/lib/supplyGroups.ts';
import { toFinderHomes } from '../../../features/home-finder/lib/toFinderHomes.ts';
import { priceBasis } from '../../../features/home-finder/model/homeFinder.ts';
import { noticeFigures } from './noticeFigures.ts';
import { rentNote } from './rentNote.ts';
import { assessedOn } from './viewerMatch.ts';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  briefs: HousingMatchBriefRow[];
  locations: HousingLocationRow[];
  /** 저장하거나 입력한 조건이 없으면 null */
  household: HouseholdProfile | null;
  now: number;
};

/** 끝나지 않은 공고의 상세 주소 → 상세와 같은 대표 숫자와, 지도에서 먼저 보여줄 단지 묶음 */
export function noticeMapDetails({
  catalog,
  facts,
  briefs,
  locations,
  household,
  now,
}: Input): ReadonlyMap<string, MapNoticeDetails> {
  const factRows = new Map(facts.map((row) => [row.notice_slug, row]));
  const briefRows = new Map(briefs.map((row) => [row.notice_slug, row]));
  const locationRows = new Map(locations.map((row) => [row.notice_slug, row]));
  return new Map(
    catalog.flatMap((notice): [string, MapNoticeDetails][] => {
      const row = currentHousingDetail(notice, factRows.get(notice.slug));
      if (!row || housingApplicationStatus(notice, row.facts, now) === ApplicationStatus.CLOSED) {
        return [];
      }
      const located = currentHousingDetail(notice, locationRows.get(notice.slug));
      const homes = (located?.schema_version === HOUSING_DETAIL_SCHEMA && located.locations) || [];
      const places = mergeTieredUnits(homes);
      const brief = currentHousingDetail(notice, briefRows.get(notice.slug));
      const details = {
        // 지도는 단지를 보여주므로 모집을 유형으로 나누지 않는다.
        figures: noticeFigures(row.facts, places, undefined, [], brief),
        group: isHomeFinderTarget({ facts: row.facts, locations: homes })
          ? firstGroup(row.facts, places, household, assessedOn(notice, now))
          : null,
        rentNote: rentNote(row.facts, homes, brief?.depositOptions ?? []),
      };
      return [[`/housing/${notice.slug}`, details]];
    }),
  );
}

/** 조건으로 정한 내 유형. 조건이 없으면 신혼부부 집. 정할 수 없으면 null */
function firstGroup(
  facts: HousingFacts,
  places: NoticePlace[],
  household: HouseholdProfile | null,
  asOf: string,
): MapGroup | null {
  const basis = priceBasis(facts.tenure);
  const plan = finderPlan(
    toFinderHomes(places, []),
    facts.targetGroups,
    basis,
    hasYouthIncome(household, asOf, facts),
  );
  const group = household
    ? mySupplyGroup(plan, household, asOf, facts)
    : plan.groups.find(({ label }) => labelClasses(label).includes(AssetClass.NEWLYWED));
  if (!group) return null;
  const own = places.flatMap(({ units }, index) =>
    units.some(({ supplyType }) => group.types.includes(supplyType)) ? [index] : [],
  );
  // 모든 단지에 있는 유형이면 단지를 나눌 것이 없지만, 금액은 그 유형의 것을 보여준다.
  return {
    label: group.label,
    types: group.types,
    places: own,
    figures: groupFigures(group, plan.homes, basis),
  };
}
