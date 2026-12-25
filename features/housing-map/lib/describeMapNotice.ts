import { amountText, areaText } from '../../../entities/housing-notices/lib/figureText.ts';
import { noticePriceText } from '../../../entities/housing-notices/lib/noticePriceText.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { daysBetween, WEEKDAYS } from '../../../shared/lib/calendarDate.ts';
import { MapNoticeStatus } from '../model/types.ts';
import type { MapNotice, MapPlace } from '../model/types.ts';

const EOK = 100_000_000;
const MANWON = 10_000;

/** 1억 2,000만 / 5,000만 / 48만. 원 단위를 만 원 아래에서 버린다. */
export function formatKrw(krw: number): string {
  const manwon = Math.floor(krw / MANWON);
  const eok = Math.floor(manwon / (EOK / MANWON));
  const rest = manwon % (EOK / MANWON);
  if (!eok) return `${rest.toLocaleString('ko-KR')}만`;
  return rest ? `${eok}억 ${rest.toLocaleString('ko-KR')}만` : `${eok}억`;
}

/** '서울특별시 서초구 방배동 1955' → '서초구 방배동' */
export function placeArea(address: string): string {
  const [, first, second] = address
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/,+$/, ''));
  if (!first) return address;
  return second && !/\d/.test(second) ? `${first} ${second}` : first;
}

/** 이 주소의 모집 호수. 모르면 null */
export function placeUnitCount(place: MapPlace): number | null {
  const counts = place.units.flatMap(({ count }) => (count === null ? [] : [count]));
  return counts.length ? counts.reduce((sum, count) => sum + count, 0) : null;
}

/** '6호', 모집 수가 공급하는 집보다 많으면 '6호(예비 포함)'. 모르면 null */
export function recruitText({
  kind,
  recruitUnits,
  places,
}: Pick<MapNotice, 'kind' | 'recruitUnits' | 'places'>) {
  if (recruitUnits === null) return null;
  if (kind !== MyhomeKind.RENT) return `${recruitUnits}세대`;
  const counts = places.flatMap(({ units }) => units.map(({ count }) => count));
  const isKnown = counts.length > 0 && counts.every((count) => count !== null);
  const homes = counts.reduce<number>((sum, count) => sum + (count ?? 0), 0);
  return `${recruitUnits}호${isKnown && homes < recruitUnits ? '(예비 포함)' : ''}`;
}

/** 목록 줄의 요약 두 줄. 둘째 줄을 만들 값이 없으면 빈 문자열이다. */
export function describeMapNotice(notice: MapNotice): [string, string] {
  const [first] = notice.places;
  const location = first
    ? `${placeArea(first.address)}${notice.places.length > 1 ? ` 외 ${notice.places.length - 1}곳` : ''}`
    : null;
  const recruit = recruitText(notice);
  const areas = areaText(
    notice.places.flatMap(({ units }) => units.flatMap((unit) => unit.exclusiveAreaM2 ?? [])),
  );
  return [[location, recruit, areas].filter(Boolean).join(' · '), priceText(notice) ?? ''];
}

/** 상세와 같은 가장 낮은 금액. 모르면 null */
function priceText({ kind, tenure, places, listsLowestOnly, minSalePriceKrw }: MapNotice) {
  if (kind === MyhomeKind.RENT) return noticePriceText(tenure, {}, places);
  const prices = places.flatMap(({ units }) => units.map(({ salePriceKrw }) => salePriceKrw));
  // 모르는 값을 섞으면 금액이 하나여도 '부터'가 붙는다.
  const lowest = listsLowestOnly ? [null] : minSalePriceKrw ? [minSalePriceKrw] : [];
  const sale = amountText([...prices, ...lowest]);
  return sale && `분양가 ${sale}`;
}

/** '2026-12-21' → '12. 21.' */
export function formatMonthDay(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${month}. ${day}.`;
}

/** '2026-12-16' → '12. 16.(수)' */
function formatMonthDayWeekday(date: string): string {
  return `${formatMonthDay(date)}(${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
}

/**
 * 첫 줄 오른쪽의 마감 표시. 접수 중이면 'D-11'(오늘 마감이면 'D-day'),
 * 접수 예정이면 '12. 21. 시작', 접수 종료면 '12. 3. 마감'. 날짜를 모르면 null. today는 한국 날짜 YYYY-MM-DD.
 */
export function noticeTiming(
  notice: Pick<MapNotice, 'status' | 'opensOn' | 'closesOn'>,
  today: string,
): { text: string; urgent: boolean } | null {
  if (notice.status === MapNoticeStatus.UPCOMING) {
    return notice.opensOn
      ? { text: `${formatMonthDay(notice.opensOn)} 시작`, urgent: false }
      : null;
  }
  if (!notice.closesOn) return null;
  if (notice.status === MapNoticeStatus.CLOSED) {
    return { text: `${formatMonthDay(notice.closesOn)} 마감`, urgent: false };
  }
  const days = daysBetween(today, notice.closesOn);
  return { text: days > 0 ? `D-${days}` : 'D-day', urgent: true };
}

/** '12. 16.(수) ~ 12. 24.(목)'. 한쪽만 알면 그쪽만 적는다. */
export function formatNoticePeriod(opensOn: string | null, closesOn: string | null): string | null {
  if (opensOn && opensOn === closesOn) return `${formatMonthDayWeekday(opensOn)} 하루`;
  if (opensOn && closesOn) {
    return `${formatMonthDayWeekday(opensOn)} ~ ${formatMonthDayWeekday(closesOn)}`;
  }
  if (opensOn) return `${formatMonthDayWeekday(opensOn)} 시작`;
  if (closesOn) return `${formatMonthDayWeekday(closesOn)} 마감`;
  return null;
}

/** 310 → '310m', 1240 → '1.2km' */
export function formatDistance(meters: number): string {
  return meters < 1000
    ? `${Math.round(meters)}m`
    : `${(meters / 1000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}km`;
}
