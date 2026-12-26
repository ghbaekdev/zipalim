import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { isNewAnnouncement } from '../../../shared/lib/isNewAnnouncement.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingBriefRow } from '../../housing-notices/api/getHousingBriefs';
import { formatHousingLocations } from '../../housing-notices/lib/formatHousingLocations.ts';
import { isHousingDetailTarget } from '../../housing-notices/lib/isHousingDetailTarget.ts';
import { nextOpening } from '../../housing-notices/lib/noticePeriod.ts';
import { toHousingNoticeSummary } from '../../housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../housing-notices/model/applicationStatus.ts';
import type { MyhomeCatalogItem } from '../../housing-notices/model/myhomeCatalog';
import type { SaleListItem, SaleNotice, SaleSnapshot } from '../model/types';
import { SaleKind, SaleStatus } from '../model/types.ts';
import { applyhomeLinks } from './applyhomeLinks.ts';
import { formatMonthDay, hasNewlywedSupply, newlywedSupply } from './formatSale.ts';
import { latestCatalogSales } from './saleCorrections.ts';
import { saleNoticeTargets } from './saleNoticeHref.ts';
import { saleRegionMarks } from './saleRegionMarks.ts';
import { saleStatus } from './saleStatus.ts';

/** 경쟁률을 볼 수 있게 마감한 공고를 남겨 두는 기간 */
const CLOSED_DAYS = 60;

type Input = {
  /** 청약홈 공고를 불러오지 못했으면 null */
  snapshot: SaleSnapshot | null;
  catalog: MyhomeCatalogItem[];
  /** 정리된 상세가 있는 공고. 청약홈 공고의 주소와 가격·접수 상태를 상세에 맞춘다. 없으면 청약홈 화면을 연다. */
  briefs?: HousingBriefRow[];
  household: HouseholdProfile | null;
  now: number;
  /** 마감한 공고를 남겨 두는 날 수. null이면 기한 없이 남긴다. 기본은 목록 화면의 60일 */
  closedDays?: number | null;
};

const catalogStatus: Record<ApplicationStatus, SaleStatus> = {
  [ApplicationStatus.OPEN]: SaleStatus.OPEN,
  [ApplicationStatus.UPCOMING]: SaleStatus.UPCOMING,
  [ApplicationStatus.CLOSED]: SaleStatus.CLOSED,
  [ApplicationStatus.UNKNOWN]: SaleStatus.UNKNOWN,
};

const closedRecently = (closesOn: string, today: string, closedDays: number | null) =>
  closedDays === null || Date.parse(today) - Date.parse(closesOn) <= closedDays * DAY_MS;

/** 청약홈 공고와, 청약홈에 없는 카탈로그 분양 공고를 한 목록으로 만든다. */
export function listSales({
  snapshot,
  catalog,
  briefs = [],
  household,
  now,
  closedDays = CLOSED_DAYS,
}: Input): SaleListItem[] {
  const today = koreanToday(now);
  const sales = snapshot?.notices ?? [];
  // 청약홈 공고와 묶인 카탈로그 공고는 청약홈 공고로만 보여준다.
  const linked = applyhomeLinks(sales, catalog);
  const targetOf = saleNoticeTargets(catalog, briefs, today);
  return [
    ...sales
      .filter(({ application }) => closedRecently(application.endsOn, today, closedDays))
      .map((notice) => fromApplyhome(notice, today, now, targetOf(notice))),
    ...[...latestCatalogSales(catalog.filter(({ slug }) => !linked.has(slug))).values()].flatMap(
      (notice) => fromCatalog(notice, now, today, closedDays),
    ),
  ].map((item) => ({
    ...item,
    isNew: item.status !== SaleStatus.CLOSED && isNewAnnouncement(item.announceDate, today),
    marks: saleRegionMarks(household, item.regions),
  }));
}

type UnmarkedItem = Omit<SaleListItem, 'isNew' | 'marks'>;

function fromApplyhome(
  notice: SaleNotice,
  today: string,
  now: number,
  { href, brief }: ReturnType<ReturnType<typeof saleNoticeTargets>>,
): UnmarkedItem {
  const status = saleStatus(notice.application, today);
  const next = status === SaleStatus.OPEN ? nextOpening(brief?.tracks ?? [], now) : undefined;
  const prices = notice.houseTypes.flatMap(({ topPriceManwon }) => topPriceManwon ?? []);
  const firstRank = notice.firstRank.map(({ startsOn }) => startsOn).sort()[0];
  return {
    href,
    source: { applyhomeId: notice.id },
    title: notice.title,
    kind: notice.kind,
    regions: [notice.region],
    location: notice.location,
    status,
    ...(next && { nextOpening: next }),
    opensOn: notice.application.startsOn,
    closesOn: notice.application.endsOn,
    announceDate: notice.announceDate,
    totalUnits: notice.totalUnits,
    // 청약홈은 주택형마다 최고가만 알려 준다. 공고문을 정리했으면 실제 최저가를 쓴다.
    minPriceManwon: brief?.min_sale_price_krw
      ? Math.floor(brief.min_sale_price_krw / 10_000)
      : prices.length
        ? Math.min(...prices)
        : null,
    newlywed: newlywedSupply(notice),
    hasNewlywedUnits: hasNewlywedSupply(notice),
    schedule: [
      ...(trackSchedule(brief?.tracks ?? []) ?? [
        ...(notice.special ? [`특별공급 ${formatMonthDay(notice.special.startsOn)}`] : []),
        ...(firstRank ? [`1순위 ${formatMonthDay(firstRank)}`] : []),
      ]),
      ...(notice.winnersOn ? [`발표 ${formatMonthDay(notice.winnersOn)}`] : []),
    ],
  };
}

/** 공고문의 특별공급·일반공급 접수 시작일. 둘 다 알 때만 청약홈 일정 대신 쓴다. */
function trackSchedule(tracks: NonNullable<HousingBriefRow['tracks']>) {
  const starts = ['특별공급', '일반공급'].map((group) => {
    const dates = tracks.flatMap(({ name, opensAt }) => (name.includes(group) ? [opensAt] : []));
    const known = dates.filter((date) => date !== null).sort();
    return known.length && known.length === dates.length
      ? `${group} ${formatMonthDay(known[0].slice(0, 10))}`
      : null;
  });
  return starts.every((text) => text !== null) ? starts : undefined;
}

/** 공고문 정리 내용은 읽지 않고 기관 목록의 값만 쓴다. */
function fromCatalog(
  notice: MyhomeCatalogItem,
  now: number,
  today: string,
  closedDays: number | null,
): UnmarkedItem[] {
  const summary = toHousingNoticeSummary(notice, null, now);
  const opensOn = summary.opensAt === null ? null : koreanToday(summary.opensAt);
  const closesOn = summary.closesAt === null ? null : koreanToday(summary.closesAt);
  const recent = closesOn !== null && closedRecently(closesOn, today, closedDays);
  if (!recent && !isHousingDetailTarget(notice, null, now)) return [];

  const town = notice.title.includes(SaleKind.NEWLYWED_TOWN);
  const isPrivate = notice.supplyType === SaleKind.PRIVATE;
  return [
    {
      href: `/housing/${notice.slug}`,
      source: { catalogSlug: notice.slug },
      title: notice.title,
      kind: town ? SaleKind.NEWLYWED_TOWN : isPrivate ? SaleKind.PRIVATE : SaleKind.PUBLIC,
      regions: summary.regions,
      location: formatHousingLocations(summary.regions).summary,
      status: catalogStatus[summary.applicationStatus],
      opensOn,
      closesOn,
      announceDate: notice.announceDate,
      totalUnits: null,
      minPriceManwon: null,
      newlywed: null,
      hasNewlywedUnits: town,
      schedule: catalogSchedule(opensOn, closesOn, today),
    },
  ];
}

function catalogSchedule(opensOn: string | null, closesOn: string | null, today: string) {
  // 상시 모집은 해를 넘겨 끝나기도 한다.
  const show = (date: string) =>
    date.slice(0, 4) === today.slice(0, 4) ? formatMonthDay(date) : date.replaceAll('-', '.');
  if (opensOn && closesOn) return [`접수 ${show(opensOn)} ~ ${show(closesOn)}`];
  if (closesOn) return [`${show(closesOn)} 마감`];
  return opensOn ? [`${show(opensOn)} 접수 시작`] : [];
}
