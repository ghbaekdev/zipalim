import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingBriefRow } from '@/entities/housing-notices/api/getHousingBriefs';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { SaleSnapshot } from '@/entities/sale-notices/model/types';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { isNewlywedNotice } from '../../../entities/housing-notices/lib/isNewlywedNotice.ts';
import { isRentalListTarget } from '../../../entities/housing-notices/lib/isRentalListTarget.ts';
import { matchNoticeRegions } from '../../../entities/housing-notices/lib/matchNoticeRegions.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { HousingTarget } from '../../../entities/housing-notices/model/housingDetail.ts';
import { listSales } from '../../../entities/sale-notices/lib/listSales.ts';
import { saleItemKey } from '../../../entities/sale-notices/lib/saleSaveKey.ts';
import { SaleStatus } from '../../../entities/sale-notices/model/types.ts';
import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HomeHighlight, HomeHighlightGroup } from '../model/types';
import {
  HIGHLIGHT_DAYS,
  HIGHLIGHT_LIMIT,
  HighlightKind,
  HighlightSection,
} from '../model/types.ts';

type Input = {
  /** 못 불러왔으면 null */
  catalog: MyhomeCatalogItem[] | null;
  facts: HousingDetailRow[];
  /** 정리된 상세가 있는 공고. 청약홈 공고의 주소만 바꾼다. 없으면 청약홈 화면을 연다. */
  briefs?: HousingBriefRow[];
  /** 청약홈 공고를 불러오지 못했으면 null */
  snapshot: SaleSnapshot | null;
  household: HouseholdProfile | null;
  now: number;
};

/** 섹션을 정하기 전의 공고 한 건 */
type Candidate = {
  notice: Omit<HomeHighlight, 'date' | 'days' | 'desiredRegion'>;
  regions: string[];
  upcoming: boolean;
  opensOn: string | null;
  closesOn: string | null;
  announceDate: string | null;
  isNew: boolean;
};

const NEWLYWED_LABEL = '신혼부부 대상';
const newlywedTargets: HousingTarget[] = [
  HousingTarget.NEWLYWED,
  HousingTarget.ENGAGED,
  HousingTarget.NEWBORN,
];
const sectionOrder = [HighlightSection.CLOSING, HighlightSection.OPENING, HighlightSection.NEW];

const toDate = (time: number | null) => (time === null ? null : koreanToday(time));

/**
 * 첫 화면에 올릴 임대·분양 공고를 마감 임박, 곧 접수 시작, 새 공고로 나눈다.
 * 한 공고는 먼저 맞는 섹션 한 곳에만 넣고, 빈 섹션은 돌려주지 않는다.
 */
export function pickHomeHighlights(input: Input): HomeHighlightGroup[] {
  const { household, now } = input;
  const today = koreanToday(now);
  const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS);

  const groups = new Map<HighlightSection, HomeHighlight[]>();
  for (const candidate of [...rentals(input), ...sales(input)]) {
    const placed = place(candidate, daysUntil);
    if (!placed) continue;
    const item = {
      ...candidate.notice,
      date: placed.date,
      days: daysUntil(placed.date),
      desiredRegion:
        household !== null &&
        matchNoticeRegions(household.desired_regions, candidate.regions).matched.length > 0,
    };
    groups.set(placed.section, [...(groups.get(placed.section) ?? []), item]);
  }

  return sectionOrder.flatMap((section) => {
    const items = groups.get(section);
    if (!items) return [];
    const direction = section === HighlightSection.NEW ? -1 : 1;
    items.sort(
      (a, b) =>
        direction * a.date.localeCompare(b.date) ||
        Number(b.newlywed !== null) - Number(a.newlywed !== null) ||
        a.title.localeCompare(b.title, 'ko'),
    );
    return [{ section, items: items.slice(0, HIGHLIGHT_LIMIT), total: items.length }];
  });
}

function place(
  { upcoming, opensOn, closesOn, announceDate, isNew }: Candidate,
  daysUntil: (date: string) => number,
) {
  const soon = (date: string | null, from: number): date is string =>
    date !== null && daysUntil(date) >= from && daysUntil(date) <= HIGHLIGHT_DAYS;
  // 시작일을 몰라도 마감일이 가까우면 마감 임박으로 본다.
  if (!upcoming && soon(closesOn, 0)) return { section: HighlightSection.CLOSING, date: closesOn };
  // 접수 시각이 정해진 공고는 시작하는 날에도 아직 접수 예정이다.
  if (upcoming && soon(opensOn, 0)) return { section: HighlightSection.OPENING, date: opensOn };
  return isNew && announceDate ? { section: HighlightSection.NEW, date: announceDate } : null;
}

function rentals({ catalog, facts: detailRows, now }: Input): Candidate[] {
  const rows = new Map(detailRows.map((row) => [row.notice_slug, row]));
  return (catalog ?? []).flatMap((notice) => {
    const facts = currentHousingDetail(notice, rows.get(notice.slug))?.facts;
    if (!isRentalListTarget(notice, facts, now)) return [];
    const summary = toHousingNoticeSummary(notice, facts, now);
    const forNewlyweds =
      isNewlywedNotice(notice.title) ||
      summary.targetGroups.some((target) => newlywedTargets.includes(target));
    return [
      {
        notice: {
          key: notice.slug,
          href: `/housing/${notice.slug}`,
          title: notice.title,
          kind: HighlightKind.RENT,
          typeLabel: notice.supplyType,
          supplier: notice.supplier,
          location: formatHousingLocations(summary.regions).summary,
          newlywed: forNewlyweds ? NEWLYWED_LABEL : null,
        },
        regions: summary.regions,
        upcoming: summary.applicationStatus === ApplicationStatus.UPCOMING,
        opensOn: toDate(summary.opensAt),
        closesOn: toDate(summary.closesAt),
        announceDate: summary.announceDate,
        isNew: summary.isNew,
      },
    ];
  });
}

function sales({ catalog, briefs, snapshot, household, now }: Input): Candidate[] {
  return listSales({ snapshot, catalog: catalog ?? [], briefs, household, now })
    .filter(({ status }) => status !== SaleStatus.CLOSED)
    .map((sale) => ({
      notice: {
        key: saleItemKey(sale.source),
        href: sale.href,
        title: sale.title,
        kind: HighlightKind.SALE,
        typeLabel: sale.kind,
        supplier: null,
        location: sale.location,
        newlywed: sale.hasNewlywedUnits ? (sale.newlywed ?? NEWLYWED_LABEL) : null,
      },
      regions: sale.regions,
      upcoming: sale.status === SaleStatus.UPCOMING,
      opensOn: sale.opensOn,
      closesOn: sale.closesOn,
      announceDate: sale.announceDate,
      isNew: sale.isNew,
    }));
}
