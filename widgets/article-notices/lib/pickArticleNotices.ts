import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { HousingMatchBriefRow } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import {
  housingApplicationDates,
  housingApplicationPeriod,
  housingApplicationStatus,
} from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import {
  HousingKindGroup,
  housingKindGroup,
} from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import {
  isEnded,
  NoticeState,
  noticeState,
} from '../../../entities/housing-notices/lib/noticeState.ts';
import type { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { newlywedCosts } from './newlywedCosts.ts';
import type { NewlywedCosts } from './newlywedCosts.ts';
import { newlywedIncomeLimits } from './newlywedIncomeLimits.ts';
import type { NewlywedLimits } from './newlywedIncomeLimits.ts';

/** 표 한 줄에 함께 보이는 공고 정보 */
export type ArticleNotice<Value> = {
  slug: string;
  title: string;
  supplier: string;
  /** 공고에 적힌 유형 이름 */
  kindLabel: string;
  status: ApplicationStatus;
  /** YYYY-MM-DD */
  opensOn: string | null;
  closesOn: string | null;
  value: Value;
};
export type IncomeNotice = ArticleNotice<NewlywedLimits>;
export type CostNotice = ArticleNotice<NewlywedCosts>;

type Detail = Pick<
  HousingDetailRow,
  'notice_slug' | 'document_version' | 'facts' | 'mentionsRolling'
>;
type Source = {
  notices: MyhomeCatalogItem[];
  details: Detail[];
  now: number;
  /** 이 묶음의 공고만 고른다. 없으면 모든 묶음에서 고른다. */
  groups?: HousingKindGroup[];
};

const MAX_ROWS = 8;
const MIN_PER_GROUP = 2;
/** 끝난 공고로 표를 채울 때 거슬러 올라가는 날수 */
const RECENT_DAYS = 183;

/** 고령자·장애인 등만 신청하는 집. 신혼부부 구간이 있어도 보통의 신혼부부는 신청할 수 없다. */
const LIMITED_MOBILITY = '주거약자용';

/** 마감일을 모르는 공고끼리(Infinity)도 순서를 지킨다. */
const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

/**
 * 해설 글에 보일 실제 공고. 신청할 수 있는 공고를 마감순으로, 모자라면 최근에 끝난 공고를 넣는다.
 * 여러 묶음을 견주는 글에서는 한 묶음이 표를 다 차지하지 않게 줄 수를 고르게 나눈다.
 */
function pickNotices<Value>(
  { notices, details, now, groups = Object.values(HousingKindGroup) }: Source,
  valueOf: (notice: MyhomeCatalogItem, facts: HousingFacts) => Value | null,
): ArticleNotice<Value>[] {
  const rows = new Map(details.map((row) => [row.notice_slug, row]));
  const maxPerGroup = Math.max(MIN_PER_GROUP, Math.ceil(MAX_ROWS / groups.length));

  const candidates = notices.flatMap((notice) => {
    if (notice.duplicateOf || notice.title.includes(LIMITED_MOBILITY)) return [];
    const group = housingKindGroup(notice);
    if (!groups.includes(group)) return [];
    const row = currentHousingDetail(notice, rows.get(notice.slug));
    if (!row) return [];
    const { facts, mentionsRolling = false } = row;
    const state = noticeState({
      notice,
      detail: { facts, mentionsRolling },
      loadFailed: false,
      now,
    });
    if (state === NoticeState.CANCELLED || state === NoticeState.CORRECTING) return [];
    const ended = isEnded(state);
    const announced = notice.announceDate ? Date.parse(notice.announceDate) : 0;
    if (ended && now - announced > RECENT_DAYS * DAY_MS) return [];
    const value = valueOf(notice, facts);
    if (!value) return [];
    const { opensAt, closesAt } = housingApplicationDates(notice, facts);
    return [
      {
        ended,
        announced,
        deadline: housingApplicationPeriod(notice, facts).closesAt ?? Infinity,
        group,
        notice: {
          slug: notice.slug,
          title: notice.title,
          supplier: notice.supplier,
          kindLabel: notice.supplyType,
          status: housingApplicationStatus(notice, facts, now),
          opensOn: opensAt?.slice(0, 10) ?? null,
          closesOn: closesAt?.slice(0, 10) ?? null,
          value,
        },
      },
    ];
  });

  const inOrder = [
    ...candidates.filter(({ ended }) => !ended).toSorted((a, b) => compare(a.deadline, b.deadline)),
    ...candidates.filter(({ ended }) => ended).toSorted((a, b) => b.announced - a.announced),
  ];

  const picked: ArticleNotice<Value>[] = [];
  const perGroup = new Map<string, number>();
  const seen = new Set<string>();
  for (const { group, notice } of inOrder) {
    const rule = JSON.stringify([notice.supplier, group, notice.value]);
    const count = perGroup.get(group) ?? 0;
    if (picked.length === MAX_ROWS) break;
    if (count === maxPerGroup || seen.has(rule)) continue;
    picked.push(notice);
    perGroup.set(group, count + 1);
    seen.add(rule);
  }
  return picked;
}

type Tracks = Pick<HousingMatchBriefRow, 'notice_slug' | 'document_version' | 'supplyTracks'>[];

/** 신혼부부의 2인 가구 소득 한도를 아는 공고 */
export function pickIncomeNotices(source: Source, tracks: Tracks): IncomeNotice[] {
  const briefs = new Map(tracks.map((row) => [row.notice_slug, row]));
  return pickNotices(source, (notice, facts) =>
    newlywedIncomeLimits(
      facts,
      currentHousingDetail(notice, briefs.get(notice.slug))?.supplyTracks ?? [],
    ),
  );
}

/** 신혼부부에게 공급하는 집의 보증금과 월세를 아는 공고 */
export function pickCostNotices(source: Source, locations: HousingLocationRow[]): CostNotice[] {
  const homes = new Map(locations.map((row) => [row.notice_slug, row]));
  return pickNotices(source, (notice, facts) =>
    newlywedCosts(facts, currentHousingDetail(notice, homes.get(notice.slug))?.locations ?? null),
  );
}
