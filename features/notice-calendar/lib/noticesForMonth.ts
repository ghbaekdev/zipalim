import type { CalendarNotice } from '../model/types.ts';
import { deadlineOf } from './calendarAgenda.ts';
import { shiftDate, shiftMonth } from './calendarSearchParams.ts';

/** 달력은 앞뒤 달의 날을, 날짜 띠는 고른 날부터 7일을 함께 보여준다. */
const EDGE_DAYS = 6;

/** 그 달의 달력에 보이는 첫날과 마지막 날 */
const monthWindow = (month: string) => ({
  from: shiftDate(`${month}-01`, -EDGE_DAYS),
  to: shiftDate(`${shiftMonth(month, 1)}-01`, EDGE_DAYS - 1),
});

/** 보낸 공고로 그 달을 그릴 수 있는지. 이번 달부터는 늘 보낸다. */
export const coversMonth = (month: string, loadedMonth: string, today: string) =>
  month >= today.slice(0, 7) || month === loadedMonth;

/**
 * month를 여는 데 필요한 공고만 남긴다. 이번 달부터의 일정과 끝나지 않은 공고, 관심 공고는 늘 남기고,
 * 지난달을 열면 그 달의 일정을 더한다.
 */
export function noticesForMonth(
  notices: CalendarNotice[],
  month: string,
  today: string,
): CalendarNotice[] {
  const current = monthWindow(today.slice(0, 7));
  const opened = monthWindow(month);
  return notices.filter((notice) => {
    if (!notice.closed || notice.saved) return true;
    const dates = [notice.opensOn, deadlineOf(notice), ...notice.trackStarts.map(({ on }) => on)];
    return dates.some(
      (on) => on !== null && (on >= current.from || (on >= opened.from && on <= opened.to)),
    );
  });
}
