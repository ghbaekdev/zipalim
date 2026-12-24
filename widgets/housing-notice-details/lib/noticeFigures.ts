import type { NoticePlace, NoticeUnit } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { Figure } from '@/entities/housing-notices/model/figure';
import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';

import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { totalUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';

/** 단지가 이만큼 되면 모집 칸에 단지 수를 함께 적는다. */
const MANY_PLACES = 5;

type Range = { min: number; max: number | null };

/** 소득 구간·순위로 금액이 갈리는 집은 구간마다의 값을 모두 돌려준다. */
export function unitAmounts(unit: NoticeUnit, key: 'depositKrw' | 'monthlyRentKrw') {
  return unit.tiers.length ? unit.tiers.map((tier) => tier[key]) : [unit[key]];
}

/** 머리에 보여줄 핵심 숫자. 모르는 값의 칸은 뺀다. */
export function noticeFigures(facts: HousingFacts, places: NoticePlace[]): Figure[] {
  const { tenure, costs } = facts;
  const units = places.flatMap((place) => place.units);
  const isSale = tenure === HousingTenure.SALE;
  const prices = isSale
    ? [
        {
          label: '분양가',
          value: amountText(
            units.map((unit) => unit.salePriceKrw),
            costs.salePriceMinKrw,
            costs.salePriceMaxKrw,
          ),
        },
      ]
    : [
        {
          label: tenure === HousingTenure.JEONSE ? '전세금' : '보증금',
          value: amountText(
            units.flatMap((unit) => unitAmounts(unit, 'depositKrw')),
            costs.depositMinKrw,
            costs.depositMaxKrw,
          ),
        },
        {
          label: '월세',
          value: rentText(
            units.flatMap((unit) => unitAmounts(unit, 'monthlyRentKrw')),
            costs.monthlyRentMinKrw,
            costs.monthlyRentMaxKrw,
          ),
        },
      ];
  return [
    ...prices,
    { label: '면적', value: areaText(units, facts.exclusiveAreaM2) },
    { label: '모집', value: recruitText(facts, places) },
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));
}

/** 단지의 값 중 아는 것. 하나도 모르면 facts의 값. 가장 낮은 값을 모르면 null */
function amountRange(values: (number | null)[], costMin: number | null, costMax: number | null) {
  const known = values.filter((value) => value !== null);
  if (!known.length) {
    return costMin === null ? null : { range: { min: costMin, max: costMax }, complete: true };
  }
  const range: Range = { min: Math.min(...known), max: Math.max(...known) };
  return { range, complete: known.length === values.length };
}

function amountText(values: (number | null)[], costMin: number | null, costMax: number | null) {
  const amount = amountRange(values, costMin, costMax);
  if (!amount) return null;
  const { min, max } = amount.range;
  return `${formatKrw(min)}${amount.complete && min === max ? '' : '부터'}`;
}

function rentText(values: (number | null)[], costMin: number | null, costMax: number | null) {
  const amount = amountRange(values, costMin, costMax);
  // 아는 값이 모두 0원이어도 모르는 값이 있으면 없다고 말하지 않는다.
  if (amount?.range.max === 0) return amount.complete ? '없음' : null;
  return amountText(values, costMin, costMax);
}

/** 면적을 모르는 줄이 있으면 공고 전체 면적을 쓴다. 소수점 아래는 버린다. */
function areaText(units: NoticeUnit[], notice: HousingFacts['exclusiveAreaM2']) {
  const areas = units.map((unit) => unit.exclusiveAreaM2);
  const known = areas.filter((area) => area !== null);
  const { min, max } =
    known.length && known.length === areas.length
      ? { min: Math.min(...known), max: Math.max(...known) }
      : notice;
  if (min === null) return null;
  if (max === null) return `${Math.floor(min)}㎡부터`;
  const [low, high] = [Math.floor(min), Math.floor(max)];
  return low === high ? `${low}㎡` : `${low}~${high}㎡`;
}

function recruitText({ tenure, recruitUnits }: HousingFacts, places: NoticePlace[]) {
  const suffix = tenure === HousingTenure.SALE ? '세대' : '호';
  const count = recruitUnits ?? totalUnits(places, recruitUnits);
  const total = count === null ? null : `${count.toLocaleString('ko-KR')}${suffix}`;
  if (places.length < MANY_PLACES) return total;
  return [`${places.length}개 단지`, total].filter(Boolean).join(' · ');
}
