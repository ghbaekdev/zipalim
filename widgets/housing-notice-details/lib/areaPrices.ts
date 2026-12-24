import type { NoticePlace, NoticeUnit } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type {
  HousingConversion,
  HousingDetail,
} from '@/entities/housing-notices/model/housingDetail';

import { convertedRent } from '../../../entities/housing-notices/lib/convertRent.ts';
import { unitAmounts } from '../../../entities/housing-notices/lib/figureText.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { totalUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { isHomeFinderTarget } from '../../../features/home-finder/lib/isHomeFinderTarget.ts';

/** 모집이 이 호수 이하면 집을 하나씩 보여준다. */
const MAX_LISTED_HOMES = 5;
/** 단지가 이 수까지면 단지 이름으로 묶는다. */
const MAX_GROUPED_PLACES = 4;

const UNSETTLED = '확인 필요';

type Point = { depositKrw: number; rentKrw: number };

export type AreaPrice = {
  /** '46㎡'. 면적을 모르면 주택형 이름 */
  label: string;
  units: number | null;
  /** 임대는 '보증금 …', 분양은 금액만. 금액이 여럿이면 '최저 ~ 최고' */
  price: string;
  rent: string | null;
  /** 기본 금액과 보증금을 최대로 올린 금액 */
  bar: { base: Point; max: Point } | null;
};

export type ListedHome = {
  name: string;
  area: string | null;
  price: string;
  maxPrice: string | null;
};

export const PriceTableKind = { AREAS: 'areas', PLACES: 'places', HOMES: 'homes' } as const;

export type PriceTable =
  | { kind: typeof PriceTableKind.AREAS; rows: AreaPrice[] }
  | { kind: typeof PriceTableKind.PLACES; places: { name: string; rows: AreaPrice[] }[] }
  | { kind: typeof PriceTableKind.HOMES; homes: ListedHome[] }
  | null;

/** 상세의 면적별 금액. 집 찾기가 나오는 공고와 단지·금액이 없는 공고는 null */
export function areaPrices(detail: HousingDetail, places: NoticePlace[]): PriceTable {
  const { tenure, recruitUnits, conversion } = detail.facts;
  const units = places.flatMap((place) => place.units);
  const hasPrice = units.some((unit) =>
    tenure === HousingTenure.SALE
      ? unit.salePriceKrw !== null
      : [...unitAmounts(unit, 'depositKrw'), ...unitAmounts(unit, 'monthlyRentKrw')].some(
          (value) => value !== null,
        ),
  );
  if (!hasPrice || isHomeFinderTarget(detail)) return null;

  const lowestOnly = listsLowestOnly(units, detail.facts);
  const homes = listHomes(places, detail.facts, lowestOnly);
  if (homes) return { kind: PriceTableKind.HOMES, homes };

  // 같은 집이 두 번 적혀 합계가 모집 호수를 넘으면 면적별 호수도 믿지 않는다.
  const listed = units.reduce((sum, unit) => sum + (unit.count ?? 0), 0);
  const counted = recruitUnits === null || listed <= recruitUnits;
  const grouped = places.length > 1 && places.length <= MAX_GROUPED_PLACES;
  const groups = (grouped ? places : [{ name: '', units }]).map((place) => ({
    name: place.name,
    areas: groupByArea(place.units).map(([label, rows]) => ({
      label,
      rows,
      bar: tenure === HousingTenure.MONTHLY ? priceBar(rows, conversion) : null,
    })),
  }));
  // 막대는 서로 견주는 그림이라 모든 줄에 그릴 수 있을 때만 넣는다.
  const comparable = groups.every(({ areas }) => areas.every(({ bar }) => bar));
  const tables = groups.map(({ name, areas }) => ({
    name,
    rows: areas.map(({ label, rows, bar }) => ({
      label,
      units: counted ? sumCounts(rows) : null,
      ...rowPrice(rows, tenure, lowestOnly),
      bar: comparable ? bar : null,
    })),
  }));
  return grouped
    ? { kind: PriceTableKind.PLACES, places: tables }
    : { kind: PriceTableKind.AREAS, rows: tables[0].rows };
}

/** 소수점 아래를 버린 면적이 같은 줄끼리, 좁은 것부터. 면적을 모르는 줄은 주택형 이름으로 뒤에 둔다. */
function groupByArea(units: NoticeUnit[]) {
  const sorted = units.toSorted(
    (a, b) => (a.exclusiveAreaM2 ?? Infinity) - (b.exclusiveAreaM2 ?? Infinity),
  );
  return [...Map.groupBy(sorted, (unit) => areaLabel(unit) ?? unit.houseType)];
}

function areaLabel({ exclusiveAreaM2 }: NoticeUnit) {
  return exclusiveAreaM2 === null ? null : `${Math.floor(exclusiveAreaM2)}㎡`;
}

/** 하나라도 모르면 null */
function sumCounts(units: NoticeUnit[]) {
  return units.reduce<number | null>(
    (sum, { count }) => (sum === null || count === null ? null : sum + count),
    0,
  );
}

/** 아는 금액의 '최저 ~ 최고'. 모두 모르면 null. 모르는 값이 섞였는데 아는 값이 하나면 '부터' */
function krwRange(values: (number | null)[]) {
  const known = values.filter((value) => value !== null);
  if (!known.length) return null;
  const [min, max] = [Math.min(...known), Math.max(...known)];
  if (min !== max) return `${formatKrw(min)} ~ ${formatKrw(max)}`;
  return `${formatKrw(min)}${known.length < values.length ? '부터' : ''}`;
}

function lowestPrice(values: (number | null)[]) {
  const known = values.filter((value) => value !== null);
  return known.length ? `${formatKrw(Math.min(...known))}부터` : null;
}

function depositName(tenure: HousingTenure) {
  return tenure === HousingTenure.JEONSE ? '전세금' : '보증금';
}

/** '월 …' 또는 '월세 없음'. 모르거나 전세에 월세가 없으면 null */
function rentText(units: NoticeUnit[], tenure: HousingTenure) {
  const rents = units.flatMap((unit) => unitAmounts(unit, 'monthlyRentKrw'));
  if (rents.every((rent) => rent === 0)) {
    return tenure === HousingTenure.JEONSE ? null : '월세 없음';
  }
  // 아는 값이 모두 0원이고 모르는 값이 섞이면 없다고도 말하지 않는다.
  if (rents.every((rent) => !rent)) return null;
  return `월 ${krwRange(rents)}`;
}

/**
 * 분양에서 층마다 다른 금액 중 가장 싼 것만 집에 적었는지. 공고의 최고가가 집에 적힌 금액보다 높다.
 * 임대의 최고 보증금은 전환한 금액일 수 있어 보지 않는다.
 */
function listsLowestOnly(units: NoticeUnit[], { tenure, costs }: HousingDetail['facts']) {
  if (tenure !== HousingTenure.SALE) return false;
  return (costs.salePriceMaxKrw ?? 0) > Math.max(...units.map((unit) => unit.salePriceKrw ?? 0));
}

function rowPrice(units: NoticeUnit[], tenure: HousingTenure, lowestOnly: boolean) {
  if (tenure === HousingTenure.SALE) {
    const prices = units.map((unit) => unit.salePriceKrw);
    const price = lowestOnly ? lowestPrice(prices) : krwRange(prices);
    return { price: price ?? UNSETTLED, rent: null };
  }
  const deposit = krwRange(units.flatMap((unit) => unitAmounts(unit, 'depositKrw')));
  return {
    price: `${depositName(tenure)} ${deposit ?? UNSETTLED}`,
    rent: rentText(units, tenure),
  };
}

/** 보증금을 maxDepositKrw까지 올렸을 때. 올릴 수 없으면 null */
function maxPoint(unit: NoticeUnit, conversion: HousingConversion | null | undefined) {
  const { depositKrw, monthlyRentKrw, maxDepositKrw = null } = unit;
  if (!conversion?.increase || unit.tiers.length) return null;
  if (depositKrw === null || monthlyRentKrw === null || maxDepositKrw === null) return null;
  const convertible = { depositKrw, monthlyRentKrw, maxDepositKrw, minDepositKrw: null };
  return {
    base: { depositKrw, rentKrw: monthlyRentKrw },
    max: {
      depositKrw: maxDepositKrw,
      rentKrw: convertedRent(convertible, conversion, maxDepositKrw),
    },
  };
}

/** 줄의 모든 집이 같은 금액과 같은 최대 전환 금액일 때만 그린다. */
function priceBar(units: NoticeUnit[], conversion: HousingConversion | null | undefined) {
  const bars = units.map((unit) => maxPoint(unit, conversion));
  const [first] = bars;
  const same = bars.every((bar) => bar && JSON.stringify(bar) === JSON.stringify(first));
  return same ? first : null;
}

/** 모집이 적고 모든 줄의 호수와 금액을 알며 합계가 같으면 집을 하나씩 적는다. */
function listHomes(
  places: NoticePlace[],
  facts: HousingDetail['facts'],
  lowestOnly: boolean,
): ListedHome[] | null {
  const { tenure, recruitUnits, conversion } = facts;
  if (!recruitUnits || recruitUnits > MAX_LISTED_HOMES) return null;
  if (totalUnits(places, recruitUnits) !== recruitUnits) return null;
  const isSale = tenure === HousingTenure.SALE;
  const known = places.every(({ units }) =>
    units.every((unit) => {
      if (isSale) return unit.salePriceKrw !== null;
      const rentNeeded = tenure === HousingTenure.MONTHLY;
      return (
        unitAmounts(unit, 'depositKrw').every((value) => value !== null) &&
        (!rentNeeded || unitAmounts(unit, 'monthlyRentKrw').every((value) => value !== null))
      );
    }),
  );
  if (!known) return null;

  return places.flatMap((place) =>
    place.units.flatMap((unit) => {
      const { price, rent } = rowPrice([unit], tenure, lowestOnly);
      const max = maxPoint(unit, conversion)?.max;
      const home: ListedHome = {
        name: /\d+호/.test(unit.houseType) ? unit.houseType : place.name,
        area: areaLabel(unit),
        price: isSale ? `분양가 ${price}` : [price, rent].filter(Boolean).join(', '),
        maxPrice:
          tenure === HousingTenure.MONTHLY && max && max.depositKrw > (unit.depositKrw ?? 0)
            ? `최대로 바꾸면 보증금 ${formatKrw(max.depositKrw)}, 월 ${formatKrw(max.rentKrw)}`
            : null,
      };
      return Array.from({ length: unit.count ?? 0 }, () => home);
    }),
  );
}
