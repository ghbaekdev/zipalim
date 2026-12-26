import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingMatchBriefRow } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import {
  housingApplicationDates,
  housingApplicationPeriod,
  housingApplicationStatus,
} from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { housingKindGroup } from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import {
  isEnded,
  NoticeState,
  noticeState,
} from '../../../entities/housing-notices/lib/noticeState.ts';
import type { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { newlywedIncomeLimits } from './newlywedIncomeLimits.ts';
import type { NewlywedLimits } from './newlywedIncomeLimits.ts';

export type IncomeNotice = {
  slug: string;
  title: string;
  supplier: string;
  /** 공고에 적힌 유형 이름 */
  kindLabel: string;
  status: ApplicationStatus;
  /** YYYY-MM-DD */
  opensOn: string | null;
  closesOn: string | null;
  limits: NewlywedLimits;
};

type Params = {
  notices: MyhomeCatalogItem[];
  details: Pick<
    HousingDetailRow,
    'notice_slug' | 'document_version' | 'facts' | 'mentionsRolling'
  >[];
  tracks: Pick<HousingMatchBriefRow, 'notice_slug' | 'document_version' | 'supplyTracks'>[];
  now: number;
};

const MAX_ROWS = 8;
const MAX_PER_GROUP = 2;
/** 끝난 공고로 표를 채울 때 거슬러 올라가는 날수 */
const RECENT_DAYS = 183;

/** 고령자·장애인 등만 신청하는 집. 신혼부부 구간이 있어도 보통의 신혼부부는 신청할 수 없다. */
const LIMITED_MOBILITY = '주거약자용';

/** 마감일을 모르는 공고끼리(Infinity)도 순서를 지킨다. */
const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

/** 소득 기준 글에 보일 실제 공고. 신청할 수 있는 공고를 마감순으로, 모자라면 최근에 끝난 공고를 넣는다. */
export function pickIncomeNotices({ notices, details, tracks, now }: Params): IncomeNotice[] {
  const rows = new Map(details.map((row) => [row.notice_slug, row]));
  const briefs = new Map(tracks.map((row) => [row.notice_slug, row]));

  const candidates = notices.flatMap((notice) => {
    if (notice.duplicateOf || notice.title.includes(LIMITED_MOBILITY)) return [];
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
    const supplyTracks = currentHousingDetail(notice, briefs.get(notice.slug))?.supplyTracks ?? [];
    const limits = newlywedIncomeLimits(facts, supplyTracks);
    if (!limits) return [];
    const { opensAt, closesAt } = housingApplicationDates(notice, facts);
    return [
      {
        ended,
        announced,
        deadline: housingApplicationPeriod(notice, facts).closesAt ?? Infinity,
        group: housingKindGroup(notice),
        notice: {
          slug: notice.slug,
          title: notice.title,
          supplier: notice.supplier,
          kindLabel: notice.supplyType,
          status: housingApplicationStatus(notice, facts, now),
          opensOn: opensAt?.slice(0, 10) ?? null,
          closesOn: closesAt?.slice(0, 10) ?? null,
          limits,
        } satisfies IncomeNotice,
      },
    ];
  });

  const inOrder = [
    ...candidates.filter(({ ended }) => !ended).toSorted((a, b) => compare(a.deadline, b.deadline)),
    ...candidates.filter(({ ended }) => ended).toSorted((a, b) => b.announced - a.announced),
  ];

  const picked: IncomeNotice[] = [];
  const perGroup = new Map<string, number>();
  const seen = new Set<string>();
  for (const { group, notice } of inOrder) {
    const rule = JSON.stringify([notice.supplier, group, notice.limits]);
    const count = perGroup.get(group) ?? 0;
    if (picked.length === MAX_ROWS) break;
    if (count === MAX_PER_GROUP || seen.has(rule)) continue;
    picked.push(notice);
    perGroup.set(group, count + 1);
    seen.add(rule);
  }
  return picked;
}
