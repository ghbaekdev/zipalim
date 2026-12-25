import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingBriefRow } from '@/entities/housing-notices/api/getHousingBriefs';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';
import type { SaleSnapshot } from '@/entities/sale-notices/model/types';

import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { isCapitalArea } from '../../../entities/housing-notices/lib/isHousingDetailTarget.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { applyhomeLinks } from '../../../entities/sale-notices/lib/applyhomeLinks.ts';
import { listSales } from '../../../entities/sale-notices/lib/listSales.ts';
import { saleSaveKey, savedSaleKeys } from '../../../entities/sale-notices/lib/saleSaveKey.ts';
import { SaleStatus } from '../../../entities/sale-notices/model/types.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { CalendarNotice } from '../model/types';
import { saleStages } from './saleStages.ts';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  /** 정리된 상세가 있는 공고. 청약홈 공고의 주소만 바꾼다. 없으면 청약홈 화면을 연다. */
  briefs?: HousingBriefRow[];
  /** 청약홈 공고를 불러오지 못했으면 null */
  snapshot: SaleSnapshot | null;
  household: HouseholdProfile | null;
  /** `noticeMatches`의 결과. 조건이 없거나 비교하지 않는 화면이면 비운다. */
  matches?: ReadonlyMap<string, NoticeMatch>;
  savedSlugs: string[];
  /** 지도 화면에 있는 공고 키 → 지도 주소 */
  mapHrefs: ReadonlyMap<string, string>;
  now: number;
  /** 수도권 밖 임대도 남긴다. 저장한 공고의 알림에 쓴다. */
  everyRegion?: boolean;
};

const toDate = (time: number | null) => (time === null ? null : koreanToday(time));

/**
 * 임대·분양 공고를 달력에 올릴 공고 목록으로 만든다.
 * 접수가 끝난 공고도 기한 없이 남기고, 접수 시작일과 마감일을 둘 다 모르는 공고만 뺀다.
 * 조건 일치와 저장 여부는 지도와 같은 식을 쓴다.
 */
export function toCalendarNotices(input: Input): CalendarNotice[] {
  const { catalog, household, now, mapHrefs } = input;
  const factRows = new Map(input.facts.map((row) => [row.notice_slug, row]));
  const saved = new Set(input.savedSlugs);
  const matchOf = (href: string, closed: boolean) =>
    closed ? null : (input.matches?.get(href) ?? null);
  const snapshotNotices = input.snapshot?.notices ?? [];
  const links = applyhomeLinks(snapshotNotices, catalog);
  const applyhomeById = new Map(snapshotNotices.map((notice) => [notice.id, notice]));

  const rentals = catalog.flatMap((notice): CalendarNotice[] => {
    // 수도권 임대는 접수 상태와 상관없이 올린다.
    if (
      notice.kind !== MyhomeKind.RENT ||
      (!input.everyRegion && !isCapitalArea(notice)) ||
      notice.duplicateOf ||
      notice.pdfStatus === MyhomePdfStatus.CANCELLED
    ) {
      return [];
    }
    const facts = currentHousingDetail(notice, factRows.get(notice.slug))?.facts;
    const summary = toHousingNoticeSummary(notice, facts, now);
    if (summary.opensAt === null && summary.closesAt === null) return [];
    const assessment =
      household &&
      assessHousingNotice(
        facts,
        household,
        notice.announceDate ?? koreanToday(now),
        notice.regions,
      );
    const href = `/housing/${notice.slug}`;
    return [
      {
        key: notice.slug,
        href,
        kind: MyhomeKind.RENT,
        title: notice.title,
        typeLabel: notice.supplyType || null,
        location: formatHousingLocations(summary.regions).summary,
        regions: summary.regions,
        opensOn: toDate(summary.opensAt),
        closesOn: toDate(summary.closesAt),
        // 임대 목록과 같이 부적합만 뺀다.
        matchesConditions:
          Boolean(assessment) && assessment?.status !== AssessmentStatus.INELIGIBLE,
        match: matchOf(href, summary.applicationStatus === ApplicationStatus.CLOSED),
        saved: saved.has(notice.slug),
        mapHref: mapHrefs.get(notice.slug) ?? null,
        stages: [],
      },
    ];
  });

  const sales = listSales({
    snapshot: input.snapshot,
    catalog,
    briefs: input.briefs,
    household,
    now,
    closedDays: null,
  }).flatMap((item): CalendarNotice[] => {
    if (item.opensOn === null && item.closesOn === null) return [];
    const shared = {
      href: item.href,
      kind: MyhomeKind.SALE,
      title: item.title,
      typeLabel: item.kind,
      location: item.location,
      regions: item.regions,
      opensOn: item.opensOn,
      closesOn: item.closesOn,
      matchesConditions: item.marks.length > 0,
      match: matchOf(item.href, item.status === SaleStatus.CLOSED),
    };
    if ('applyhomeId' in item.source) {
      const notice = applyhomeById.get(item.source.applyhomeId);
      if (!notice) return [];
      const key = saleSaveKey(notice.id);
      const isSaved = savedSaleKeys(notice.id, links).some((saveKey) => saved.has(saveKey));
      return [
        {
          ...shared,
          key,
          saved: isSaved,
          mapHref: mapHrefs.get(key) ?? null,
          stages: isSaved ? saleStages(notice) : [],
        },
      ];
    }
    const { catalogSlug } = item.source;
    return [
      {
        ...shared,
        key: catalogSlug,
        saved: saved.has(catalogSlug),
        mapHref: mapHrefs.get(catalogSlug) ?? null,
        stages: [],
      },
    ];
  });

  return [...rentals, ...sales];
}
