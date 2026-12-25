import type { HousingLocation, HousingLocationUnit } from '../model/housingDetail';
import { HousingTarget } from '../model/housingDetail.ts';

export type PriceTierAmount = {
  supplyType: string;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
};

/** tiers가 비어 있으면 금액이 하나인 집. 있으면 금액 낮은 순이고 depositKrw·monthlyRentKrw는 첫 구간의 값 */
export type NoticeUnit = HousingLocationUnit & { tiers: PriceTierAmount[] };

export type NoticePlace = Omit<HousingLocation, 'units'> & { units: NoticeUnit[] };

/** 이 말이 든 공급 유형 이름은 금액 구간을 나눈 것으로 본다. */
const tierName = /소득\s*\d+\s*%|\d\s*순위|시세\s*\d+\s*%/;

/** 구간 이름끼리 이 말이 있고 없음이 다르면 다른 집이다. */
const distinctWords = [
  ...Object.values(HousingTarget),
  '수급자',
  '차상위',
  '주거약자',
  '무장애',
  '일반공급',
  '우선공급',
  '특별공급',
];

/** 같은 집을 소득 구간이나 순위마다 따로 적은 줄을 하나로 합친다. */
export function mergeTieredUnits(locations: HousingLocation[]): NoticePlace[] {
  return locations.map((location) => ({ ...location, units: mergeUnits(location.units) }));
}

/** 한 구간의 줄만 남긴 단지. 모든 집이 그 구간의 금액을 따로 적은 공고에만 쓴다. */
export function placesInTier(locations: HousingLocation[], supplyType: string): NoticePlace[] {
  return locations.map((location) => ({
    ...location,
    units: location.units.flatMap((unit) =>
      unit.supplyType === supplyType ? [{ ...unit, tiers: [] }] : [],
    ),
  }));
}

/** 하나라도 모르거나 합계가 recruitUnits보다 크면 null */
export function totalUnits(places: NoticePlace[], recruitUnits: number | null): number | null {
  const units = places.flatMap((place) => place.units);
  if (!units.length) return null;
  let total = 0;
  for (const { count } of units) {
    if (count === null) return null;
    total += count;
  }
  return recruitUnits !== null && total > recruitUnits ? null : total;
}

function mergeUnits(units: HousingLocationUnit[]): NoticeUnit[] {
  // 합친 줄은 가장 싼 구간의 줄 자리에 두고, 나머지 구간의 줄은 뺀다.
  const merged = new Map<HousingLocationUnit, NoticeUnit | null>();
  const houses = Map.groupBy(units, (unit) =>
    JSON.stringify([unit.houseType, unit.exclusiveAreaM2]),
  );
  for (const house of houses.values()) {
    const tiers = [...Map.groupBy(house, (unit) => unit.supplyType).values()];
    if (!isSameHomes(tiers)) continue;
    tiers[0].forEach((_, index) => {
      const [cheapest, ...others] = tiers.map((rows) => rows[index]).toSorted(byAmount);
      merged.set(cheapest, {
        ...cheapest,
        tiers: [cheapest, ...others].map(({ supplyType, depositKrw, monthlyRentKrw }) => ({
          supplyType,
          depositKrw,
          monthlyRentKrw,
        })),
      });
      others.forEach((unit) => merged.set(unit, null));
    });
  }
  return units.flatMap((unit) => {
    const home = merged.get(unit);
    if (home === null) return [];
    return [home ?? { ...unit, tiers: [] }];
  });
}

/** 공급 유형 이름만 구간으로 다르고 줄마다 같은 집을 가리키는지 */
function isSameHomes(tiers: HousingLocationUnit[][]) {
  if (tiers.length < 2) return false;
  const names = tiers.map(([{ supplyType }]) => supplyType);
  const words = names.map((name) => distinctWords.map((word) => name.includes(word)).join());
  const [first, ...others] = tiers;
  return (
    names.every((name) => tierName.test(name)) &&
    new Set(words).size === 1 &&
    others.every(
      (rows) =>
        rows.length === first.length && rows.every(({ count }, i) => count === first[i].count),
    )
  );
}

/** 보증금, 월세 순으로 낮은 것부터. 모르는 금액은 뒤로 보낸다. */
function byAmount(a: HousingLocationUnit, b: HousingLocationUnit) {
  return compareKrw(a.depositKrw, b.depositKrw) || compareKrw(a.monthlyRentKrw, b.monthlyRentKrw);
}

function compareKrw(a: number | null, b: number | null) {
  if (a === null || b === null) return Number(a === null) - Number(b === null);
  return a - b;
}
