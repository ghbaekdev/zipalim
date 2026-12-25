import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { Figure } from '@/entities/housing-notices/model/figure';
import type { HousingFacts, SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

import {
  amountText,
  areaText,
  hasPricedHome,
  rentText,
  saleText,
  unitAmounts,
} from '../../../entities/housing-notices/lib/figureText.ts';
import { totalUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';

/** 단지가 이만큼 되면 모집 칸에 단지 수를 함께 적는다. */
const MANY_PLACES = 5;

type TrackUnits = Pick<SupplyTrack, 'name' | 'units'>;

/** 머리에 보여줄 핵심 숫자. 모르는 값의 칸은 빼고, 금액을 아는 집이 없으면 금액 칸도 뺀다. */
export function noticeFigures(
  facts: HousingFacts,
  places: NoticePlace[],
  /** 집에 적힌 임대 금액을 모를 때 쓸 공고 전체의 금액. 한 구간의 집만 넘기면 null */
  rentCosts: HousingFacts['costs'] | null = facts.costs,
  /** 모집을 특별공급과 일반공급으로 나눌 때 쓸 공급 유형 */
  tracks: TrackUnits[] = [],
): Figure[] {
  const { tenure, costs } = facts;
  const units = places.flatMap((place) => place.units);
  const isSale = tenure === HousingTenure.SALE;
  const prices = isSale
    ? [
        {
          label: '분양가',
          value: saleText(units, costs),
        },
      ]
    : [
        {
          label: tenure === HousingTenure.JEONSE ? '전세금' : '보증금',
          value: amountText(
            units.flatMap((unit) => unitAmounts(unit, 'depositKrw')),
            rentCosts?.depositMinKrw,
            rentCosts?.depositMaxKrw,
          ),
        },
        {
          label: '월세',
          value: rentText(
            units.flatMap((unit) => unitAmounts(unit, 'monthlyRentKrw')),
            rentCosts?.monthlyRentMinKrw,
            rentCosts?.monthlyRentMaxKrw,
          ),
        },
      ];
  return [
    ...(hasPricedHome(places) ? prices : []),
    {
      label: '면적',
      value: areaText(
        units.map((unit) => unit.exclusiveAreaM2),
        facts.exclusiveAreaM2,
      ),
    },
    ...(splitRecruit(facts, places, tracks) ?? [
      { label: '모집', value: recruitText(facts, places) },
    ]),
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));
}

/** 집을 세는 말. 분양은 '세대', 임대는 '호' */
export const homeUnit = (tenure: HousingTenure | undefined) =>
  tenure === HousingTenure.SALE ? '세대' : '호';

const recruitCount = ({ recruitUnits }: HousingFacts, places: NoticePlace[]) =>
  recruitUnits ?? totalUnits(places, recruitUnits);

const unitsText = (count: number, tenure: HousingTenure) =>
  `${count.toLocaleString('ko-KR')}${homeUnit(tenure)}`;

/** 특별공급과 일반공급의 합이 전체 모집 수와 맞을 때만 나눈다. */
function splitRecruit(
  facts: HousingFacts,
  places: NoticePlace[],
  tracks: TrackUnits[],
): Figure[] | null {
  const parts = ['특별공급', '일반공급'].map((label) => ({
    label,
    count: sumUnits(tracks.filter(({ name }) => name.includes(label))),
  }));
  const total = parts.reduce((sum, { count }) => sum + (count ?? NaN), 0);
  if (total !== recruitCount(facts, places)) return null;
  return parts.map(({ label, count }) => ({ label, value: unitsText(count ?? 0, facts.tenure) }));
}

/** '일반공급 · 60㎡ 이하'와 '초과'가 같은 합계를 되풀이하면 한 번만 센다. 모르는 수가 있으면 null */
function sumUnits(tracks: TrackUnits[]) {
  const counts = new Map(
    tracks.map(({ name, units }) => [`${name.split(' · ')[0]}:${units}`, units] as const),
  );
  if (!counts.size) return null;
  return [...counts.values()].reduce<number | null>(
    (sum, units) => (sum === null || units === null ? null : sum + units),
    0,
  );
}

function recruitText(facts: HousingFacts, places: NoticePlace[]) {
  const count = recruitCount(facts, places);
  const total = count === null ? null : unitsText(count, facts.tenure);
  if (places.length < MANY_PLACES) return total;
  return [`${places.length}개 단지`, total].filter(Boolean).join(' · ');
}
