import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingMatchBriefRow } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { housingApplicationStatus } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { viewerMatch } from './viewerMatch.ts';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  briefs: HousingMatchBriefRow[];
  /** 저장하거나 입력한 조건이 없으면 null */
  household: HouseholdProfile | null;
  now: number;
};

/**
 * 접수 중·예정 공고의 상세 주소 → 상세 머리와 같은 조건 결과.
 * 정리한 상세가 없거나 끝난 공고, 취소된 공고는 상세처럼 비교하지 않는다.
 */
export function noticeMatches({
  catalog,
  facts,
  briefs,
  household,
  now,
}: Input): ReadonlyMap<string, NoticeMatch> {
  if (!household) return new Map();
  const factRows = new Map(facts.map((row) => [row.notice_slug, row]));
  const briefRows = new Map(briefs.map((row) => [row.notice_slug, row]));
  return new Map(
    catalog.flatMap((notice): [string, NoticeMatch][] => {
      const detail = currentHousingDetail(notice, factRows.get(notice.slug));
      if (!detail || notice.pdfStatus === MyhomePdfStatus.CANCELLED) return [];
      const status = housingApplicationStatus(notice, detail.facts, now);
      const upcoming = status === ApplicationStatus.UPCOMING;
      if (!upcoming && status !== ApplicationStatus.OPEN) return [];
      const brief = currentHousingDetail(notice, briefRows.get(notice.slug));
      const match = viewerMatch(
        {
          notice,
          facts: detail.facts,
          tracks: brief?.supplyTracks ?? [],
          now,
          upcoming,
          hasSelfChecks: brief?.hasSelfChecks ?? false,
        },
        household,
      );
      return [[`/housing/${notice.slug}`, match]];
    }),
  );
}
