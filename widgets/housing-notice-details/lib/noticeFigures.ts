import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { Figure } from '@/entities/housing-notices/model/figure';
import type {
  DepositOption,
  HousingBrief,
  HousingFacts,
  HousingSupport,
  SupplyTrack,
} from '@/entities/housing-notices/model/housingDetail';

import {
  amountRows,
  amountText,
  areaText,
  hasPricedHome,
  payingRows,
  rentText,
  saleText,
} from '../../../entities/housing-notices/lib/figureText.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { totalUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { pricedTenure } from '../../../entities/housing-notices/lib/pricedTenure.ts';
import {
  HomeSelection,
  HousingTenure,
} from '../../../entities/housing-notices/model/housingDetail.ts';
import { basicDepositPercent, depositChoices } from './depositChoices.ts';

/** 단지가 이만큼 되면 모집 칸에 단지 수를 함께 적는다. */
const MANY_PLACES = 5;

type TrackUnits = Pick<SupplyTrack, 'name' | 'units'>;

/** 금액 칸을 바꾸는 요약의 값 */
type AmountTerms = Partial<Pick<HousingBrief, 'depositOptions' | 'homeSelection' | 'support'>>;

/** 머리에 보여줄 핵심 숫자. 모르는 값의 칸은 빼고, 금액을 아는 집이 없으면 금액 칸도 뺀다. */
export function noticeFigures(
  facts: HousingFacts,
  places: NoticePlace[],
  /** 집에 적힌 임대 금액을 모를 때 쓸 공고 전체의 금액. 한 구간의 집만 넘기면 null */
  rentCosts: HousingFacts['costs'] | null = facts.costs,
  /** 모집을 특별공급과 일반공급으로 나눌 때 쓸 공급 유형 */
  tracks: TrackUnits[] = [],
  { depositOptions = [], homeSelection = null, support = [] }: AmountTerms = {},
): Figure[] {
  const { tenure, costs } = facts;
  if (homeSelection === HomeSelection.FIND_OWN)
    return withoutUnknown([
      ...supportFigures(support),
      { label: '모집', value: recruitText(facts, places) },
    ]);
  const units = places.flatMap((place) => place.units);
  const rows = payingRows(amountRows(units));
  const isSale = tenure === HousingTenure.SALE;
  const labels = rentLabels(pricedTenure(facts), places, depositOptions);
  const prices = isSale
    ? [
        {
          label: '분양가',
          value: saleText(units, costs),
        },
      ]
    : [
        {
          label: labels.deposit,
          value: amountText(
            rows.map((row) => row.depositKrw),
            rentCosts?.depositMinKrw,
            rentCosts?.depositMaxKrw,
          ),
        },
        {
          label: labels.rent,
          value: rentText(
            rows.map((row) => row.monthlyRentKrw),
            rentCosts?.monthlyRentMinKrw,
            rentCosts?.monthlyRentMaxKrw,
          ),
        },
      ];
  return withoutUnknown([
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
  ]);
}

const withoutUnknown = (figures: { label: string; value: string | null }[]): Figure[] =>
  figures.flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));

/** 보증금 비율을 고르는 공고에서는 머리의 금액이 어느 비율인지 함께 적는다. */
function rentLabels(tenure: HousingTenure, places: NoticePlace[], options: DepositOption[]) {
  const deposit = tenure === HousingTenure.JEONSE ? '전세금' : '보증금';
  if (!depositChoices(options, places).length) return { deposit, rent: '월세' };
  const percent = basicDepositPercent(options, places);
  return percent === null
    ? { deposit: `기본 ${deposit}`, rent: '기본 월세' }
    : { deposit: `${deposit}(${percent}% 기준)`, rent: `월세(${deposit} ${percent}%)` };
}

/** 조건마다 다른 지원 비율과 한도. 하나라도 모르면 가장 낮거나 큰 값을 말할 수 없어 null */
function supportFigures(support: HousingSupport[]) {
  const rates = allKnown(support.map(({ ratePercent }) => ratePercent));
  const limits = allKnown(support.map(({ maxKrw }) => maxKrw));
  return [
    {
      label: '지원 비율',
      value: rates && `${Math.min(...rates)}%${isOne(rates) ? '' : '부터'}`,
    },
    {
      label: '지원금',
      value: limits && `최대 ${formatKrw(Math.max(...limits))}`,
    },
  ];
}

/** 비어 있거나 모르는 값이 섞이면 null */
function allKnown(values: (number | null)[]) {
  const known = values.filter((value) => value !== null);
  return known.length && known.length === values.length ? known : null;
}

const isOne = (values: number[]) => new Set(values).size === 1;

/** 집을 세는 말. 분양은 '세대', 임대는 '호' */
export const homeUnit = (tenure: HousingTenure) => (tenure === HousingTenure.SALE ? '세대' : '호');

const recruitCount = ({ recruitUnits }: HousingFacts, places: NoticePlace[]) =>
  recruitUnits ?? totalUnits(places, recruitUnits);

const unitsText = (count: number, tenure: HousingTenure) =>
  `${count.toLocaleString('ko-KR')}${homeUnit(tenure)}`;

/** 특별공급과 일반공급의 합이 전체 모집 수와 맞을 때만 나눠 적는다. */
function splitRecruit(
  facts: HousingFacts,
  places: NoticePlace[],
  tracks: TrackUnits[],
): Figure[] | null {
  const parts = ['특별', '일반'].map((label) => ({
    label,
    count: sumUnits(tracks.filter(({ name }) => name.includes(`${label}공급`))),
  }));
  const total = parts.reduce((sum, { count }) => sum + (count ?? NaN), 0);
  if (total !== recruitCount(facts, places)) return null;
  const value = parts
    .map(({ label, count }) => `${label} ${unitsText(count ?? 0, facts.tenure)}`)
    .join(' · ');
  return [{ label: '모집', value }];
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
  const homes = totalUnits(places, facts.recruitUnits);
  // 임대 공고의 모집 수에는 예비자가 들어 있어, 공급하는 집보다 많으면 밝힌다.
  const hasReserves =
    facts.tenure !== HousingTenure.SALE && count !== null && homes !== null && homes < count;
  const total =
    count === null ? null : `${unitsText(count, facts.tenure)}${hasReserves ? '(예비 포함)' : ''}`;
  if (places.length < MANY_PLACES) return total;
  return [`${places.length}개 단지`, total].filter(Boolean).join(' · ');
}
