import { daysBetween } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { HousingDetail } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { formatDate, formatHousingPeriod } from './formatHousingFacts.ts';
import { housingApplicationDates, housingApplicationStatus } from './housingApplicationPeriod.ts';
import { isRollingNotice } from './noticeState.ts';

const ROLLING_BADGE = '선착순';

/** 접수 전이면 시작일, 접수 중이면 마감일까지 남은 날. 그 밖에는 null */
function countdownBadge(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  now: number,
) {
  const status = housingApplicationStatus(notice, detail?.facts, now);
  const { opensAt, closesAt } = housingApplicationDates(notice, detail?.facts);
  const target =
    status === ApplicationStatus.UPCOMING
      ? opensAt
      : status === ApplicationStatus.OPEN
        ? closesAt
        : null;
  if (!target) return null;
  const days = daysBetween(koreanToday(now), target.slice(0, 10));
  return days > 0 ? `D-${days}` : 'D-DAY';
}

/** 공고 머리의 신청 기간 문구와 배지 */
export function noticePeriod(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  now: number,
): { text: string; badge: string | null } {
  const closed = housingApplicationStatus(notice, detail?.facts, now) === ApplicationStatus.CLOSED;
  if (!closed && isRollingNotice(notice, detail)) {
    // 카탈로그의 마감일은 목록 게시 기한일 수 있어 쓰지 않는다.
    const { opensAt } = housingApplicationDates(notice, detail?.facts);
    const text = opensAt ? `${formatDate(opensAt)}부터 · 마감일 없음` : '마감일 없음';
    return { text, badge: ROLLING_BADGE };
  }
  return {
    text: formatHousingPeriod(notice, detail?.facts) ?? '확인 필요',
    badge: countdownBadge(notice, detail, now),
  };
}
