import type { FinderHome, HomeFilters, HomePreference } from '../model/homeFinder';
import { homePrice, HomeSort, lowestAmount, PriceBasis } from '../model/homeFinder.ts';
import { moveInOf, onlyTiers, supplyNames } from './supplyGroups.ts';

/** 조건끼리는 모두 맞아야 하고, 지역과 공급 유형 안에서는 하나만 맞으면 된다. 유형을 고르면 그 구간의 금액만 남긴다. */
export function filterHomes(
  homes: FinderHome[],
  { maxKrw, area, regions, supplies, moveIn }: HomeFilters,
  basis: PriceBasis,
): FinderHome[] {
  return homes.flatMap((listed) => {
    const names = supplyNames(listed).filter(
      (name) =>
        (!supplies.length || supplies.includes(name)) && (!moveIn || moveInOf(name) === moveIn),
    );
    if (!names.length) return [];
    const home = onlyTiers(listed, names);
    const price = homePrice(home, basis);
    const size = home.exclusiveAreaM2;
    const isFound =
      (maxKrw === null || (price !== null && price <= maxKrw)) &&
      (!area || (size !== null && size >= area.min && size < area.max)) &&
      (!regions.length || regions.includes(home.region));
    return isFound ? [home] : [];
  });
}

/** 유형과 입주 시기만 적용한 집. 금액은 고른 구간의 것만 남는다. */
export const homesInDivision = (
  homes: FinderHome[],
  { supplies, moveIn }: Pick<HomeFilters, 'supplies' | 'moveIn'>,
  basis: PriceBasis,
) => filterHomes(homes, { maxKrw: null, area: null, regions: [], supplies, moveIn }, basis);

/** 낮을수록 앞에 온다. 값을 모르는 집은 맨 뒤, 같으면 단지 이름순이다. */
export function sortHomes(homes: FinderHome[], sort: HomeSort, basis: PriceBasis): FinderHome[] {
  const rank = (home: FinderHome) => {
    if (sort === HomeSort.STATION) return home.station?.distanceM ?? Infinity;
    if (sort === HomeSort.AREA) return -(home.exclusiveAreaM2 ?? -Infinity);
    return (
      (sort === HomeSort.DEPOSIT ? lowestAmount(home, 'depositKrw') : homePrice(home, basis)) ??
      Infinity
    );
  };
  return homes.toSorted((a, b) => {
    const [left, right] = [rank(a), rank(b)];
    return left === right ? a.name.localeCompare(b.name, 'ko') : left < right ? -1 : 1;
  });
}

/** 소득 기준에 맞는 면적, 희망 지역 순으로 앞에 두고 그 안에서는 금액 낮은 순이다. */
export function sortMineFirst(
  homes: FinderHome[],
  basis: PriceBasis,
  preference: HomePreference,
): FinderHome[] {
  return sortHomes(homes, HomeSort.PRICE, basis).toSorted(
    (a, b) => mineRank(a, preference) - mineRank(b, preference),
  );
}

function mineRank(home: FinderHome, { regions, area }: HomePreference) {
  const size = home.exclusiveAreaM2;
  const fitsArea =
    !area || (size !== null && (area.isUpTo ? size <= area.sizeM2 : size > area.sizeM2));
  return (fitsArea ? 0 : 2) + (regions.includes(home.region) ? 0 : 1);
}

/** 첫 값이 처음 정렬이다. 내 조건으로 앞뒤가 나뉘지 않으면 그 정렬은 뺀다. */
export function sortOptions(
  homes: FinderHome[],
  basis: PriceBasis,
  preference: HomePreference,
): { value: HomeSort; label: string }[] {
  const price =
    basis === PriceBasis.DEPOSIT
      ? [{ value: HomeSort.PRICE, label: '전세금 낮은 순' }]
      : [
          { value: HomeSort.PRICE, label: '월세 낮은 순' },
          { value: HomeSort.DEPOSIT, label: '보증금 낮은 순' },
        ];
  const ranks = new Set(homes.map((home) => mineRank(home, preference)));
  return [
    ...(ranks.size > 1 ? [{ value: HomeSort.MINE, label: '내 조건 먼저' }] : []),
    ...price,
    ...(homes.some(({ station }) => station)
      ? [{ value: HomeSort.STATION, label: '역 가까운 순' }]
      : []),
    { value: HomeSort.AREA, label: '넓은 순' },
  ];
}
