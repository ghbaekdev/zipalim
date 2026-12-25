import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { saleProvinces } from '../../sale-filters/lib/saleSearchParams.ts';
import type { CalendarNotice } from '../model/types.ts';

const CALENDAR_PATH = '/calendar';
const CALENDAR_ON = 'on';

export type CalendarView = {
  /** YYYY-MM */
  month: string;
  /** YYYY-MM-DD, 항상 month 안의 날 */
  date: string;
  kind: MyhomeKind | null;
  /** 시·도 */
  region: string | null;
  saved: boolean;
  conditions: boolean;
};

const kinds: string[] = Object.values(MyhomeKind);

function isMonth(value: string | null): value is string {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** 달력에 실제로 있는 날인지. 시간대와 상관없이 UTC로만 계산한다 */
function isDate(value: string | null): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/** 그 달에서 따로 고르지 않았을 때 선택되는 날. 이번 달은 오늘, 그 밖의 달은 1일 */
function defaultDate(month: string, today: string) {
  return month === today.slice(0, 7) ? today : `${month}-01`;
}

/** today는 한국 날짜 YYYY-MM-DD */
export function calendarSearchParams(
  source: { get(key: string): string | null },
  today: string,
): CalendarView {
  const rawMonth = source.get('month');
  const rawDate = source.get('date');
  const date = isDate(rawDate) ? rawDate : null;
  const month = isMonth(rawMonth) ? rawMonth : date ? date.slice(0, 7) : today.slice(0, 7);
  const kind = source.get('kind');
  const region = source.get('region');
  return {
    month,
    date: date && date.startsWith(month) ? date : defaultDate(month, today),
    kind: kind !== null && kinds.includes(kind) ? (kind as MyhomeKind) : null,
    region: region !== null && saleProvinces.includes(region) ? region : null,
    saved: source.get('saved') === CALENDAR_ON,
    conditions: source.get('conditions') === CALENDAR_ON,
  };
}

/** 기본값과 같은 항목은 뺀다 */
export function toCalendarSearch(view: CalendarView, today: string): URLSearchParams {
  const result = new URLSearchParams();
  if (view.month !== today.slice(0, 7)) result.set('month', view.month);
  if (view.date !== defaultDate(view.month, today)) result.set('date', view.date);
  if (view.kind) result.set('kind', view.kind);
  if (view.region) result.set('region', view.region);
  if (view.saved) result.set('saved', CALENDAR_ON);
  if (view.conditions) result.set('conditions', CALENDAR_ON);
  return result;
}

export function calendarHref(view: CalendarView, today: string) {
  const search = toCalendarSearch(view, today).toString();
  return search ? `${CALENDAR_PATH}?${search}` : CALENDAR_PATH;
}

/** YYYY-MM에 달을 더한다 */
export function shiftMonth(month: string, amount: number) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7);
}

/** YYYY-MM-DD에 날을 더한다 */
export function shiftDate(date: string, amount: number) {
  return new Date(Date.parse(date) + amount * DAY_MS).toISOString().slice(0, 10);
}

export function moveToMonth(view: CalendarView, month: string, today: string): CalendarView {
  return { ...view, month, date: defaultDate(month, today) };
}

export function hasCalendarFilter({ kind, region, saved, conditions }: CalendarView) {
  return Boolean(kind || region || saved || conditions);
}

export function clearCalendarFilters(view: CalendarView): CalendarView {
  return { ...view, kind: null, region: null, saved: false, conditions: false };
}

type Availability = {
  /** 일정이 있는 달의 범위 */
  range: { from: string; to: string };
  today: string;
  /** 관심 공고를 아는지 */
  canFilterSaved: boolean;
  /** 맞춤 조건을 아는지 */
  canFilterConditions: boolean;
};

/**
 * 주소의 값 가운데 지금 쓸 수 있는 것만 남긴다. 관심 공고나 조건을 모를 때 그 필터를 켜 두면
 * 공고가 이유 없이 모두 사라지므로 끈 것으로 본다. 일정이 없는 달은 이번 달로 바꾼다.
 */
export function usableCalendarView(
  view: CalendarView,
  { range, today, canFilterSaved, canFilterConditions }: Availability,
): CalendarView {
  const inRange = view.month >= range.from && view.month <= range.to;
  return {
    ...(inRange ? view : moveToMonth(view, today.slice(0, 7), today)),
    saved: view.saved && canFilterSaved,
    conditions: view.conditions && canFilterConditions,
  };
}

export function filterCalendarNotices(
  notices: CalendarNotice[],
  view: Pick<CalendarView, 'kind' | 'region' | 'saved' | 'conditions'>,
): CalendarNotice[] {
  return notices.filter((notice) => {
    if (view.kind && notice.kind !== view.kind) return false;
    if (
      view.region &&
      !notice.regions.some((r) => r === view.region || r.startsWith(`${view.region}|`))
    ) {
      return false;
    }
    if (view.saved && !notice.saved) return false;
    if (
      view.conditions &&
      (!notice.matchesConditions || notice.match?.tone === MatchTone.BLOCKED)
    ) {
      return false;
    }
    return true;
  });
}
