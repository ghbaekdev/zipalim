import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingBriefRow } from '@/entities/housing-notices/api/getHousingBriefs';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { NoticeCardFacts } from '@/entities/housing-notices/lib/noticeCardFacts';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { SaleListItem, SaleSnapshot } from '@/entities/sale-notices/model/types';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { formatManwon } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { formatHousingLocations } from '../../../entities/housing-notices/lib/formatHousingLocations.ts';
import { isNewlywedNotice } from '../../../entities/housing-notices/lib/isNewlywedNotice.ts';
import { isRentalListTarget } from '../../../entities/housing-notices/lib/isRentalListTarget.ts';
import { matchNoticeRegions } from '../../../entities/housing-notices/lib/matchNoticeRegions.ts';
import { PriceLabel } from '../../../entities/housing-notices/lib/noticePrices.ts';
import { shortNoticeTitle } from '../../../entities/housing-notices/lib/shortNoticeTitle.ts';
import { shortRegion } from '../../../entities/housing-notices/lib/shortRegion.ts';
import { supplyTypeLabel } from '../../../entities/housing-notices/lib/supplyTypeLabel.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { HousingTarget } from '../../../entities/housing-notices/model/housingDetail.ts';
import { listSales } from '../../../entities/sale-notices/lib/listSales.ts';
import { saleKindLabel } from '../../../entities/sale-notices/lib/saleKindLabel.ts';
import { saleItemKey } from '../../../entities/sale-notices/lib/saleSaveKey.ts';
import { SaleKind, SaleStatus } from '../../../entities/sale-notices/model/types.ts';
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
  /** 정리된 상세가 있는 공고의 금액·면적·모집 수. 없는 공고는 카드에서 그 줄을 뺀다. */
  cards?: Record<string, NoticeCardFacts>;
  /** 청약홈 공고를 불러오지 못했으면 null */
  snapshot: SaleSnapshot | null;
  household: HouseholdProfile | null;
  now: number;
};

/** 섹션을 정하기 전의 공고 한 건 */
type Candidate = {
  notice: Omit<HomeHighlight, 'date' | 'days' | 'desiredRegion' | 'opensOn' | 'closesOn'>;
  regions: string[];
  upcoming: boolean;
  opensOn: string | null;
  closesOn: string | null;
  announceDate: string | null;
  isNew: boolean;
};

const newlywedTargets: HousingTarget[] = [
  HousingTarget.NEWLYWED,
  HousingTarget.ENGAGED,
  HousingTarget.NEWBORN,
];
/** 신혼부부가 신청할 수 없는 공고의 대상. 앞에서부터 맞는 하나를 쓴다. */
const targetLabels: [HousingTarget, string][] = [
  [HousingTarget.YOUTH, '청년 대상'],
  [HousingTarget.STUDENT, '대학생 대상'],
  [HousingTarget.MULTI_CHILD, '다자녀 대상'],
  [HousingTarget.SENIOR, '고령자 대상'],
  [HousingTarget.DISABLED, '장애인 대상'],
  [HousingTarget.SINGLE_PARENT, '한부모 대상'],
  [HousingTarget.LOW_INCOME, '수급자 대상'],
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
      opensOn: candidate.opensOn,
      closesOn: candidate.closesOn,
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
        Number(b.forNewlyweds) - Number(a.forNewlyweds) ||
        a.title.localeCompare(b.title, 'ko'),
    );
    return [{ section, items: leadFirst(items).slice(0, HIGHLIGHT_LIMIT), total: items.length }];
  });
}

/**
 * 크게 보여줄 한 건을 맨 앞으로 옮긴다. 희망 지역, 신혼부부 대상 순으로 고르고 나머지 순서는 그대로 둔다.
 * 금액을 모르는 공고는 크게 보여줄 내용이 없어 뒤로 미룬다.
 */
function leadFirst(items: HomeHighlight[]) {
  const score = ({ prices, desiredRegion, forNewlyweds }: HomeHighlight) =>
    Number(prices.length > 0) * 4 + Number(desiredRegion) * 2 + Number(forNewlyweds);
  const lead = items.reduce((best, item) => (score(item) > score(best) ? item : best));
  return [lead, ...items.filter((item) => item !== lead)];
}

function targetLabel(forNewlyweds: boolean, targets: HousingTarget[]) {
  if (forNewlyweds) return '신혼부부 대상';
  if (targets.includes(HousingTarget.GENERAL)) return null;
  return targetLabels.find(([target]) => targets.includes(target))?.[1] ?? null;
}

/** 신혼희망타운은 전 세대가, 다른 분양은 특별공급 물량만 신혼부부 몫이다. */
function saleTarget({ kind, hasNewlywedUnits, newlywed }: SaleListItem) {
  if (!hasNewlywedUnits) return null;
  if (kind === SaleKind.NEWLYWED_TOWN) return '신혼부부 대상';
  return newlywed?.startsWith('신생아') ? '신생아 특공' : '신혼부부 특공';
}

const cardLocation = (regions: string[]) => shortRegion(formatHousingLocations(regions).summary);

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

function rentals({ catalog, facts: detailRows, cards, now }: Input): Candidate[] {
  const rows = new Map(detailRows.map((row) => [row.notice_slug, row]));
  return (catalog ?? []).flatMap((notice) => {
    const facts = currentHousingDetail(notice, rows.get(notice.slug))?.facts;
    if (!isRentalListTarget(notice, facts, now)) return [];
    const summary = toHousingNoticeSummary(notice, facts, now);
    const forNewlyweds =
      isNewlywedNotice(notice.title) ||
      summary.targetGroups.some((target) => newlywedTargets.includes(target));
    const card = cards?.[notice.slug];
    return [
      {
        notice: {
          key: notice.slug,
          href: `/housing/${notice.slug}`,
          title: shortNoticeTitle(notice.title),
          kind: HighlightKind.RENT,
          typeLabel: supplyTypeLabel(notice.supplyType) || HighlightKind.RENT,
          location: cardLocation(summary.regions),
          prices: card?.prices ?? [],
          area: card?.area ?? null,
          units: card?.recruitUnits ? `${card.recruitUnits.toLocaleString('ko-KR')}호` : null,
          target: targetLabel(forNewlyweds, summary.targetGroups),
          forNewlyweds,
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

function sales({ catalog, briefs, cards, snapshot, household, now }: Input): Candidate[] {
  return listSales({ snapshot, catalog: catalog ?? [], briefs, household, now })
    .filter(({ status }) => status !== SaleStatus.CLOSED)
    .map((sale) => {
      // 청약홈 공고도 공고문을 정리했으면 주소가 그 상세(`/housing/[slug]`)를 가리킨다.
      const card = cards?.[sale.href.replace('/housing/', '')];
      const units = sale.totalUnits ?? card?.recruitUnits;
      return {
        notice: {
          key: saleItemKey(sale.source),
          href: sale.href,
          title: shortNoticeTitle(sale.title),
          kind: HighlightKind.SALE,
          typeLabel: saleKindLabel(sale.kind),
          location: cardLocation(sale.regions),
          prices: sale.minPriceManwon
            ? [
                {
                  label: PriceLabel.SALE,
                  amount: `${formatManwon(sale.minPriceManwon * 10_000)}부터`,
                },
              ]
            : (card?.prices ?? []),
          area: card?.area ?? null,
          units: units ? `${units.toLocaleString('ko-KR')}세대` : null,
          target: saleTarget(sale),
          forNewlyweds: sale.hasNewlywedUnits,
        },
        regions: sale.regions,
        upcoming: sale.status === SaleStatus.UPCOMING,
        opensOn: sale.opensOn,
        closesOn: sale.closesOn,
        announceDate: sale.announceDate,
        isNew: sale.isNew,
      };
    });
}
