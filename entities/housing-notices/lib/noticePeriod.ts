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

type TrackDates = Pick<SupplyTrack, 'opensAt' | 'closesAt'>;

/**
 * 아직 끝나지 않은 유형 중 접수 중인 것이 있으면 가장 이른 마감일, 없으면 가장 이른 시작일까지 남은 날.
 * 모두 끝났으면 null, 날짜를 몰라 정할 수 없으면 undefined
 */
function trackBadge(tracks: TrackDates[], now: number) {
  const left = tracks.filter(({ closesAt }) => {
    const end = koreanTime(closesAt, '23:59:59');
    return end === null || now <= end;
  });
  if (!left.length) return null;
  const hasOpened = ({ opensAt }: TrackDates) => {
    const start = koreanTime(opensAt, '00:00:00');
    return start !== null && now >= start;
  };
  const open = left.filter(hasOpened);
  const dates = open.length
    ? open.map(({ closesAt }) => closesAt)
    : left.map(({ opensAt }) => opensAt);
  const [first] = dates.filter((date) => date !== null).sort();
  return first && daysLeft(first, now);
}

export type NoticePeriod = {
  /** 신청이 끝난 공고의 안내. 있으면 '신청 기간' 대신 먼저 보인다. */
  title?: string;
  text: string;
  /** 'D-4', '선착순' */
  badge: string | null;
};

/** 공고 머리의 신청 기간 문구와 배지. 공급 유형을 넘기면 배지는 남은 유형의 접수일을 따른다. */
export function noticePeriod(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  now: number,
  supplyTracks: TrackDates[] = [],
): NoticePeriod {
  const closed = housingApplicationStatus(notice, detail?.facts, now) === ApplicationStatus.CLOSED;
  if (!closed && isRollingNotice(notice, detail)) {
    // 카탈로그의 마감일은 목록 게시 기한일 수 있어 쓰지 않는다.
    const { opensAt } = housingApplicationDates(notice, detail?.facts);
    const text = opensAt ? `${formatDate(opensAt)}부터 · 마감일 없음` : '마감일 없음';
    return { text, badge: ROLLING_BADGE };
  }
  const badge = closed || !supplyTracks.length ? undefined : trackBadge(supplyTracks, now);
  return {
    text: formatHousingPeriod(notice, detail?.facts) ?? '확인 필요',
    badge: badge === undefined ? countdownBadge(notice, detail?.facts, now) : badge,
  };
}

/** 끝났거나 끝났을 가능성이 큰 공고에서 신청 기간 자리에 쓰는 안내 */
export function endedPeriod(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  state: typeof NoticeState.CLOSED | typeof NoticeState.LIKELY_CLOSED,
): NoticePeriod {
  if (state === NoticeState.CLOSED) {
    const { opensAt, closesAt } = housingApplicationDates(notice, detail?.facts);
    const past =
      !opensAt && closesAt
        ? `${formatDate(closesAt)}까지`
        : formatHousingPeriod(notice, detail?.facts);
    return { title: '신청이 끝난 공고예요', text: `신청 기간 ${past ?? '확인 필요'}`, badge: null };
  }
  const announced = notice.announceDate?.split('-').map(Number).join('.');
  return {
    title: '신청이 끝났을 가능성이 커요',
    text: `${announced ? `${announced}에 나온 공고예요. ` : ''}정확한 접수일은 공식 공고에서 확인하세요.`,
    badge: null,
  };
}
