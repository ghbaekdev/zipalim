import { daysBetween } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { HousingDetail, HousingFacts, SupplyTrack } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { formatDate, formatHousingPeriod } from './formatHousingFacts.ts';
import {
  housingApplicationDates,
  housingApplicationStatus,
  koreanTime,
} from './housingApplicationPeriod.ts';
import { isRollingNotice, NoticeState } from './noticeState.ts';
import type { RollingSource } from './noticeState.ts';

const ROLLING_BADGE = '선착순';

/** 접수 전이면 시작일, 접수 중이면 마감일까지 남은 날. 그 밖에는 null */
export function countdownBadge(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application'> | null | undefined,
  now: number,
) {
  const status = housingApplicationStatus(notice, facts, now);
  const { opensAt, closesAt } = housingApplicationDates(notice, facts);
  const target =
    status === ApplicationStatus.UPCOMING
      ? opensAt
      : status === ApplicationStatus.OPEN
        ? closesAt
        : null;
  return target ? daysLeft(target, now) : null;
}

function daysLeft(target: string, now: number) {
  const days = daysBetween(koreanToday(now), target.slice(0, 10));
  return days > 0 ? `D-${days}` : 'D-DAY';
}

type TrackDates = Pick<SupplyTrack, 'name' | 'opensAt' | 'closesAt'>;

/** 유형의 접수일로 정한 배지 */
type TrackCountdown = Pick<NoticePeriod, 'badge' | 'badgeLabel' | 'status'>;

const sameDay = (date: string | null, other: string) => date?.slice(0, 10) === other.slice(0, 10);

/**
 * 아직 끝나지 않은 유형 중 접수 중인 것이 있으면 가장 이른 마감일, 없으면 가장 이른 시작일까지 남은 날.
 * 날짜를 몰라 정할 수 없으면 undefined
 */
function trackCountdown(tracks: TrackDates[], now: number): TrackCountdown | undefined {
  const left = tracks.filter(({ closesAt }) => {
    const end = koreanTime(closesAt, '23:59:59');
    return end === null || now <= end;
  });
  if (!left.length) return { badge: null };
  const open = left.filter(({ opensAt }) => {
    const start = koreanTime(opensAt, '00:00:00');
    return start !== null && now >= start;
  });
  if (open.length) {
    const [first] = open.flatMap(({ closesAt }) => closesAt ?? []).sort();
    if (!first) return undefined;
    const names = open.flatMap(({ name, closesAt }) => (sameDay(closesAt, first) ? [name] : []));
    const group = groupName(names);
    return { badge: daysLeft(first, now), badgeLabel: `${group ?? '접수'} 마감` };
  }
  const [first] = left.flatMap(({ opensAt }) => opensAt ?? []).sort();
  if (!first) return undefined;
  const names = left.flatMap(({ name, opensAt }) => (sameDay(opensAt, first) ? [name] : []));
  const group = groupName(names);
  // 시작일을 모르는 유형은 이미 접수 중일 수 있다.
  const isBetween = left.every(({ opensAt }) => opensAt !== null);
  return {
    badge: daysLeft(first, now),
    badgeLabel: group ? `${group} 시작` : NEXT_OPENING,
    ...(isBetween && {
      status: `${NEXT_OPENING} ${formatDate(first.slice(0, 10), first.slice(0, 4))}`,
    }),
  };
}

/** 접수 기간 안이지만 지금 받는 유형이 없으면 '다음 접수 01.04(월)'. 아니면 undefined */
export const nextOpening = (tracks: TrackDates[], now: number) =>
  trackCountdown(tracks, now)?.status;

const NEXT_OPENING = '다음 접수';

/** 하나면 그 이름, 여럿이면 모두가 드는 공급의 이름. 없으면 undefined */
export const groupName = (names: string[]) =>
  names.length === 1
    ? names[0]
    : ['특별공급', '일반공급'].find((group) => names.every((name) => name.includes(group)));

export type NoticePeriod = {
  /** 신청이 끝난 공고의 안내. 있으면 '신청 기간' 대신 먼저 보인다. */
  title?: string;
  text: string;
  /** 'D-4', '선착순' */
  badge: string | null;
  /** 배지가 공급 유형의 날짜를 따를 때 무엇까지 남은 날인지. '특별공급 시작' */
  badgeLabel?: string;
  /** 지금 받는 유형이 없어 '접수 중' 대신 쓰는 말. '다음 접수 01.04(월)' */
  status?: string;
};

/** 공고 머리의 신청 기간 문구와 배지. 공급 유형을 넘기면 배지는 남은 유형의 접수일을 따른다. */
export function noticePeriod(
  notice: MyhomeCatalogItem,
  detail: RollingSource | null | undefined,
  now: number,
  supplyTracks: TrackDates[] = [],
): NoticePeriod {
  const applicationStatus = housingApplicationStatus(notice, detail?.facts, now);
  const closed = applicationStatus === ApplicationStatus.CLOSED;
  if (!closed && isRollingNotice(notice, detail)) {
    // 카탈로그의 마감일은 목록 게시 기한일 수 있어 쓰지 않는다.
    const { opensAt } = housingApplicationDates(notice, detail?.facts);
    const text = opensAt ? `${formatDate(opensAt)}부터 · 마감일 없음` : '마감일 없음';
    return { text, badge: ROLLING_BADGE };
  }
  const { opensAt, closesAt } = housingApplicationDates(notice, detail?.facts);
  // 모든 유형의 접수일이 공고와 같으면 공고의 배지 그대로다.
  const decides = supplyTracks.some(
    (track) => track.opensAt !== opensAt || track.closesAt !== closesAt,
  );
  const { status, ...countdown }: TrackCountdown = (!closed &&
    decides &&
    trackCountdown(supplyTracks, now)) || {
    badge: countdownBadge(notice, detail?.facts, now),
  };
  return {
    text: formatHousingPeriod(notice, detail?.facts) ?? '확인 필요',
    ...countdown,
    ...(applicationStatus === ApplicationStatus.OPEN && status && { status }),
  };
}

/** 끝났거나 끝났을 가능성이 큰 공고에서 신청 기간 자리에 쓰는 안내 */
export function endedPeriod(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  state: typeof NoticeState.CLOSED | typeof NoticeState.LIKELY_CLOSED,
): NoticePeriod {
  if (state === NoticeState.CLOSED) {
    // 정정 중에 마감된 공고는 마감으로 본 저장된 기간을 그대로 보여준다.
    const facts = detail?.facts ?? {
      application: { opensAt: notice.startsOn, closesAt: notice.endsOn, methods: [] },
    };
    const { opensAt, closesAt } = housingApplicationDates(notice, facts);
    const past =
      !opensAt && closesAt ? `${formatDate(closesAt)}까지` : formatHousingPeriod(notice, facts);
    return { title: '신청이 끝난 공고예요', text: `신청 기간 ${past ?? '확인 필요'}`, badge: null };
  }
  const announced = notice.announceDate?.split('-').map(Number).join('.');
  return {
    title: '신청이 끝났을 가능성이 커요',
    text: `${announced ? `${announced}에 나온 공고예요. ` : ''}정확한 접수일은 공식 공고에서 확인하세요.`,
    badge: null,
  };
}
