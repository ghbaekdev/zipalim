import type { HousingBlock, HousingBlockType } from '../model/housingDetail';

export type StepItem = Extract<
  HousingBlock,
  { type: typeof HousingBlockType.STEPS }
>['items'][number];

/** `부터`는 뒤에 끝나는 날이나 시각이 `까지`로 적혀 있어야 닫힌 기간이다. */
const OPEN_FROM = /부터(?![^까]*\d[^까]{0,12}까지)/;
/** 물결표 뒤에 끝이 적혀 있지 않다. */
const OPEN_TILDE = /[~∼～〜](?!\s*(?:\d|[‘’']|오[전후]))/;
const ORDINAL = /\d+\s*(?:차|순위)/g;
/** 요일과 시각. `12~13시`처럼 앞 시각에 `시`를 줄여 쓰기도 한다. */
const WEEKDAY_OR_TIME =
  /\([월화수목금토일]\)|\d{1,2}:\d{2}|(?:(?<![\d.])\d{1,2}\s*[~∼～]\s*)?\d{1,2}\s*시(?:\s*\d{1,2}\s*분)?/g;
/** 연도가 있는 날짜, 또는 물결표 뒤에 연도 없이 잇는 날짜. 따옴표 없는 두 자리 연도는 `26.11.30` 꼴만 읽는다. */
const DATE =
  /(?:(?<!\d)(\d{4})|[‘’'](\d{2})|(?<![\d.])(2\d)(?=\.\d{2}\.\d{2}(?!\d)))\s*[.년-]\s*(\d{1,2})\s*[.월-]\s*(\d{1,2})(?!\d)\s*일?\.?|[~∼～〜]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})(?!\.?\d)\s*일?\.?/g;
/**
 * 날짜의 뜻을 바꾸지 않는 말. 여기에 없는 말이 남으면 `소진 시까지`, `추후 공지`처럼
 * 끝나지 않았거나 정해지지 않은 일정일 수 있어 읽지 않는다.
 */
const PLAIN_WORDS =
  /이후|예정일?|까지|부터|오전|오후|업무시간|점심시간|점심|중식시간|제외|접수\s*불가|야간접수[\s~]*가능|접수마감일|우체국\s*소인분|[월화수목금토일]요일|휴무일|공휴일|주말|및/g;
const PUNCTUATION_ONLY = /^[\s.,·()~∼～〜]*$/;

function toDate(year: string, month: string, day: string) {
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const time = Date.parse(date);
  // 2월 30일처럼 없는 날은 다음 달로 넘어가므로 다시 적어 비교한다.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(date) ? date : null;
}

/** 일정 문구가 확실히 읽히면 마지막 날짜 YYYY-MM-DD, 아니면 null */
export function readLastDate(when: string): string | null {
  const unnumbered = when.replace(ORDINAL, ' ');
  if (OPEN_FROM.test(unnumbered) || OPEN_TILDE.test(unnumbered)) return null;

  const text = unnumbered.replace(WEEKDAY_OR_TIME, ' ');
  if (!PUNCTUATION_ONLY.test(text.replace(DATE, ' ').replace(PLAIN_WORDS, ' '))) return null;

  const dates: string[] = [];
  for (const match of text.matchAll(DATE)) {
    const [, fullYear, quotedYear, bareYear, month, day, nextMonth, nextDay] = match;
    const previous = dates.at(-1);
    const shortYear = quotedYear ?? bareYear;
    const year = fullYear ?? (shortYear ? `20${shortYear}` : previous?.slice(0, 4));
    if (!year) return null;
    const date = toDate(year, month ?? nextMonth, day ?? nextDay);
    // 연도를 이어받은 날짜가 앞 날짜보다 이르면 해를 넘긴 것인지 알 수 없다.
    if (!date || (nextMonth && previous && date < previous)) return null;
    dates.push(date);
  }
  return dates.sort().at(-1) ?? null;
}

/** 확실히 끝난 일정(past)과 나머지(rest). 순서는 그대로 둔다. today는 한국 날짜 YYYY-MM-DD */
export function splitSteps<T extends StepItem>(items: T[], today: string) {
  const isPast = ({ when }: T) => {
    const last = readLastDate(when);
    return last !== null && last < today;
  };
  return { past: items.filter(isPast), rest: items.filter((item) => !isPast(item)) };
}

/** 신청이 끝난 뒤에 남은 일정. 확실히 읽히고 아직 지나지 않은 것만 남긴다. */
export function upcomingSteps(items: StepItem[], today: string) {
  return items.filter(({ when }) => {
    const last = readLastDate(when);
    return last !== null && last >= today;
  });
}
