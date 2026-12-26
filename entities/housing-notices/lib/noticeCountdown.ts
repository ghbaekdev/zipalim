import { daysBetween } from '../../../shared/lib/calendarDate.ts';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { NoticeCountdown } from '../model/noticeDigest';

/** 마감까지 이만큼 남으면 마감 색으로 알린다 */
const URGENT_DAYS = 3;

/** 상세의 배지 문구에 무엇까지 남은 날인지와 마감 임박을 붙인다. */
export function toCountdown(badge: string, label: string | undefined, open: boolean) {
  const days = badge === 'D-DAY' ? 0 : Number(/^D-(\d+)$/.exec(badge)?.[1] ?? Infinity);
  return {
    text: badge,
    ...(label && { label }),
    urgent: open && days <= URGENT_DAYS,
  } satisfies NoticeCountdown;
}

/** 공고의 접수일만 알 때의 배지. 접수 전이면 '시작 D-17', 접수 중이면 'D-3', 그 밖에는 null */
export function dateCountdown(
  status: ApplicationStatus,
  { opensOn, closesOn }: { opensOn: string | null; closesOn: string | null },
  today: string,
): NoticeCountdown | null {
  const open = status === ApplicationStatus.OPEN;
  const target = open ? closesOn : status === ApplicationStatus.UPCOMING ? opensOn : null;
  if (!target) return null;
  const days = daysBetween(today, target);
  return toCountdown(days > 0 ? `D-${days}` : 'D-DAY', open ? undefined : OPENS, open);
}

/** 접수 전 공고의 배지 이름 */
export const OPENS = '시작';
