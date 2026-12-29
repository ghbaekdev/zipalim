import { daysBetween } from '../../../shared/lib/calendarDate.ts';
import type { CalendarNotice } from '../model/types.ts';

/** 접수 기간이 이보다 길면 상시 접수로 본다 */
const ALWAYS_DAYS = 60;
/** 상시 접수라도 마감까지 이만큼 남으면 접수 중 목록에 둔다 */
const CLOSING_SOON_DAYS = 7;
/** 날짜를 모르는 공고는 뒤로 보낸다 */
const LAST = '9999-12-31';

/** label은 그날 시작하는 공급 유형이나 관심 공고의 일정 이름. 공고 전체의 일정이면 null */
export type AgendaRow = { notice: CalendarNotice; label: string | null };

export type AgendaDay = {
  /** YYYY-MM-DD */
  date: string;
  opens: AgendaRow[];
  /** 그날 시작하는 공고 수. 관심 공고도 센다 */
  openCount: number;
  closes: AgendaRow[];
  /** 관심 공고의 마감·발표·계약 등 그날 일정. 여기 있는 공고는 opens와 closes에서 뺀다 */
  mine: AgendaRow[];
  /** 그날 시작하거나 마감하는 공고 수. 하루에 시작하고 마감하면 한 번 센다 */
  count: number;
};

/** 마감일로 쓸 수 있는 날. 선착순의 closesOn은 목록 게시 기한일 수 있어 시작일을 알면 쓰지 않는다 */
export const deadlineOf = ({ rolling, opensOn, closesOn }: CalendarNotice) =>
  rolling && opensOn ? null : closesOn;

const savedFirst = (a: CalendarNotice, b: CalendarNotice) => Number(b.saved) - Number(a.saved);
const byDeadline = (a: CalendarNotice, b: CalendarNotice) =>
  savedFirst(a, b) || (deadlineOf(a) ?? LAST).localeCompare(deadlineOf(b) ?? LAST);

function isAlways(notice: CalendarNotice, today: string) {
  const deadline = deadlineOf(notice);
  if (notice.rolling && !deadline) return true;
  if (!notice.opensOn || !deadline) return false;
  return (
    daysBetween(notice.opensOn, deadline) > ALWAYS_DAYS &&
    daysBetween(today, deadline) > CLOSING_SOON_DAYS
  );
}

function isOpen(notice: CalendarNotice, today: string) {
  if (notice.closed) return false;
  const deadline = deadlineOf(notice);
  if (notice.opensOn && notice.opensOn > today) return false;
  if (!deadline) return notice.rolling || notice.ongoing;
  // 시작일을 모르면 접수 중인지 알 수 없다. 오늘 마감하는 공고만 둔다.
  return notice.opensOn ? deadline >= today : deadline === today;
}

/** 오늘 접수 중인 공고를 마감 빠른 순으로. 선착순·상시 접수는 따로 묶는다 */
export function openNotices(notices: CalendarNotice[], today: string) {
  const open = notices.filter((notice) => isOpen(notice, today)).toSorted(byDeadline);
  return {
    open: open.filter((notice) => !isAlways(notice, today)),
    always: open.filter((notice) => isAlways(notice, today)),
  };
}

/** 일정이 있는 날을 날짜순으로 */
export function agendaDays(notices: CalendarNotice[]): Map<string, AgendaDay> {
  const days = new Map<string, AgendaDay>();
  const day = (date: string) => {
    let found = days.get(date);
    if (!found) {
      found = { date, opens: [], openCount: 0, closes: [], mine: [], count: 0 };
      days.set(date, found);
    }
    return found;
  };
  for (const notice of notices.toSorted(byDeadline)) {
    const deadline = deadlineOf(notice);
    if (notice.opensOn) day(notice.opensOn).opens.push({ notice, label: null });
    for (const { on, label } of notice.trackStarts) {
      if (on !== notice.opensOn) day(on).opens.push({ notice, label });
    }
    if (deadline) day(deadline).closes.push({ notice, label: null });
    if (deadline && notice.saved && !notice.stages.length) {
      day(deadline).mine.push({ notice, label: '접수 마감' });
    }
    for (const { on, label } of notice.stages) day(on).mine.push({ notice, label });
  }
  for (const entry of days.values()) {
    const keys = [...entry.opens, ...entry.closes].map(({ notice }) => notice.key);
    entry.openCount = new Set(entry.opens.map(({ notice }) => notice.key)).size;
    entry.count = new Set(keys).size;
    const mine = new Set(entry.mine.map(({ notice }) => notice.key));
    // 처음 시작하는 공고를 이미 시작한 공고의 유형별 일정보다 앞에 둔다.
    entry.opens = entry.opens
      .filter(({ notice }) => !mine.has(notice.key))
      .toSorted((a, b) => Number(a.label !== null) - Number(b.label !== null));
    entry.closes = entry.closes.filter(({ notice }) => !mine.has(notice.key));
  }
  return new Map([...days].sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * 고른 날에 따라 목록에 올릴 날.
 * 오늘이나 앞으로의 날이면 그날부터, 지난 날이면 그날만. 지난달의 1일은 달만 고른 것이라 그 달 전체다.
 */
export function listedDays(
  days: ReadonlyMap<string, AgendaDay>,
  date: string,
  today: string,
): AgendaDay[] {
  const all = [...days.values()];
  if (date === today) return all.filter((day) => day.date > today);
  if (date > today) return all.filter((day) => day.date >= date);
  return date.endsWith('-01')
    ? all.filter((day) => day.date < today && day.date.startsWith(date.slice(0, 7)))
    : all.filter((day) => day.date === date);
}

/** 관심 공고의 앞으로의 일정. 공고마다 가장 가까운 하나를 가까운 순으로 */
export function savedSchedule(notices: CalendarNotice[], today: string) {
  return notices
    .flatMap((notice) => {
      if (!notice.saved) return [];
      const deadline = deadlineOf(notice);
      const steps = notice.stages.length
        ? notice.stages
        : [
            ...(notice.opensOn ? [{ label: '접수 시작', on: notice.opensOn }] : []),
            ...(deadline ? [{ label: '접수 마감', on: deadline }] : []),
          ];
      const next = steps
        .filter(({ on }) => on >= today)
        .toSorted((a, b) => a.on.localeCompare(b.on))[0];
      return next ? [{ notice, ...next }] : [];
    })
    .toSorted((a, b) => a.on.localeCompare(b.on));
}
