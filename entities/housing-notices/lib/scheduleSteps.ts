import type { HousingBlock, HousingBlockType } from '../model/housingDetail';

type StepItem = Extract<HousingBlock, { type: typeof HousingBlockType.STEPS }>['items'][number];

/** 반복하거나 따로 알리는 일정은 날짜가 적혀 있어도 언제 끝나는지 알 수 없다. */
const UNDATABLE = /매주|별도|개별|순차/;
/** `부터`는 뒤에 끝나는 날이나 시각이 `까지`로 적혀 있어야 닫힌 기간이다. */
const OPEN_FROM = /부터(?![^까]*\d[^까]{0,12}까지)/;
/** 물결표 뒤에 끝이 적혀 있지 않다. */
const OPEN_TILDE = /[~∼～](?!\s*(?:\d|[‘’']|오[전후]))/;
const WEEKDAY_OR_TIME = /\([월화수목금토일]\)|\d{1,2}:\d{2}|\d{1,2}\s*시(?:\s*\d{1,2}\s*분)?/g;
/** 연도가 있는 날짜, 또는 물결표 뒤에 연도 없이 잇는 날짜 */
const DATE =
  /(?:(?<!\d)(\d{4})|[‘’'](\d{2}))\s*[.년-]\s*(\d{1,2})\s*[.월-]\s*(\d{1,2})(?!\d)\s*일?\.?|[~∼～]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})(?![\d개])\s*일?\.?/g;
const ORDINAL = /\d+\s*(?:차|순위)/g;

function toDate(year: string, month: string, day: string) {
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const time = Date.parse(date);
  // 2월 30일처럼 없는 날은 다음 달로 넘어가므로 다시 적어 비교한다.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date) ? date : null;
}

/** 일정 문구가 확실히 읽히면 마지막 날짜 YYYY-MM-DD, 아니면 null */
export function readLastDate(when: string): string | null {
  if (UNDATABLE.test(when) || OPEN_FROM.test(when) || OPEN_TILDE.test(when)) return null;

  const text = when.replace(WEEKDAY_OR_TIME, ' ');
  const dates: string[] = [];
  for (const [, fullYear, shortYear, month, day, nextMonth, nextDay] of text.matchAll(DATE)) {
    const previous = dates.at(-1);
    const year = fullYear ?? (shortYear ? `20${shortYear}` : previous?.slice(0, 4));
    if (!year) return null;
    const date = toDate(year, month ?? nextMonth, day ?? nextDay);
    // 연도를 이어받은 날짜가 앞 날짜보다 이르면 해를 넘긴 것인지 알 수 없다.
    if (!date || (nextMonth && previous && date < previous)) return null;
    dates.push(date);
  }
  // 날짜로 읽지 못한 숫자가 남으면 '3월 중'처럼 놓친 때가 있다.
  if (/\d/.test(text.replace(DATE, ' ').replace(ORDINAL, ' '))) return null;
  return dates.sort().at(-1) ?? null;
}

/** 확실히 끝난 일정(past)과 나머지(rest). 순서는 그대로 둔다. today는 한국 날짜 YYYY-MM-DD */
export function splitSteps(items: StepItem[], today: string) {
  const isPast = ({ when }: StepItem) => {
    const last = readLastDate(when);
    return last !== null && last < today;
  };
  return { past: items.filter(isPast), rest: items.filter((item) => !isPast(item)) };
}
