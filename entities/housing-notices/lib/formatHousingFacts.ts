import { WEEKDAYS } from '../../../shared/lib/calendarDate.ts';
import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { housingApplicationDates } from './housingApplicationPeriod.ts';

const UNSETTLED = '확인 필요';
/** toLocaleString은 부를 때마다 포맷터를 새로 만들어 금액이 수천 개인 공고에서 느리다. */
const number = new Intl.NumberFormat('ko-KR');

/** 공고 금액은 줄이지 않고 억·만 단위로 끊어 쓴다. */
export function formatKrw(value: number) {
  const parts = [
    [Math.floor(value / 100_000_000), '억'],
    [Math.floor((value % 100_000_000) / 10_000), '만'],
    [value % 10_000, ''],
  ] as const;
  const text = parts.flatMap(([amount, unit]) =>
    amount ? [`${number.format(amount)}${unit}`] : [],
  );
  return `${text.join(' ') || 0}원`;
}

/** 비교 화면에 쓰는 금액. 만원 아래를 버린다. */
export function formatManwon(value: number) {
  return value < 10_000 ? '1만원 미만' : formatKrw(value - (value % 10_000));
}

/** YYYY-MM-DD[THH:mm] → YYYY.MM.DD(요일) HH:mm. yearShown과 같은 연도는 뺀다. */
export function formatDate(value: string, yearShown?: string) {
  const [date, time] = value.split('T');
  const [year, month, day] = date.split('-');
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${year === yearShown ? '' : `${year}.`}${month}.${day}(${weekday})${time ? ` ${time}` : ''}`;
}

/** 신청 기간. 시작일과 마감일을 모두 모르면 undefined */
export function formatHousingPeriod(
  notice: MyhomeCatalogItem,
  facts?: Pick<HousingFacts, 'application'> | null,
) {
  const { opensAt, closesAt } = housingApplicationDates(notice, facts);
  if (!opensAt && !closesAt) return undefined;
  const start = opensAt ? formatDate(opensAt) : `시작일 ${UNSETTLED}`;
  const end = closesAt ? formatDate(closesAt, opensAt?.slice(0, 4)) : `마감일 ${UNSETTLED}`;
  return `${start} ~ ${end}`;
}
