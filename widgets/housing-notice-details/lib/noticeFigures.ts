import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { Figure } from '@/entities/housing-notices/model/figure';
import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';

import {
  amountText,
  areaText,
  rentText,
  unitAmounts,
} from '../../../entities/housing-notices/lib/figureText.ts';
import { totalUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { hasPricedHome } from './homeSelectionNote.ts';

/** 단지가 이만큼 되면 모집 칸에 단지 수를 함께 적는다. */
const MANY_PLACES = 5;

/** 머리에 보여줄 핵심 숫자. 모르는 값의 칸은 빼고, 금액을 아는 집이 없으면 금액 칸도 뺀다. */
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

function recruitText({ tenure, recruitUnits }: HousingFacts, places: NoticePlace[]) {
  const suffix = tenure === HousingTenure.SALE ? '세대' : '호';
  const count = recruitUnits ?? totalUnits(places, recruitUnits);
  const total = count === null ? null : `${count.toLocaleString('ko-KR')}${suffix}`;
  if (places.length < MANY_PLACES) return total;
  return [`${places.length}개 단지`, total].filter(Boolean).join(' · ');
}
