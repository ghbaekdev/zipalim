import { daysBetween, WEEKDAYS } from '../../../shared/lib/calendarDate.ts';
import type { CalendarNotice } from '../model/types';
import type { AgendaDay } from './calendarAgenda';
import { deadlineOf } from './calendarAgenda.ts';
import { dayLabel } from './calendarDayText.ts';

/** '2026-12-28' → '12. 28.(월)' */
export function shortDay(date: string) {
  const [, month, day] = date.split('-').map(Number);
  return `${month}. ${day}.(${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
}

/** '12. 16.(수) ~ 12. 24.(목)'. 하루면 '12. 28.(월) 하루', 마감일이 없으면 '12. 16.(수)부터' */
export function periodText(notice: CalendarNotice) {
  const deadline = deadlineOf(notice);
  const { opensOn } = notice;
  if (opensOn && opensOn === deadline) return `${shortDay(opensOn)} 하루`;
  if (opensOn && deadline) return `${shortDay(opensOn)} ~ ${shortDay(deadline)}`;
  if (opensOn) return `${shortDay(opensOn)}부터${notice.rolling ? ' · 마감일 없음' : ''}`;
  return deadline ? `${shortDay(deadline)}까지` : '';
}

/** '3일 뒤', '내일', '2일 전' */
export function daysAway(date: string, today: string) {
  const days = daysBetween(today, date);
  if (days === 0) return '오늘';
  if (days === 1) return '내일';
  return days > 0 ? `${days}일 뒤` : `${-days}일 전`;
}

/** 화면 제목 아래 한 줄. '지금 11건이 접수 중이고, 12월 28일 월요일에 16건이 시작해요.' */
export function calendarSummary(openCount: number, days: Iterable<AgendaDay>, today: string) {
  const next = [...days].find((day) => day.date > today && day.openCount > 0);
  const now = openCount > 0 ? `지금 ${openCount}건이 접수 중` : '';
  if (!next) return now ? `${now}이에요.` : '임대·분양 공고의 접수 일정을 날짜로 봐요.';
  const start = `${dayLabel(next.date)}에 ${next.openCount}건이 시작해요.`;
  return now ? `${now}이고, ${start}` : start;
}

/** 달력 칸의 접근성 이름. 없는 일정은 말하지 않는다 */
export function dayCellLabel(date: string, day: AgendaDay | undefined, hasSaved: boolean) {
  return [dayLabel(date), day?.count && `일정 ${day.count}건`, hasSaved && '관심 공고 일정 있음']
    .filter(Boolean)
    .join(', ');
}
