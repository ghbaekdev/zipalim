import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { Figure } from '@/entities/housing-notices/model/figure';
import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';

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

/** 머리에 보여줄 핵심 숫자. 모르는 값의 칸은 빼고, 금액을 아는 집이 없으면 금액 칸도 뺀다. */
export function noticeFigures(
  facts: HousingFacts,
  places: NoticePlace[],
  /** 집에 적힌 임대 금액을 모를 때 쓸 공고 전체의 금액. 한 구간의 집만 넘기면 null */
  rentCosts: HousingFacts['costs'] | null = facts.costs,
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
    { label: '모집', value: recruitText(facts, places) },
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));
}

/** 집을 세는 말. 분양은 '세대', 임대는 '호' */
export const homeUnit = (tenure: HousingTenure) => (tenure === HousingTenure.SALE ? '세대' : '호');

function recruitText({ tenure, recruitUnits }: HousingFacts, places: NoticePlace[]) {
  const count = recruitUnits ?? totalUnits(places, recruitUnits);
  const total = count === null ? null : `${count.toLocaleString('ko-KR')}${homeUnit(tenure)}`;
  if (places.length < MANY_PLACES) return total;
  return [`${places.length}개 단지`, total].filter(Boolean).join(' · ');
}
