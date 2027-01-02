import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingBriefRow } from '@/entities/housing-notices/api/getHousingBriefs';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { NoticeDigest } from '@/entities/housing-notices/model/noticeDigest';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';
import type { SaleSnapshot } from '@/entities/sale-notices/model/types';

import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { formatManwon } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { isCapitalArea } from '../../../entities/housing-notices/lib/isHousingDetailTarget.ts';
import { dateCountdown } from '../../../entities/housing-notices/lib/noticeCountdown.ts';
import { noticePrices } from '../../../entities/housing-notices/lib/noticePrices.ts';
import { isRollingNotice } from '../../../entities/housing-notices/lib/noticeState.ts';
import { shortNoticeTitle } from '../../../entities/housing-notices/lib/shortNoticeTitle.ts';
import { supplyTypeLabel } from '../../../entities/housing-notices/lib/supplyTypeLabel.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { applyhomeLinks } from '../../../entities/sale-notices/lib/applyhomeLinks.ts';
import { listSales } from '../../../entities/sale-notices/lib/listSales.ts';
import { saleKindLabel } from '../../../entities/sale-notices/lib/saleKindLabel.ts';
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
  /** `noticeDigests`의 결과. 화면에 그리지 않으면 비운다. */
  digests?: ReadonlyMap<string, NoticeDigest>;
  savedSlugs: string[];
  /** 지도 화면에 있는 공고 키 → 지도 주소 */
  mapHrefs: ReadonlyMap<string, string>;
  now: number;
  /** 정리하지 않고 끝난 지방 임대도 남긴다. 저장한 공고의 알림에 쓴다. */
  everyClosed?: boolean;
};

const MANWON = 10_000;

const applicationStatus: Record<SaleStatus, ApplicationStatus> = {
  [SaleStatus.OPEN]: ApplicationStatus.OPEN,
  [SaleStatus.UPCOMING]: ApplicationStatus.UPCOMING,
  [SaleStatus.CLOSED]: ApplicationStatus.CLOSED,
  [SaleStatus.UNKNOWN]: ApplicationStatus.UNKNOWN,
};

const toDate = (time: number | null) => (time === null ? null : koreanToday(time));

/**
 * 임대·분양 공고를 달력에 올릴 공고 목록으로 만든다.
 * 접수가 끝난 공고도 기한 없이 남긴다. 접수 시작일과 마감일을 둘 다 모르는 공고와, 정리하지 않고 끝난
 * 지방 임대는 뺀다.
 * 조건 일치와 저장 여부는 지도와 같은 식을 쓴다.
 */
export function toCalendarNotices(input: Input): CalendarNotice[] {
  const { catalog, household, now, mapHrefs } = input;
  const factRows = new Map(input.facts.map((row) => [row.notice_slug, row]));
  const saved = new Set(input.savedSlugs);
  const matchOf = (href: string, closed: boolean) =>
    closed ? null : (input.matches?.get(href) ?? null);
  const today = koreanToday(now);
  /** 화면에 적는 상태·남은 날·금액. 정리한 상세가 있으면 그 값을 쓴다. */
  const shown = (
    href: string,
    status: ApplicationStatus,
    dates: { opensOn: string | null; closesOn: string | null },
    /** 끝나지 않았다면 마감일 없는 선착순인지 */
    rollable: boolean,
  ) => {
    // 게시 기한까지 지난 선착순은 상세도 끝난 공고로 본다.
    const rolling = rollable && status !== ApplicationStatus.CLOSED;
    const digest = status === ApplicationStatus.CLOSED ? undefined : input.digests?.get(href);
    const started = dates.opensOn !== null && dates.opensOn <= today;
    const ongoing = digest !== undefined && dates.closesOn === null && started;
    return {
      status:
        digest?.statusText ??
        (status !== ApplicationStatus.CLOSED && started && (rolling || ongoing)
          ? ApplicationStatus.OPEN
          : status),
      closed: status === ApplicationStatus.CLOSED,
      countdown: digest ? digest.countdown : dateCountdown(status, dates, today),
      prices: digest?.prices ?? [],
      rolling,
      ongoing,
      trackStarts: digest?.trackStarts ?? [],
    };
  };
  const isRolling = (notice: MyhomeCatalogItem) => {
    const row = currentHousingDetail(notice, factRows.get(notice.slug));
    return isRollingNotice(
      notice,
      row && { facts: row.facts, mentionsRolling: row.mentionsRolling ?? false },
    );
  };
  const catalogBySlug = new Map(catalog.map((notice) => [notice.slug, notice]));
  const snapshotNotices = input.snapshot?.notices ?? [];
  const links = applyhomeLinks(snapshotNotices, catalog);
  const applyhomeById = new Map(snapshotNotices.map((notice) => [notice.id, notice]));

  const rentals = catalog.flatMap((notice): CalendarNotice[] => {
    if (
      notice.kind !== MyhomeKind.RENT ||
      notice.duplicateOf ||
      notice.pdfStatus === MyhomePdfStatus.CANCELLED
    ) {
      return [];
    }
    const facts = currentHousingDetail(notice, factRows.get(notice.slug))?.facts;
    const summary = toHousingNoticeSummary(notice, facts, now);
    if (summary.opensAt === null && summary.closesAt === null) return [];
    const closed = summary.applicationStatus === ApplicationStatus.CLOSED;
    // 지방 임대를 정리하기 전에 끝난 공고 수백 건은 열어도 내용이 없어 뺀다.
    if (closed && !facts && !input.everyClosed && !isCapitalArea(notice)) return [];
    const assessment =
      household &&
      assessHousingNotice(
        facts,
        household,
        notice.announceDate ?? koreanToday(now),
        notice.regions,
      );
    const href = `/housing/${notice.slug}`;
    const dates = { opensOn: toDate(summary.opensAt), closesOn: toDate(summary.closesAt) };
    return [
      {
        key: notice.slug,
        href,
        kind: MyhomeKind.RENT,
        title: notice.title,
        name: shortNoticeTitle(notice.title),
        typeLabel: supplyTypeLabel(notice.supplyType) || null,
        location: formatHousingLocations(summary.regions).summary,
        regions: summary.regions,
        ...dates,
        ...shown(href, summary.applicationStatus, dates, isRolling(notice)),
        // 임대 목록과 같이 부적합만 뺀다.
        matchesConditions:
          Boolean(assessment) && assessment?.status !== AssessmentStatus.INELIGIBLE,
        match: matchOf(href, closed),
        regionLabel: null,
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
    const closed = item.status === SaleStatus.CLOSED;
    const match = matchOf(item.href, closed);
    const shared = {
      href: item.href,
      kind: MyhomeKind.SALE,
      title: item.title,
      name: shortNoticeTitle(item.title),
      typeLabel: saleKindLabel(item.kind),
      location: item.location,
      regions: item.regions,
      opensOn: item.opensOn,
      closesOn: item.closesOn,
      matchesConditions: item.marks.length > 0,
      match,
      regionLabel: !match && !closed && item.marks.length ? `${item.marks.join(' · ')} 공고` : null,
    };
    if ('applyhomeId' in item.source) {
      const notice = applyhomeById.get(item.source.applyhomeId);
      if (!notice) return [];
      const key = saleSaveKey(notice.id);
      const values = shown(item.href, applicationStatus[item.status], item, false);
      const isSaved = savedSaleKeys(notice.id, links).some((saveKey) => saved.has(saveKey));
      return [
        {
          ...shared,
          ...values,
          status: item.nextOpening ?? values.status,
          prices:
            values.prices.length || item.minPriceManwon === null || closed
              ? values.prices
              : noticePrices(
                  HousingTenure.SALE,
                  { salePriceMinKrw: item.minPriceManwon * MANWON },
                  [],
                  formatManwon,
                ),
          key,
          saved: isSaved,
          mapHref: mapHrefs.get(key) ?? null,
          stages: isSaved ? saleStages(notice) : [],
        },
      ];
    }
    const { catalogSlug } = item.source;
    const notice = catalogBySlug.get(catalogSlug);
    if (!notice) return [];
    return [
      {
        ...shared,
        ...shown(item.href, applicationStatus[item.status], item, isRolling(notice)),
        key: catalogSlug,
        saved: saved.has(catalogSlug),
        mapHref: mapHrefs.get(catalogSlug) ?? null,
        stages: [],
      },
    ];
  });

  return [...rentals, ...sales];
}
