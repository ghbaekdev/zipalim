import { WEEKDAYS } from '../../../shared/lib/calendarDate.ts';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { housingApplicationDates } from './housingApplicationPeriod.ts';

const UNSETTLED = '확인 필요';

/** 공고 금액은 줄이지 않고 억·만 단위로 끊어 쓴다. */
export function formatKrw(value: number) {
  const parts = [
    [Math.floor(value / 100_000_000), '억'],
    [Math.floor((value % 100_000_000) / 10_000), '만'],
    [value % 10_000, ''],
  ] as const;
  const text = parts.flatMap(([amount, unit]) =>
    amount ? [`${amount.toLocaleString('ko-KR')}${unit}`] : [],
  );
  return `${text.join(' ') || 0}원`;
}

/** 비교 화면에 쓰는 금액. 만원 아래를 버린다. */
export function formatManwon(value: number) {
  return value < 10_000 ? '1만원 미만' : formatKrw(value - (value % 10_000));
}

function range(min: number | null, max: number | null, format: (value: number) => string) {
  if (min !== null && max !== null)
    return min === max ? format(min) : `${format(min)}~${format(max)}`;
  if (min !== null) return `${format(min)}부터`;
  return max !== null ? `${format(max)}까지` : UNSETTLED;
}

/** 비용, 면적, 모집 호수를 한 줄로 보여줄 조각 */
export function housingFactsLine({
  tenure,
  costs,
  exclusiveAreaM2,
  recruitUnits,
}: Pick<HousingFacts, 'tenure' | 'costs' | 'exclusiveAreaM2' | 'recruitUnits'>) {
  const price =
    tenure === HousingTenure.SALE
      ? [`분양가 ${range(costs.salePriceMinKrw, costs.salePriceMaxKrw, formatKrw)}`]
      : [
          `보증금 ${range(costs.depositMinKrw, costs.depositMaxKrw, formatKrw)}`,
          costs.monthlyRentMaxKrw === 0
            ? '월세 없음'
            : `월세 ${range(costs.monthlyRentMinKrw, costs.monthlyRentMaxKrw, formatKrw)}`,
        ];
  const area = range(exclusiveAreaM2.min, exclusiveAreaM2.max, (value) => `${value}㎡`);
  return [
    ...price,
    area === UNSETTLED ? `전용면적 ${UNSETTLED}` : `전용 ${area}`,
    recruitUnits === null ? `모집 호수 ${UNSETTLED}` : `${recruitUnits.toLocaleString('ko-KR')}호`,
  ];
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
