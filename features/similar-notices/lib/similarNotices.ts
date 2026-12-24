import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { MyhomeKind } from '@/entities/housing-notices/model/types';

import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { HousingTarget } from '../../../entities/housing-notices/model/housingDetail.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { SimilarNotice } from '../model/similarNotice';
import { currentHomes } from './currentHomes.ts';
import { isOpenNotice } from './isOpenNotice.ts';
import { toSimilarNotice } from './toSimilarNotice.ts';

const MAX_NOTICES = 3;
/** 시·도가 아니라서 같아도 같은 지역이라고 할 수 없다. */
const NATIONWIDE = '전국';

type Input = {
  current: {
    slug: string;
    kind: MyhomeKind;
    /** '시도|시군구' 또는 '시도' (`toHousingNoticeSummary`의 regions) */
    regions: string[];
    targets: HousingTarget[];
  };
  catalog: MyhomeCatalogItem[];
  details: HousingDetailRow[];
  /** 금액을 읽을 공고별 집 */
  locations: HousingLocationRow[];
  /** 저장한 조건이 없으면 null */
  profile: HouseholdProfile | null;
  /** 부부에게 권하면 미혼만 신청하는 공고를 뺀다. */
  forCouple: boolean;
  now: number;
};

/** 대상이나 지역이 겹치는 접수 중·예정 공고. 대상 → 시군구 → 시도 → 임대·분양 → 이른 마감 순 */
export function similarNotices({
  current,
  catalog,
  details,
  locations,
  profile,
  forCouple,
  now,
}: Input): SimilarNotice[] {
  const rows = new Map(details.map((row) => [row.notice_slug, row]));
  const provinces = current.regions.map(provinceOf).filter((name) => name && name !== NATIONWIDE);
  const candidates = catalog.flatMap((notice) => {
    const facts = currentHousingDetail(notice, rows.get(notice.slug))?.facts;
    if (notice.slug === current.slug || !isOpenNotice(notice, facts, now)) return [];
    if (forCouple && facts?.marriage?.unmarriedRequired) return [];
    if (profile) {
      const asOf = notice.announceDate ?? koreanToday(now);
      const { status } = assessHousingNotice(facts, profile, asOf, notice.regions);
      if (status === AssessmentStatus.INELIGIBLE) return [];
    }
    const { targetGroups, regions, kind, closesAt } = toHousingNoticeSummary(notice, facts, now);
    const sameTarget = targetGroups.some(
      (target) => target !== HousingTarget.OTHER && current.targets.includes(target),
    );
    const sameProvince = regions.some((region) => provinces.includes(provinceOf(region)));
    if (!sameTarget && !sameProvince) return [];
    const sameDistrict = regions.some(
      (region) => region.includes('|') && current.regions.includes(region),
    );
    return [
      {
        notice,
        facts,
        matches: [sameTarget, sameDistrict, sameProvince, kind === current.kind],
        closesAt: closesAt ?? Infinity,
      },
    ];
  });
  return candidates
    .sort((a, b) => {
      const index = a.matches.findIndex((match, order) => match !== b.matches[order]);
      if (index >= 0) return a.matches[index] ? -1 : 1;
      return a.closesAt === b.closesAt ? 0 : a.closesAt - b.closesAt;
    })
    .slice(0, MAX_NOTICES)
    .map(({ notice, facts }) =>
      toSimilarNotice(notice, facts, currentHomes(notice, locations), now),
    );
}

function provinceOf(region: string) {
  return region.split('|')[0];
}
